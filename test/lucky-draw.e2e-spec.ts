import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { WalletService } from '../src/wallet/wallet.service';
import { LuckyService } from '../src/lucky-draw/lucky.service';
import * as proof from '../src/lucky-draw/lucky-proof';

describe('Lucky Draw API on PostgreSQL', () => {
  let app: INestApplication;
  let db: PrismaService;
  const ids: string[] = [],
    tokens: string[] = [],
    campaigns: string[] = [];
  const adminPath = '/api/lottery/admin/lucky-draws',
    path = '/api/lottery/lucky-draws';
  const auth = (i: number) => 'Bearer ' + tokens[i];
  const get = (p: string, i = 1) =>
    request(app.getHttpServer()).get(p).set('Authorization', auth(i));
  const post = (p: string, body: object, i: number) =>
    request(app.getHttpServer())
      .post(p)
      .set('Authorization', auth(i))
      .send(body);
  async function create(last = 5, duplicate = false) {
    const dto = {
      id: randomUUID(),
      name: 'Prize',
      description: 'Test edition',
      price: 100,
      first: 1,
      last,
      pictureUrl:
        'http://localhost/' +
        (process.env.MINIO_BUCKET || 'movies') +
        '/images/lottery/test.png',
      startsAt: new Date(Date.now() - 10000).toISOString(),
      endsAt: new Date(Date.now() + 600000).toISOString(),
    };
    const responses = await Promise.all(
      Array.from({ length: duplicate ? 4 : 1 }, () =>
        post(adminPath, dto, 0).expect(201),
      ),
    );
    const r = responses[0];
    if (duplicate) {
      expect(
        responses.every((response) => response.body.data.id === dto.id),
      ).toBe(true);
      await post(adminPath, { ...dto, price: dto.price + 1 }, 0).expect(409);
    }
    const id = r.body.data.id;
    campaigns.push(id);
    return id;
  }
  const buy = (
    id: string,
    numbers: number[],
    user = 1,
    requestKey = randomUUID(),
  ) => post(path + '/' + id + '/purchases', { numbers, requestKey }, user);
  beforeAll(async () => {
    app = (
      await Test.createTestingModule({ imports: [AppModule] }).compile()
    ).createNestApplication();
    app.setGlobalPrefix('api');
    await app.listen(0, '127.0.0.1');
    db = app.get(PrismaService);
    for (const role of ['SUPER_ADMIN', 'USER', 'USER'] as const) {
      const u = await db.user.create({
        data: {
          username: 'lucky-' + randomUUID(),
          password: 'test-only',
          role,
          wallet: { create: { balance: 1000 } },
        },
      });
      ids.push(u.id);
      tokens.push(
        await app
          .get(JwtService)
          .signAsync({ sub: u.id }, { secret: process.env.JWT_SECRET }),
      );
    }
  });
  afterAll(async () => {
    if (db) {
      await db.luckyTicket.deleteMany({
        where: { campaignId: { in: campaigns } },
      });
      await db.luckyPurchase.deleteMany({
        where: { campaignId: { in: campaigns } },
      });
      await db.luckyCampaign.deleteMany({ where: { id: { in: campaigns } } });
      await db.transaction.deleteMany({ where: { userId: { in: ids } } });
      await db.wallet.deleteMany({ where: { userId: { in: ids } } });
      await db.user.deleteMany({ where: { id: { in: ids } } });
    }
    if (app) await app.close();
  });
  it('retries one admin campaign draft concurrently without opening other pools', async () => {
    await create(5, true);
  });

  it('restricts management, rejects duplicate inputs, and gives a contested number to one wallet only', async () => {
    await get(adminPath).expect(403);
    const id = await create();
    await buy(id, [2, 2]).expect(400);
    await buy(id, [0]).expect(400);
    const before = await db.transaction.count({
      where: { userId: { in: ids } },
    });
    const replies = await Promise.all([buy(id, [1, 2], 1), buy(id, [2, 3], 2)]);
    expect(replies.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await db.luckyTicket.count({ where: { campaignId: id } })).toBe(2);
    expect(await db.transaction.count({ where: { userId: { in: ids } } })).toBe(
      before + 1,
    );
    const winner = replies[0].status === 201 ? 1 : 2,
      loser = 3 - winner;
    const mine = await get(path + '/mine', winner).expect(200);
    expect(mine.body.data.items.find((c) => c.id === id).owned).toHaveLength(2);
    expect(
      (await get(path + '/mine', loser)).body.data.items.some(
        (c) => c.id === id,
      ),
    ).toBe(false);
    expect(
      (
        await db.wallet.findUniqueOrThrow({ where: { userId: ids[loser] } })
      ).balance.toNumber(),
    ).toBe(1000);
    await get(adminPath + '/' + id + '/tickets?search=%23002', 0)
      .expect(200)
      .expect((r) => {
        expect(r.body.data.items).toHaveLength(1);
        expect(r.body.data.total).toBe(1);
      });
  });
  it('replays simultaneous requests, closes on sellout, and records a single reproducible result', async () => {
    const id = await create(2);
    const key = randomUUID();
    const [a, b] = await Promise.all([
      buy(id, [1, 2], 1, key),
      buy(id, [2, 1], 1, key.toUpperCase()),
    ]);
    expect(a.status).toBe(201);
    expect(b.body.data.purchaseId).toBe(a.body.data.purchaseId);
    await buy(id, [1], 1, key).expect(409);
    await buy(id, [1], 2).expect(409);
    const sealed = (await get(path + '/' + id)).body.data;
    expect(sealed.status).toBe('ended');
    expect(sealed.poolHash).toBe(proof.poolDigest([1, 2]));
    expect(Date.parse(sealed.beaconAt)).toBeGreaterThan(Date.now());
    await post(adminPath + '/' + id + '/winner', {}, 0).expect(409);
    // A historical fixture simulates the committed round becoming available. No external network in CI.
    await db.luckyCampaign.update({ where: { id }, data: { beaconRound: 1 } });
    const randomness = 'ab'.repeat(32);
    const beacon = jest
      .spyOn(proof, 'verifiedRandomness')
      .mockResolvedValue(randomness);
    try {
      const [x, y] = await Promise.all([
        post(adminPath + '/' + id + '/winner', {}, 0),
        post(adminPath + '/' + id + '/winner', {}, 0),
      ]);
      expect(x.status).toBe(201);
      expect(y.body.data.drawnAt).toBe(x.body.data.drawnAt);
      expect(x.body.data.winningNumber).toBe(
        proof.selectWinner(id, [1, 2], randomness),
      );
      expect((await get(path + '/' + id)).body.data.status).toBe('announced');
      const results = (await get(path + '/results', 2).expect(200)).body.data
        .items;
      expect(results.find((r) => r.id === id)).not.toHaveProperty('winner');
      const staff = (await get(adminPath, 0).expect(200)).body.data;
      expect(staff.total).toBe(await db.luckyCampaign.count());
      expect(staff.items.find((r) => r.id === id).winner.id).toBe(ids[1]);
    } finally {
      beacon.mockRestore();
    }
  });
  it('rejects insufficient funds and closes expired sales before the job runs', async () => {
    const id = await create(50);
    await buy(
      id,
      Array.from({ length: 20 }, (_, i) => i + 1),
    ).expect(400);
    expect(await db.luckyTicket.count({ where: { campaignId: id } })).toBe(0);
    await db.luckyCampaign.update({
      where: { id },
      data: { endsAt: new Date(Date.now() - 1000) },
    });
    await buy(id, [1]).expect(409);
    await app.get(LuckyService).closeDue();
    const c = await db.luckyCampaign.findUniqueOrThrow({ where: { id } });
    expect(c.closedAt).toBeInstanceOf(Date);
    expect(c.beaconRound).toBeNull();
    await post(adminPath + '/' + id + '/winner', {}, 0).expect(409);
  });
  it('totals paid sales per campaign and counts repeat buyers once', async () => {
    const id = await create();
    const empty = await create();
    const key = randomUUID();
    await buy(id, [1, 2], 1, key).expect(201);
    await buy(id, [1, 2], 1, key).expect(201);
    await buy(id, [3], 1).expect(201);
    await buy(id, [4], 2).expect(201);
    const { items } = (await get(adminPath, 0).expect(200)).body.data;
    expect(items.find((row) => row.id === id)).toMatchObject({
      sold: 4,
      revenueKs: 400,
      buyers: 2,
    });
    const detailPath = adminPath + '/' + id;
    await get(detailPath, 1).expect(403);
    await get(adminPath + '/' + randomUUID(), 0).expect(404);
    const detail = (await get(detailPath, 0).expect(200)).body.data;
    expect(detail.campaign).toEqual(items.find((row) => row.id === id));
    expect(Date.parse(detail.serverTime)).toBeGreaterThan(0);
    expect(items.find((row) => row.id === empty)).toMatchObject({
      sold: 0,
      revenueKs: 0,
      buyers: 0,
    });
  });

  it.each([false, true])(
    'only one purchase wins eight independent keys (multiple accounts: %s)',
    async (multiple) => {
      const id = await create();
      const users = ids.slice(1);
      const balances = async () =>
        (
          await db.wallet.findMany({
            where: { userId: { in: users } },
            orderBy: { userId: 'asc' },
          })
        ).map((w) => ({ userId: w.userId, balance: w.balance.toNumber() }));
      const before = await balances();
      const ledger = () =>
        db.transaction.count({ where: { userId: { in: users } } });
      const count = await ledger();
      const results = await Promise.all(
        Array.from({ length: 8 }, (_, i) =>
          buy(id, [1], multiple ? 1 + (i % 2) : 1).set(
            'X-Client-Platform',
            i % 2 ? 'WEB' : 'MOBILE',
          ),
        ),
      );
      expect(results.map((r) => r.status).sort()).toEqual([
        201, 409, 409, 409, 409, 409, 409, 409,
      ]);
      const receipts = await db.luckyPurchase.findMany({
        where: { campaignId: id },
        include: { tickets: true },
      });
      expect(receipts).toHaveLength(1);
      const [receipt] = receipts;
      expect(receipt.tickets.map((t) => t.number)).toEqual([1]);
      // Verify the physical primary key independently of the service lock.
      await expect(
        db.luckyTicket.create({
          data: { campaignId: id, number: 1, purchaseId: receipt.id },
        }),
      ).rejects.toMatchObject({ code: 'P2002' });
      expect(receipt.id).toBe(
        results.find((r) => r.status === 201)!.body.data.purchaseId,
      );
      expect(await balances()).toEqual(
        before.map((w) => ({
          ...w,
          balance: w.balance - (w.userId === receipt.userId ? 100 : 0),
        })),
      );
      expect(await ledger()).toBe(count + 1);
      expect(
        (await db.luckyCampaign.findUniqueOrThrow({ where: { id } })).sold,
      ).toBe(1);
    },
  );

  it('rolls back a debit that finishes after ticket sales close', async () => {
    const id = await create();
    const endsAt = new Date(Date.now() + 800);
    await db.luckyCampaign.update({ where: { id }, data: { endsAt } });
    const service = app.get(WalletService);
    const debit = service.debitWithinTransaction.bind(service);
    const before = await service.getByUserId(ids[2]);
    const spy = jest
      .spyOn(service, 'debitWithinTransaction')
      .mockImplementationOnce(async (...args) => {
        const result = await debit(...args);
        await new Promise((resolve) =>
          setTimeout(resolve, endsAt.getTime() - Date.now() + 20),
        );
        return result;
      });
    try {
      const result = await buy(id, [2], 2);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(result.status).toBe(409);
      expect(await db.luckyPurchase.count({ where: { campaignId: id } })).toBe(
        0,
      );
      expect(
        (await service.getByUserId(ids[2])).balance.equals(before.balance),
      ).toBe(true);
    } finally {
      spy.mockRestore();
    }
  });

  it('Thai checkout rejects a second device with stale holdings but permits a reviewed repeat purchase', async () => {
    const drawNo = 52026;
    const draw = await db.lotteryDraw.create({
      data: {
        drawNo,
        thaiDrawDate: new Date('2031-03-01'),
        drawAt: new Date('2031-03-01T10:00:00Z'),
        salesCloseAt: new Date('2031-03-01T09:00:00Z'),
        openedAt: new Date(),
        status: 'OPEN',
        ticketPrice: 10,
        maxPerNumber: 20,
      },
    });
    const checkout = (expectedHeld: number, idempotencyKey = randomUUID()) =>
      post(
        '/api/lottery/purchases',
        {
          drawNo,
          idempotencyKey,
          lines: [{ number: '120034', quantity: 1, expectedHeld }],
        },
        2,
      );
    try {
      const results = await Promise.all([checkout(0), checkout(0)]);
      expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
      const key = randomUUID();
      const replay = await checkout(1, key).expect(201);
      expect(
        (await checkout(1, key.toUpperCase()).expect(201)).body.data.ref,
      ).toBe(replay.body.data.ref);
      expect(await db.lotteryTicket.count({ where: { drawId: draw.id } })).toBe(
        2,
      );
    } finally {
      await db.lotteryTicket.deleteMany({ where: { drawId: draw.id } });
      await db.lotteryPurchase.deleteMany({ where: { drawId: draw.id } });
      await db.lotteryDraw.delete({ where: { id: draw.id } });
    }
  });
});
