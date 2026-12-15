import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import request from 'supertest';
import type { App } from 'supertest/types';
import { randomInt } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import {
  CLIENT_PLATFORM_HEADER,
  requestHostContext,
  resolveClientPlatform,
} from '../src/common/storage/request-host.context';
import { AppModule } from '../src/app.module';
import { AuthService, type AuthTokens } from '../src/auth/auth.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { OtpCodeHasher } from '../src/otp/otp-code.hasher';
import type { RefreshPayload } from '../src/auth/types/jwt-payload.type';

/**
 * Refresh-token rotation and OTP consumption must be exactly-once, even
 * under a concurrent burst that replays one token/code (QA F-009). Runs
 * against the real `myanflix_test` database (see e2e-setup.ts, which also
 * disables throttling so the parallel bursts are not rate-limited).
 */
describe('Auth refresh rotation (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let jwtService: JwtService;
  let configService: ConfigService;

  let userId: string;
  /** Live refresh token for `userId`, replaced as the tests rotate it. */
  let refreshToken: string;

  const otpPhone = `+959${randomInt(10_000_000, 99_999_999)}`;
  /** The account the rotation tests run on — signed up by phone (M-20: there is no username sign-up). */
  const refreshPhone = `+959${randomInt(10_000_000, 99_999_999)}`;
  const OTP_CODE = '123456';
  let otpHasher: OtpCodeHasher;

  const giveCode = (phone: string, code: string) =>
    prisma.otpCode.create({
      data: {
        phone,
        codeHash: otpHasher.hash(phone, code),
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      },
    });

  function readData<T = AuthTokens>(response: { body: unknown }): T {
    const envelope = response.body as { success: boolean; data: T };
    expect(envelope.success).toBe(true);
    return envelope.data;
  }

  function postRefresh(token: string) {
    return request(app.getHttpServer())
      .post('/api/auth/refresh')
      .send({ refreshToken: token });
  }

  async function decodeRefresh(token: string): Promise<RefreshPayload> {
    return jwtService.verifyAsync<RefreshPayload>(token, {
      secret: configService.get<string>('JWT_REFRESH_SECRET'),
    });
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    // ValidationPipe/AllExceptionsFilter/ResponseInterceptor are registered
    // globally by AppModule (APP_PIPE/APP_FILTER/APP_INTERCEPTOR) — do not
    // re-register them here.
    // main.ts installs request context outside AppModule.
    app.use((req: Request, _res: Response, next: NextFunction) =>
      requestHostContext.run(
        {
          hostname: req.hostname,
          platform: resolveClientPlatform(
            req.headers[CLIENT_PLATFORM_HEADER],
            req.headers['user-agent'],
          ),
        },
        next,
      ),
    );
    app.setGlobalPrefix('api');
    await app.init();
    // Listen on an ephemeral port before any request is made. supertest only
    // starts (and then closes) its own listener when the server has no
    // address, so with the Promise.all bursts below the first request's
    // server.close() would reset the sockets of its still-connecting
    // siblings (ECONNRESET). A server that is already listening is never
    // started or closed by supertest; app.close() in afterAll shuts it down.
    await app.listen(0);

    prisma = app.get(PrismaService);
    jwtService = app.get(JwtService);
    configService = app.get(ConfigService);

    otpHasher = OtpCodeHasher.fromConfig(configService);

    // A brand-new phone signs up through the real flow: code + chosen
    // password (the only customer sign-up there is).
    await giveCode(refreshPhone, '100000');
    const registered = await request(app.getHttpServer())
      .post('/api/auth/otp/verify')
      .set('X-Client-Platform', 'MOBILE')
      .send({
        phone: refreshPhone,
        code: '100000',
        password: 'qa-refresh-password',
      })
      .expect(200);

    const session = readData<AuthTokens & { user: { id: string } }>(registered);
    userId = session.user.id;
    refreshToken = session.refreshToken;
  });

  afterAll(async () => {
    // Isolated test database — safe to hard-delete everything this suite
    // touched. refresh_tokens and user_sessions cascade from the user row.
    const otpUser = await prisma.user.findUnique({
      where: { phone: otpPhone },
    });
    const userIds = [userId, otpUser?.id].filter((id): id is string =>
      Boolean(id),
    );
    await prisma.wallet.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.otpCode.deleteMany({
      where: { phone: { in: [otpPhone, refreshPhone] } },
    });
    await app.close();
  });

  it('parallel refreshes with one token: exactly one 200', async () => {
    const responses = await Promise.all(
      Array.from({ length: 8 }, () => postRefresh(refreshToken)),
    );

    const winners = responses.filter((res) => res.status === 200);
    const losers = responses.filter((res) => res.status === 401);
    expect(winners).toHaveLength(1);
    expect(losers).toHaveLength(7);
    for (const res of losers) {
      expect(res.body).toEqual({
        success: false,
        message: 'Invalid or expired refresh token',
      });
    }

    const [winner] = winners;
    const tokens = readData(winner);
    expect(typeof tokens.accessToken).toBe('string');
    expect(typeof tokens.refreshToken).toBe('string');
    refreshToken = tokens.refreshToken;
  });

  it('one live token remains after the burst', async () => {
    const live = await prisma.refreshToken.findMany({
      where: { userId, revoked: false },
    });
    const { jti } = await decodeRefresh(refreshToken);

    expect(live).toHaveLength(1);
    expect(live[0].id).toBe(jti);
  });

  it('sequential reuse: 200 then 401', async () => {
    const consumed = refreshToken;

    const first = await postRefresh(consumed).expect(200);
    refreshToken = readData(first).refreshToken;

    const replay = await postRefresh(consumed).expect(401);
    expect(replay.body).toEqual({
      success: false,
      message: 'Invalid or expired refresh token',
    });
  });

  it('the rotated token refreshes again: 200', async () => {
    const res = await postRefresh(refreshToken).expect(200);
    expect(readData(res).refreshToken).not.toBe(refreshToken);
    refreshToken = readData(res).refreshToken;
  });

  const profile = (access: string) =>
    request(app.getHttpServer())
      .get('/api/users/me')
      .set('Authorization', 'Bearer ' + access);

  async function stage(platform: 'WEB' | 'MOBILE', code: string) {
    const step = await request(app.getHttpServer())
      .post('/api/auth/phone/verify-password')
      .send({ phone: refreshPhone, password: 'qa-refresh-password' })
      .expect(200);
    await giveCode(refreshPhone, code);
    const res = await request(app.getHttpServer())
      .post('/api/auth/otp/verify')
      .set('X-Client-Platform', platform)
      .send({
        phone: refreshPhone,
        code,
        stepToken: readData<{ stepToken: string }>(step).stepToken,
      })
      .expect(409);
    expect(res.body).toMatchObject({
      code: 'SESSION_SWITCH_REQUIRED',
      success: false,
    });
    expect(res.body.data).toBeUndefined();
    expect(res.body.accessToken).toBeUndefined();
    expect(res.body.refreshToken).toBeUndefined();
    return res.body as { switchToken: string; currentPlatform: string };
  }

  const confirm = (switchToken: string, platform = 'WEB') =>
    request(app.getHttpServer())
      .post('/api/auth/session-switch/confirm')
      .set('X-Client-Platform', platform)
      .send({ switchToken });

  it('keeps mobile signed in on cancel and refuses replay, wrong target and expiry', async () => {
    const first = readData(await postRefresh(refreshToken).expect(200));
    refreshToken = first.refreshToken;
    const attempt = await stage('WEB', '200000');
    expect(attempt.currentPlatform).toBe('MOBILE');
    await profile(first.accessToken).expect(200);
    await confirm(attempt.switchToken, 'MOBILE').expect(409);
    await request(app.getHttpServer())
      .post('/api/auth/session-switch/cancel')
      .send({ switchToken: attempt.switchToken })
      .expect(200);
    await confirm(attempt.switchToken).expect(409);
    const expired = await stage('WEB', '200001');
    await prisma.sessionSwitch.updateMany({
      where: { userId },
      data: { expiresAt: new Date(0) },
    });
    await confirm(expired.switchToken).expect(409);
    await profile(first.accessToken).expect(200);
  });

  it('a confirmed website switch revokes the phone only after consent, even across refresh', async () => {
    const attempt = await stage('WEB', '200002');
    const first = readData(await postRefresh(refreshToken).expect(200));
    await profile(first.accessToken).expect(200);
    const second = readData(await confirm(attempt.switchToken).expect(200));
    await confirm(attempt.switchToken).expect(409);
    refreshToken = second.refreshToken;
    await profile(first.accessToken).expect(401);
    await postRefresh(first.refreshToken).expect(401);
    await profile(second.accessToken).expect(200);
  });

  it('website to mobile: only one confirmation can replace the reviewed session', async () => {
    const a = await stage('MOBILE', '200003');
    const b = await stage('MOBILE', '200004');
    expect(a.currentPlatform).toBe('WEB');
    const replies = await Promise.all(
      [a, a, b, b].map(({ switchToken }) => confirm(switchToken, 'MOBILE')),
    );
    expect(replies.map((r) => r.status).sort()).toEqual([200, 409, 409, 409]);
    const winner = readData(replies.find((r) => r.status === 200)!);
    await postRefresh(refreshToken).expect(401);
    await profile(winner.accessToken).expect(200);
    refreshToken = winner.refreshToken;
    await expect(
      prisma.refreshToken.count({ where: { userId, revoked: false } }),
    ).resolves.toBe(1);
    await expect(
      prisma.sessionSwitch.count({ where: { userId } }),
    ).resolves.toBe(0);
  });

  it('logout then refresh: 401', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/logout')
      .send({ refreshToken })
      .expect(200);

    await postRefresh(refreshToken).expect(401);
    const live = await prisma.refreshToken.count({
      where: { userId, revoked: false },
    });
    expect(live).toBe(0);
  });

  it('simultaneous verified sign-ins after logout create one session and ask the other device first', async () => {
    const auth = app.get(AuthService);
    const account = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
    });
    const attempts = await Promise.allSettled(
      (['WEB', 'MOBILE'] as const).map((platform) =>
        requestHostContext.run({ hostname: 'localhost', platform }, () =>
          auth.completeSignIn(account),
        ),
      ),
    );
    expect(
      attempts.filter((attempt) => attempt.status === 'fulfilled'),
    ).toHaveLength(1);
    const pending = attempts.find((attempt) => attempt.status === 'rejected');
    expect(pending).toMatchObject({
      reason: { code: 'SESSION_SWITCH_REQUIRED' },
    });
    const winner = attempts.find((attempt) => attempt.status === 'fulfilled')!;
    await profile(winner.value.accessToken).expect(200);
    await expect(
      prisma.refreshToken.count({ where: { userId, revoked: false } }),
    ).resolves.toBe(1);
    await expect(
      prisma.sessionSwitch.count({ where: { userId } }),
    ).resolves.toBe(1);
  });

  it('parallel OTP verifies with one code: exactly one 200', async () => {
    await giveCode(otpPhone, OTP_CODE);

    const responses = await Promise.all(
      Array.from({ length: 4 }, () =>
        request(app.getHttpServer()).post('/api/auth/otp/verify').send({
          phone: otpPhone,
          code: OTP_CODE,
          password: 'qa-otp-password',
        }),
      ),
    );

    expect(responses.filter((res) => res.status === 200)).toHaveLength(1);
    expect(responses.filter((res) => res.status === 401)).toHaveLength(3);

    const accounts = await prisma.user.count({ where: { phone: otpPhone } });
    expect(accounts).toBe(1);
    const unconsumed = await prisma.otpCode.count({
      where: { phone: otpPhone, consumedAt: null },
    });
    expect(unconsumed).toBe(0);
  });
});
