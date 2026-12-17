import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { randomInt } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { OtpCodeHasher } from '../src/otp/otp-code.hasher';

it('requires an allowed browser, cookie and selector. Logout fences a rotating session and blocks live bearer reuse', async () => {
  const origin = 'http://localhost:3003';
  const old = process.env.CORS_ORIGINS;
  process.env.CORS_ORIGINS = origin;
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app: INestApplication<App> = module.createNestApplication();
  app.setGlobalPrefix('api');
  await app.init();
  const db = app.get(PrismaService);
  const phone = '+959' + randomInt(10000000, 99999999);
  const post = (path: string, from = origin) =>
    request(app.getHttpServer())
      .post('/api/auth/' + path)
      .set('Origin', from)
      .set('X-Myanflix-Session', 'cookie');
  const profile = (token: string) =>
    request(app.getHttpServer())
      .get('/api/users/me')
      .set('Authorization', 'Bearer ' + token);
  try {
    const hasher = OtpCodeHasher.fromConfig(app.get(ConfigService));
    await db.otpCode.create({
      data: {
        phone,
        codeHash: hasher.hash(phone, '123456'),
        expiresAt: new Date(Date.now() + 60000),
      },
    });
    const body = { phone, code: '123456', password: 'browser-qa-password' };
    await post('otp/verify', 'https://untrusted.example')
      .send(body)
      .expect(403);
    const login = await post('otp/verify').send(body).expect(200);
    const first = login.headers['set-cookie'][0];
    expect(first).toMatch(/HttpOnly/);
    expect(first).toMatch(/SameSite=Strict/);
    const { refreshToken, accessToken, user } = (
      login.body as {
        data: {
          refreshToken: string;
          accessToken: string;
          user: { id: string };
        };
      }
    ).data;
    const rotatedAccess = (response: request.Response) =>
      (response.body as { data: { accessToken: string } }).data.accessToken;
    expect(refreshToken).toMatch(/^cookie\.[0-9a-f-]{36}$/);
    await profile(accessToken).expect(200);
    await post('refresh').send({ refreshToken }).expect(401);
    const rotate = await post('refresh')
      .set('Cookie', first.split(';')[0])
      .send({ refreshToken })
      .expect(200);
    const cookie = rotate.headers['set-cookie'][0].split(';')[0];
    const [refresh, logout] = await Promise.all([
      post('refresh').set('Cookie', cookie).send({ refreshToken }),
      post('logout').set('Cookie', cookie).send({ refreshToken }),
    ]);
    expect(logout.status).toBe(200);
    expect([200, 401]).toContain(refresh.status);
    await profile(accessToken).expect(401);
    await profile(rotatedAccess(rotate)).expect(401);
    if (refresh.status === 200)
      await profile(rotatedAccess(refresh)).expect(401);
    expect(
      await db.refreshToken.count({
        where: { userId: user.id, revoked: false },
      }),
    ).toBe(0);
  } finally {
    await db.wallet.deleteMany({ where: { user: { phone } } });
    await db.user.deleteMany({ where: { phone } });
    await db.otpCode.deleteMany({ where: { phone } });
    await app.close();
    if (old === undefined) delete process.env.CORS_ORIGINS;
    else process.env.CORS_ORIGINS = old;
  }
});
