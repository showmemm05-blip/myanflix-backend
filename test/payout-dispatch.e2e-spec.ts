import { randomUUID } from 'node:crypto';
import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { MachineTokenGuard } from '../src/bank-events/machine-token.guard';
import { MonitorPayoutPreparationController } from '../src/bank-events/payout-preparation.controller';
import { ConfigService } from '@nestjs/config';
import { AuditService } from '../src/audit/audit.service';
import { PayoutPreparationService } from '../src/bank-events/payout-preparation.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { PaymentAccountLedgerService } from '../src/payment-accounts/payment-account-ledger.service';
import { WalletService } from '../src/wallet/wallet.service';
import { WithdrawalsService } from '../src/withdrawals/withdrawals.service';
import type { AuthenticatedUser } from '../src/auth/types/authenticated-user.type';

describe('Payout dispatch fences on PostgreSQL', () => {
  const db = new PrismaService(new ConfigService());
  const audit = new AuditService(db);
  const storage = {
    uploadBuffer: jest.fn(),
    deleteObject: jest.fn().mockResolvedValue(undefined),
  };
  const realtime = {
    notifyUserWithdrawalUpdated: jest.fn(),
    notifyUserNotificationCreated: jest.fn(),
    notifyUserBalanceUpdated: jest.fn(),
    notifyAdminsWithdrawalVerificationUpdated: jest.fn(),
    notifyAdminsPaymentAccountUpdated: jest.fn(),
    notifyAdminsWithdrawalUpdated: jest.fn(),
    notifyAdminsBankTransactionCreated: jest.fn(),
    notifyAdminsBankTransactionUpdated: jest.fn(),
  };
  const withdrawals = new WithdrawalsService(
    db,
    new WalletService(db),
    realtime as never,
    {} as never,
    new PaymentAccountLedgerService(db, audit),
    audit,
    storage as never,
    { ownsBankScreenshot: () => false } as never,
    {} as never,
  );
  const payouts = new PayoutPreparationService(
    db,
    storage as never,
    withdrawals,
    audit,
  );
  const suffix = randomUUID();
  const customers: string[] = [];
  const userId = randomUUID(),
    staffId = randomUUID();
  const admin = {
    id: staffId,
    username: 'staff_' + suffix,
    role: 'ADMIN',
  } as AuthenticatedUser;
  const accounts: string[] = [];
  const records: string[] = [];
  const png = Buffer.from('89504e470d0a1a0a', 'hex');

  beforeAll(async () => {
    await db.user.createMany({
      data: [
        {
          id: userId,
          username: 'customer_' + suffix,
          password: 'fixture-only',
        },
        {
          id: staffId,
          username: admin.username,
          password: 'fixture-only',
          role: 'ADMIN',
        },
      ],
    });
    await db.wallet.create({ data: { userId, balance: 1000 } });
  });

  afterAll(async () => {
    try {
      await db.bankTransaction.deleteMany({
        where: { paymentAccountId: { in: accounts } },
      });
      await db.paymentAccountTransaction.deleteMany({
        where: { paymentAccountId: { in: accounts } },
      });
      await db.notification.deleteMany({ where: { userId: {in:[userId,...customers]} } });
      await db.withdrawal.deleteMany({ where: { userId: {in:[userId,...customers]} } });
      await db.transaction.deleteMany({ where: { userId: {in:[userId,...customers]} } });
      await db.wallet.deleteMany({ where: { userId: {in:[userId,...customers]} } });
      await db.paymentAccount.deleteMany({ where: { id: { in: accounts } } });
      await db.auditLog.deleteMany({
        where: { OR: [{ targetId: { in: records } }, { actorId: staffId }] },
      });
      await db.user.deleteMany({ where: { id: { in: [userId, staffId,...customers] } } });
    } finally {
      await db.$disconnect();
    }
  });

  async function account() {
    const row = await db.paymentAccount.create({
      data: {
        type: 'KBZPay',
        accountName: 'fixture',
        accountNumber: '09000000000',
        balance: 10000,
      },
    });
    accounts.push(row.id);
    return row.id;
  }

  async function queue(accountId: string) {
    // Separate customers can legitimately pay out the same amount to the
    // same phone. Keep this ambiguity test independent of per-user dedup.
    const userId = randomUUID();
    customers.push(userId);
    await db.user.create({data:{id:userId,username:'payout_'+userId,password:'fixture-only',wallet:{create:{balance:1000}}}});

    const hold = await db.transaction.create({
      data: { userId, type: 'WITHDRAWAL', status: 'PENDING', amount: 100 },
    });
    const withdrawal = await db.withdrawal.create({
      data: {
        userId,
        accountType: 'KBZPay',
        accountName: 'Recipient',
        accountNumber: '09111111111',
        amount: 100,
        holdTransactionId: hold.id,
      },
    });
    records.push(withdrawal.id);
    await payouts.queue(withdrawal.id, accountId, 'Fixture', staffId);
    return withdrawal;
  }

  async function claim(accountId: string) {
    const { job } = await payouts.claim(accountId, 2);
    if (!job) throw new Error('Expected an exclusive payout precheck claim.');
    return job;
  }

  it('fences a replaced lease and grants only one confirmation under simultaneous claims, dispatch calls, and receipt replay', async () => {
    const a = await account();
    const w = await queue(a);
    const stale = await claim(a);
    await db.withdrawalPayoutPreparation.update({
      where: { withdrawalId: w.id },
      data: { updatedAt: new Date(0) },
    });
    const competing = await Promise.all([
      payouts.claim(a, 2),
      payouts.claim(a, 2),
    ]);
    const jobs = competing.flatMap((r) => (r.job ? [r.job] : []));
    expect(jobs).toHaveLength(1);
    const current = jobs[0];
    expect(current.id).not.toBe(stale.id);
    await expect(payouts.dispatch(stale.id, a)).rejects.toThrow('expired');
    const grants = await Promise.allSettled([
      payouts.dispatch(current.id, a),
      payouts.dispatch(current.id, a),
    ]);
    expect(grants.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    await payouts.report(current.id, 'Fixture: disconnected after bank step');
    await expect(payouts.claim(a, 2)).resolves.toEqual({ job: null });
    await expect(payouts.queue(w.id, a, 'Retry', staffId)).rejects.toThrow(
      'active preparation',
    );
    await expect(
      withdrawals.reject(w.id, admin, { reason: 'Missing receipt' }),
    ).rejects.toThrow('Reconcile');
    const bankTx = 'TX' + randomUUID().replaceAll('-', '');
    const time = new Date().toISOString();
    const upload = () =>
      payouts.saveReceipt(
        current.id,
        bankTx,
        png,
        time,
        '100.00',
        'fixture-phone',
      );
    await Promise.all([upload(), upload()]);
    await upload();
    const saved = await db.withdrawal.findUniqueOrThrow({
      where: { id: w.id },
      include: { payoutPreparation: true, bankTransaction: true },
    });
    expect(saved).toMatchObject({
      status: 'APPROVED',
      matchStatus: 'MATCHED',
      bankCheckedAt: expect.any(Date),
      transferPaymentAccountId: a,
      transferTransactionCode: bankTx.slice(-6).toUpperCase(),
      transferTransactionAt: new Date(time),
      transferScreenshotKey: saved.payoutPreparation!.receiptKey,
      bankTransaction: {
        direction: 'SENT',
        state: 'MATCHED',
        txCode: bankTx.toUpperCase(),
        deviceSerial: 'fixture-phone',
        screenshotKey: saved.payoutPreparation!.receiptKey,
        idempotencyKey: saved.transferEventKey,
      },
    });
    expect(saved.transferAmount?.toFixed(2)).toBe('100.00');
    expect(
      await db.bankTransaction.count({ where: { paymentAccountId: a } }),
    ).toBe(1);
    expect(realtime.notifyAdminsBankTransactionCreated).toHaveBeenCalledTimes(
      1,
    );
    expect(
      realtime.notifyAdminsWithdrawalVerificationUpdated,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        matchStatus: 'MATCHED',
        hasBankScreenshot: true,
        bankTransactionId: saved.bankTransaction!.id,
      }),
    );
    expect(
      (
        await db.transaction.findUniqueOrThrow({
          where: { id: w.holdTransactionId! },
        })
      ).status,
    ).toBe('COMPLETED');
    expect(
      await db.paymentAccountTransaction.count({
        where: { relatedWithdrawalId: w.id },
      }),
    ).toBe(1);
    expect(
      await db.auditLog.count({
        where: { targetId: w.id, action: 'withdrawal.approve' },
      }),
    ).toBe(1);

    const otherAccount = await account();
    const other = await queue(otherAccount);
    const next = await claim(otherAccount);
    await payouts.dispatch(next.id, otherAccount);
    await expect(
      payouts.saveReceipt(next.id, bankTx, png, new Date().toISOString()),
    ).rejects.toThrow('already assigned');
    expect(
      (await db.withdrawal.findUniqueOrThrow({ where: { id: other.id } }))
        .status,
    ).toBe('PENDING');
  });

  it('accepts the monitor multipart receipt through strict validation and exposes the match to admin', async () => {
    const module = await Test.createTestingModule({
      controllers: [MonitorPayoutPreparationController],
      providers: [{ provide: PayoutPreparationService, useValue: payouts }],
    })
      .overrideGuard(MachineTokenGuard)
      .useValue({ canActivate: () => true })
      .compile();
    const app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();
    try {
      const a = await account();
      const w = await queue(a);
      const job = await claim(a);
      await payouts.dispatch(job.id, a);
      const code = 'HTTP' + randomUUID().replaceAll('-', '').toUpperCase();
      const upload = (amount: string) =>
        request(app.getHttpServer())
          .post('/bank-events/payout-preparations/' + job.id + '/receipt')
          .field('receiptAmount', amount)
          .field('deviceSerial', 'fixture-phone')
          .field('txCode', code)
          .field('occurredAt', new Date().toISOString())
          .attach('file', png, 'receipt.png');
      await upload('1e2').expect(400);
      await upload('100.00').expect(201, { recorded: true });
      expect(await withdrawals.findOneAdmin(w.id)).toMatchObject({
        status: 'APPROVED',
        matchStatus: 'MATCHED',
        hasBankScreenshot: true,
        bankTransactionId: expect.any(String),
        transferAmount: 100,
      });
    } finally {
      await app.close();
    }
  });

  it('rejects mismatches before approval and reuses the exact outgoing record and screenshot', async () => {
    const a = await account();
    const w = await queue(a);
    const job = await claim(a);
    await payouts.dispatch(job.id, a);
    const code = 'TEST' + randomUUID().replaceAll('-', '').toUpperCase();
    const now = new Date();
    const upload = (amount: string) =>
      payouts.saveReceipt(
        job.id,
        code,
        png,
        now.toISOString(),
        amount,
        'fixture-phone',
      );
    await expect(upload('99.99')).rejects.toThrow('amount differs');
    await expect(
      payouts.saveReceipt(job.id, code, png, now.toISOString(), '100'),
    ).rejects.toThrow('required together');
    const bank = await db.bankTransaction.create({
      data: {
        paymentAccountId: a,
        deviceSerial: 'fixture-phone',
        direction: 'SENT',
        idempotencyKey: randomUUID(),
        amount: 100,
        currency: 'MMK',
        txCode: code,
        txCodeLast6: code.slice(-6),
        occurredAt: now,
        postedAt: now,
        counterpartyAccount: '09222222222',
        screenshotKey: 'existing.png',
      },
    });
    await expect(upload('100')).rejects.toThrow('conflicts');
    expect(
      (await db.withdrawal.findUniqueOrThrow({ where: { id: w.id } })).status,
    ).toBe('PENDING');
    expect(
      await db.paymentAccountTransaction.count({
        where: { relatedWithdrawalId: w.id },
      }),
    ).toBe(0);
    await db.bankTransaction.update({
      where: { id: bank.id },
      data: { counterpartyAccount: '09111111111' },
    });
    await upload('100');
    expect(
      await db.bankTransaction.count({ where: { paymentAccountId: a } }),
    ).toBe(1);
    expect(
      await db.bankTransaction.findUniqueOrThrow({ where: { id: bank.id } }),
    ).toMatchObject({
      linkedWithdrawalId: w.id,
      state: 'MATCHED',
      screenshotKey: 'existing.png',
    });
    expect(realtime.notifyAdminsBankTransactionUpdated).toHaveBeenCalled();
  });

  it('repairs an old saved receipt from new evidence without another ledger movement and respects staff unlink', async () => {
    const a = await account();
    const w = await queue(a);
    const job = await claim(a);
    await payouts.dispatch(job.id, a);
    const code = 'TEST' + randomUUID().replaceAll('-', '').toUpperCase();
    const time = new Date().toISOString();
    await payouts.saveReceipt(job.id, code, png, time);
    expect(
      await db.bankTransaction.count({ where: { paymentAccountId: a } }),
    ).toBe(0);
    const replay = () =>
      payouts.saveReceipt(job.id, code, png, time, '100', 'fixture-phone');
    await replay();
    await replay();
    expect(
      await db.bankTransaction.count({ where: { linkedWithdrawalId: w.id } }),
    ).toBe(1);
    expect(
      await db.paymentAccountTransaction.count({
        where: { relatedWithdrawalId: w.id },
      }),
    ).toBe(1);
    expect(
      await db.auditLog.count({
        where: { targetId: w.id, action: 'withdrawal.bank_match' },
      }),
    ).toBe(1);
    await withdrawals.reviewVerification(
      w.id,
      { action: 'unlink', note: 'Test unlink' },
      admin,
    );
    await replay();
    expect(
      await db.bankTransaction.count({ where: { linkedWithdrawalId: w.id } }),
    ).toBe(0);
    expect(
      await db.paymentAccountTransaction.count({
        where: { relatedWithdrawalId: w.id },
      }),
    ).toBe(1);
  });

  it('selects a read-only recovery attempt and rejects mismatched, ambiguous and reused bank receipts', async () => {
    const a = await account();
    const w = await queue(a),
      current = await claim(a);
    await payouts.dispatch(current.id, a);
    // Simulate a second ambiguous legacy attempt migrated to Needs review.
    const other = await queue(a);
    await db.withdrawalPayoutPreparation.update({
      where: { withdrawalId: other.id },
      data: { state: 'DISPATCH_AUTHORIZED', reason: 'Legacy payout' },
    });
    await expect(payouts.waitingForReceipt(a)).resolves.toMatchObject({
      needsSelection: true,
      job: null,
    });
    const bankTx = 'TX' + randomUUID().replaceAll('-', '');
    await payouts.matchBankReceipt(w.id, current.id, bankTx, admin);
    await expect(payouts.waitingForReceipt(a)).resolves.toMatchObject({
      job: { id: current.id, expectedTxCode: bankTx.toUpperCase() },
    });
    await expect(
      payouts.saveReceipt(
        current.id,
        'WRONG123',
        png,
        new Date().toISOString(),
      ),
    ).rejects.toThrow('active bank reference');
    await expect(
      payouts.saveReceipt(current.id, bankTx, png, new Date().toISOString()),
    ).rejects.toThrow('More than one');
    const bankAt = new Date();
    const record = await db.bankTransaction.create({
      data: {
        idempotencyKey: randomUUID(),
        paymentAccountId: a,
        deviceSerial: 'fixture',
        direction: 'SENT',
        amount: 100,
        currency: 'MMK',
        counterpartyAccount: '09111111111',
        counterparty: 'Recipient',
        txCode: bankTx,
        txCodeLast6: bankTx.slice(-6),
        occurredAt: bankAt,
        postedAt: bankAt,
        screenshotKey: 'fixture/example.png',
      },
    });
    await expect(
      payouts.confirmBankFailure(
        other.id,
        (
          await db.withdrawalPayoutPreparation.findUniqueOrThrow({
            where: { withdrawalId: other.id },
          })
        ).attemptId,
        'bank-case-001',
        admin,
      ),
    ).rejects.toThrow('outgoing bank record');
    await expect(
      payouts.matchBankReceipt(w.id, current.id, bankTx, admin),
    ).rejects.toThrow('More than one');
    // Independent account destination on the second historical withdrawal excludes it.
    await db.withdrawal.update({
      where: { id: other.id },
      data: { accountNumber: '09222222222' },
    });
    await payouts.matchBankReceipt(w.id, current.id, bankTx, admin);
    await payouts.matchBankReceipt(w.id, current.id, bankTx, admin);
    const settled = await db.withdrawal.findUniqueOrThrow({
      where: { id: w.id },
    });
    expect(settled.status).toBe('APPROVED');
    expect(settled.transferPaymentAccountId).toBe(a);
    expect(settled.transferScreenshotKey).toBe('fixture/example.png');
    expect(
      (await db.bankTransaction.findUniqueOrThrow({ where: { id: record.id } }))
        .linkedWithdrawalId,
    ).toBe(w.id);
    expect(
      await db.paymentAccountTransaction.count({
        where: { relatedWithdrawalId: w.id },
      }),
    ).toBe(1);
  });

  it('serializes a competing rejection and dispatch so only one can commit', async () => {
    const a = await account();
    const w = await queue(a),
      job = await claim(a);
    const [reject, grant] = await Promise.allSettled([
      withdrawals.reject(w.id, admin, { reason: 'Cancel fixture' }),
      payouts.dispatch(job.id, a),
    ]);
    expect(
      [reject, grant].filter((r) => r.status === 'fulfilled'),
    ).toHaveLength(1);
    const row = await db.withdrawal.findUniqueOrThrow({ where: { id: w.id } });
    expect(row.status).toBe(
      reject.status === 'fulfilled' ? 'REJECTED' : 'PENDING',
    );
    const hold = await db.transaction.findUniqueOrThrow({
      where: { id: w.holdTransactionId! },
    });
    expect(hold.status).toBe(
      reject.status === 'fulfilled' ? 'FAILED' : 'PENDING',
    );
  });
});
