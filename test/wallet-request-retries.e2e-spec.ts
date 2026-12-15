import { randomUUID } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../src/prisma/prisma.service';
import { WalletService } from '../src/wallet/wallet.service';
import { WithdrawalsService } from '../src/withdrawals/withdrawals.service';
import { SubscriptionsService } from '../src/subscriptions/subscriptions.service';
import { RealtimeGateway } from '../src/realtime/realtime.gateway';
import { FinanceSettingsService } from '../src/finance-settings/finance-settings.service';
import { WithdrawalCodeService } from '../src/withdrawal-code/withdrawal-code.service';

describe('wallet request idempotency on PostgreSQL', () => {
  const db = new PrismaService(
    new ConfigService({ DATABASE_URL: process.env.DATABASE_URL }),
  );
  const userId = randomUUID();
  const planId = randomUUID();
  const gateway = {
    notifyUserBalanceUpdated: jest.fn(),
    notifyAdminsWithdrawalCreated: jest.fn(),
  };
  let withdrawals: WithdrawalsService;
  let subscriptions: SubscriptionsService;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      providers: [
        WithdrawalsService,
        SubscriptionsService,
        WalletService,
        { provide: PrismaService, useValue: db },
        { provide: RealtimeGateway, useValue: gateway },
        {
          provide: FinanceSettingsService,
          useValue: {
            getLimits: () => ({
              minWithdrawalAmount: 1,
              maxWithdrawalAmount: 10000,
            }),
          },
        },
        {
          provide: WithdrawalCodeService,
          useValue: { assertValidForWithdrawal: jest.fn() },
        },
      ],
    })
      .useMocker(() => ({}))
      .compile();
    withdrawals = module.get(WithdrawalsService);
    subscriptions = module.get(SubscriptionsService);
    await db.user.create({
      data: {
        id: userId,
        username: 'retry_' + userId,
        password: 'fixture-only',
        wallet: { create: { balance: 1000 } },
      },
    });
    await db.subscriptionPlan.create({
      data: { id: planId, name: 'Retry fixture', price: 50, durationDays: 7 },
    });
  });

  afterAll(async () => {
    try {
      await db.$transaction([
        db.withdrawal.deleteMany({ where: { userId } }),
        db.userSubscription.deleteMany({ where: { userId } }),
        db.transaction.deleteMany({ where: { userId } }),
        db.wallet.deleteMany({ where: { userId } }),
        db.subscriptionPlan.deleteMany({ where: { id: planId } }),
        db.user.deleteMany({ where: { id: userId } }),
      ]);
    } finally {
      await db.$disconnect();
    }
  });

  const requestKey = randomUUID();
  const input = {
    idempotencyKey: requestKey,
    amount: 900,
    accountType: 'fixture',
    accountName: 'Test recipient',
    accountNumber: 'test-account',
  };

  it('returns one withdrawal and debits once under concurrent sends and a full-balance retry', async () => {
    const responses = await Promise.all(
      Array.from({ length: 4 }, () => withdrawals.create(userId, input)),
    );
    expect(new Set(responses.map((w) => w.id)).size).toBe(1);
    expect(responses.every((w) => w.balanceAfter === 100)).toBe(true);
    const retry = await withdrawals.create(userId, input);
    expect(JSON.parse(JSON.stringify(retry))).toEqual(
      JSON.parse(JSON.stringify(responses[0])),
    );
    await expect(
      withdrawals.create(userId, { ...input, accountNumber: 'different' }),
    ).rejects.toMatchObject({ code: 'WALLET_INTENT_CONFLICT' });
    expect(await db.withdrawal.count({ where: { userId } })).toBe(1);
    expect(
      (
        await db.wallet.findUniqueOrThrow({ where: { userId } })
      ).balance.toNumber(),
    ).toBe(100);
    expect(gateway.notifyAdminsWithdrawalCreated).toHaveBeenCalledTimes(1);
  });

  it('refuses a pending intent replayed under a different login before accessing the wallet', async () => {
    await expect(
      withdrawals.create(userId, { ...input, requestUserId: randomUUID() }),
    ).rejects.toMatchObject({ code: 'WALLET_ACCOUNT_CHANGED' });
  });

  it('scopes the same key to its operation, then treats a fresh key as an intentional renewal', async () => {
    const responses = await Promise.all(
      Array.from({ length: 4 }, () =>
        subscriptions.subscribe(userId, planId, requestKey),
      ),
    );
    expect(new Set(responses.map((s) => s.id)).size).toBe(1);
    const expires = new Date(responses[0].expiresAt).getTime();
    await expect(
      subscriptions.subscribe(userId, planId, randomUUID(), userId, 0),
    ).rejects.toMatchObject({ status: 409 });
    const renewal = await subscriptions.subscribe(
      userId,
      planId,
      randomUUID(),
      userId,
      expires,
    );
    expect(renewal.id).not.toBe(responses[0].id);
    expect(
      new Date(renewal.expiresAt).getTime() -
        new Date(responses[0].expiresAt).getTime(),
    ).toBe(7 * 86400000);
    await db.subscriptionPlan.update({
      where: { id: planId },
      data: { isActive: false },
    });
    expect((await subscriptions.subscribe(userId, planId, requestKey)).id).toBe(
      responses[0].id,
    );
    expect(await db.userSubscription.count({ where: { userId } })).toBe(2);
    expect(await db.transaction.count({ where: { userId } })).toBe(3);
    expect(
      (
        await db.wallet.findUniqueOrThrow({ where: { userId } })
      ).balance.toNumber(),
    ).toBe(0);
  });

  it('only one of two devices can buy against the same reviewed subscription period', async () => {
    const who = randomUUID();
    await db.user.create({
      data: {
        id: who,
        username: 'renew_' + who,
        password: 'test-only',
        wallet: { create: { balance: 1000 } },
      },
    });
    try {
      await db.subscriptionPlan.update({
        where: { id: planId },
        data: { isActive: true },
      });
      const attempts = await Promise.allSettled(
        Array.from({ length: 6 }, () =>
          subscriptions.subscribe(who, planId, randomUUID(), who, 0),
        ),
      );
      expect(attempts.filter((a) => a.status === 'fulfilled')).toHaveLength(1);
      for (const a of attempts)
        if (a.status === 'rejected')
          expect(a.reason).toMatchObject({ status: 409 });
      expect(await db.userSubscription.count({ where: { userId: who } })).toBe(
        1,
      );
      expect(
        (
          await db.wallet.findUniqueOrThrow({ where: { userId: who } })
        ).balance.toNumber(),
      ).toBe(950);
    } finally {
      await db.userSubscription.deleteMany({ where: { userId: who } });
      await db.transaction.deleteMany({ where: { userId: who } });
      await db.wallet.deleteMany({ where: { userId: who } });
      await db.user.delete({ where: { id: who } });
    }
  });
});
