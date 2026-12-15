import type { AuditService } from '../audit/audit.service';
import { PAYOUT } from './payout-preparation-state';
import type { MinioService } from '../common/storage/minio.service';
import type { Prisma } from '../generated/prisma/client';
import type { PrismaService } from '../prisma/prisma.service';
import type { WithdrawalsService } from '../withdrawals/withdrawals.service';
import { PayoutPreparationService } from './payout-preparation.service';

describe('PayoutPreparationService', () => {
  const preparation = {
    findUnique: jest.fn(),
    findUniqueOrThrow: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    createMany: jest.fn(),
    updateMany: jest.fn(),
  };
  const prisma = {
    withdrawalPayoutPreparation: preparation,
    withdrawal: { findUnique: jest.fn() },
    paymentAccount: { findUnique: jest.fn() },
    bankTransaction: { findMany: jest.fn() },
    $transaction: jest.fn(),
    $queryRaw: jest.fn(),
  };
  const storage = { uploadBuffer: jest.fn(), deleteObject: jest.fn() };
  const withdrawals = {
    approveVerifiedPayoutWithin: jest.fn().mockResolvedValue(null),
    saveVerifiedTransferAccount: jest.fn(),
  };
  const audit = { record: jest.fn() };
  const service = new PayoutPreparationService(
    prisma as unknown as PrismaService,
    storage as unknown as MinioService,
    withdrawals as unknown as WithdrawalsService,
    audit as unknown as AuditService,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    prisma.bankTransaction.findMany.mockResolvedValue([]);
    preparation.findFirst.mockResolvedValue(null);
    preparation.findMany.mockResolvedValue([]);
    preparation.findUniqueOrThrow.mockResolvedValue({
      attemptId: 'attempt',
      state: PAYOUT.dispatched,
      withdrawalId: 'w',
      paymentAccountId: 'account',
      withdrawal: {
        accountNumber: '09123456789',
        status: 'APPROVED',
        createdAt: new Date(0),
        amount: 100,
      },
    });
    prisma.$transaction.mockImplementation(
      (callback: (tx: Prisma.TransactionClient) => unknown) =>
        callback(prisma as unknown as Prisma.TransactionClient),
    );
  });
  afterEach(() => jest.restoreAllMocks());

  it('never requeues a dispatched payout, even after the receipt window or with an old immediate-retry setting', async () => {
    jest.replaceProperty(process, 'env', {
      ...process.env,
      PAYOUT_PREPARATION_IMMEDIATE_RETRY: 'true',
    });
    preparation.findUnique.mockResolvedValue({
      state: PAYOUT.dispatched,
      updatedAt: new Date(0),
    });
    await expect(service.status('w')).resolves.toMatchObject({
      preparation: { state: 'NEEDS_REVIEW', canPrepareAgain: false },
    });
    prisma.withdrawal.findUnique.mockResolvedValue({
      userId: 'customer',
      status: 'PENDING',
      holdTransactionId: 'hold',
      accountType: 'KBZPay',
      accountNumber: '09123456789',
    });
    prisma.paymentAccount.findUnique.mockResolvedValue({
      isActive: true,
      type: 'KBZPay',
    });
    preparation.createMany.mockResolvedValue({ count: 0 });
    preparation.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.queue('w', 'a', 'Payment', 'admin')).rejects.toThrow(
      'active preparation',
    );
    expect(preparation.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          withdrawalId: 'w',
          withdrawal: { status: 'PENDING' },
          state: PAYOUT.blocked,
        },
      }),
    );
  });

  it('gives older monitors no claim and checks the lease, hold and account in a one-shot grant', async () => {
    await expect(service.claim('account')).resolves.toEqual({ job: null });
    expect(prisma.$transaction).not.toHaveBeenCalled();
    preparation.findUnique.mockResolvedValue({ withdrawalId: 'w' });
    let state: string = PAYOUT.checking;
    preparation.updateMany.mockImplementation(({ where, data }) => {
      if (where.state !== state) return { count: 0 };
      state = data.state;
      return { count: 1 };
    });
    const claims = await Promise.allSettled([
      service.dispatch('attempt', 'account'),
      service.dispatch('attempt', 'account'),
    ]);
    expect(claims.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(claims.filter((r) => r.status === 'rejected')).toHaveLength(1);
    expect(preparation.updateMany).toHaveBeenCalledWith({
      where: expect.objectContaining({
        attemptId: 'attempt',
        paymentAccountId: 'account',
        state: PAYOUT.checking,
        updatedAt: { gte: expect.any(Date) },
        withdrawal: { status: 'PENDING', holdTransactionId: { not: null } },
        paymentAccount: { isActive: true },
      }),
      data: { state: PAYOUT.dispatched, reason: null },
    });
  });

  it('does not convert an error after a dispatch grant into permission for another transfer', async () => {
    preparation.updateMany.mockResolvedValue({ count: 0 });
    preparation.findUnique.mockResolvedValue({
      state: PAYOUT.dispatched,
      updatedAt: new Date(),
    });
    await expect(
      service.report('attempt', 'USB disconnected'),
    ).resolves.toEqual({ recorded: true, state: 'READY' });
    expect(preparation.updateMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: { attemptId: 'attempt', state: PAYOUT.dispatched, reason: null },
        data: expect.not.objectContaining({ state: PAYOUT.blocked }),
      }),
    );
  });

  it('releases an uncertain attempt only for bank-confirmed failure and records the staff decision', async () => {
    const admin = { id: 'a' } as never;
    const attempt = {
      state: PAYOUT.dispatched,
      updatedAt: new Date(0),
      attemptId: 'attempt',
      paymentAccountId: 'k1',
      withdrawal: {
        status: 'PENDING',
        userId: 'other',
        accountNumber: '09123456789',
        createdAt: new Date(0),
        amount: 100,
      },
    };
    preparation.findUnique.mockResolvedValue(attempt);
    preparation.updateMany.mockResolvedValue({ count: 1 });
    await service.confirmBankFailure('w', 'attempt', 'Case ABC-200', admin);
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        actor: admin,
        tx: prisma,
        target: { type: 'withdrawal', id: 'w' },
        metadata: {
          attemptId: 'attempt',
          paymentAccountId: 'k1',
          bankFailureReference: 'Case ABC-200',
        },
      }),
    );
    await expect(
      service.confirmBankFailure('w', 'stale', 'Case ABC-200', admin),
    ).rejects.toThrow('no longer');
    await expect(
      service.confirmBankFailure('w', 'attempt', 'Case ABC-200', {
        id: 'other',
      } as never),
    ).rejects.toThrow('own');
    preparation.findUnique.mockResolvedValue({
      ...attempt,
      receiptTxCode: 'ABC123456',
    });
    await expect(
      service.confirmBankFailure('w', 'attempt', 'Case ABC-200', admin),
    ).rejects.toThrow('evidence');
    expect(audit.record).toHaveBeenCalledTimes(1);
  });

  it('queues only held withdrawals to active KBZPay accounts', async () => {
    prisma.withdrawal.findUnique.mockResolvedValue({
      userId: 'customer',
      status: 'PENDING',
      holdTransactionId: 'hold',
      accountType: 'KBZPay',
      accountNumber: '09123456789',
    });
    prisma.paymentAccount.findUnique.mockResolvedValue({
      isActive: false,
      type: 'KBZPay',
    });
    await expect(service.queue('w', 'a', 'Note', 'admin')).rejects.toThrow(
      'active company KBZPay',
    );
    expect(preparation.createMany).not.toHaveBeenCalled();

    prisma.paymentAccount.findUnique.mockResolvedValue({
      isActive: true,
      type: 'KBZPay',
    });
    preparation.createMany.mockResolvedValue({ count: 1 });
    preparation.findUnique.mockResolvedValue({ state: PAYOUT.queued });
    await expect(service.queue('w', 'a', 'Note', 'admin')).resolves.toEqual({
      preparation: { state: 'QUEUED', canPrepareAgain: false },
    });
    expect(preparation.createMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          withdrawalId: 'w',
          paymentAccountId: 'a',
          state: PAYOUT.queued,
        }),
      }),
    );
  });

  it('does not assign an already claimed job twice and records a failed check', async () => {
    preparation.findFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ attemptId: 'old' });
    preparation.updateMany
      .mockResolvedValueOnce({ count: 0 })
      .mockResolvedValueOnce({ count: 1 });
    await expect(service.claim('a', 2)).resolves.toEqual({ job: null });
    await service.report('current', 'Insufficient funds');
    expect(preparation.updateMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        data: { state: PAYOUT.blocked, reason: 'Insufficient funds' },
      }),
    );
  });

  it('keeps a saved payout receipt idempotent and rejects evidence for unprepared jobs', async () => {
    const png = Buffer.from('89504e470d0a1a0a', 'hex');
    const saved = {
      state: PAYOUT.saved,
      attemptId: 'attempt',
      withdrawalId: 'w',
      paymentAccountId: 'account',
      receiptTxCode: 'KBZ123456',
      receiptKey: 'existing.png',
      receiptOccurredAt: new Date(),
      withdrawal: { status: 'APPROVED' },
    };
    preparation.findUniqueOrThrow.mockResolvedValueOnce(saved);
    preparation.findUnique
      .mockResolvedValueOnce({ state: 'CHECKING' })
      .mockResolvedValueOnce(saved);
    await expect(
      service.saveReceipt('attempt', 'KBZ123456', png),
    ).rejects.toThrow('not awaiting');
    await expect(
      service.saveReceipt('attempt', 'kbz123456', png),
    ).resolves.toEqual({ recorded: true });
    expect(storage.uploadBuffer).not.toHaveBeenCalled();
    expect(withdrawals.approveVerifiedPayoutWithin).toHaveBeenCalledWith(
      prisma,
      'w',
      'attempt',
    );
    expect(withdrawals.saveVerifiedTransferAccount).toHaveBeenCalledWith('w');
  });

  it('shows an unverified result as needing review without changing its preparation time', async () => {
    const updatedAt = new Date();
    const attempt = {
      state: PAYOUT.dispatched,
      updatedAt,
      reason: null,
      withdrawalId: 'w',
      paymentAccountId: 'account',
    };
    preparation.findUnique.mockResolvedValueOnce(attempt);
    await service.flagReceiptForReview('attempt');
    expect(preparation.updateMany).toHaveBeenCalledWith({
      where: { attemptId: 'attempt', state: PAYOUT.dispatched, reason: null },
      data: { reason: expect.any(String), updatedAt },
    });
    preparation.findUnique.mockResolvedValue({
      ...attempt,
      reason: 'Unverified result',
    });
    await expect(service.status('withdrawal')).resolves.toMatchObject({
      preparation: { state: 'NEEDS_REVIEW', updatedAt },
    });
    const png = Buffer.from('89504e470d0a1a0a', 'hex');
    preparation.updateMany.mockResolvedValue({ count: 1 });
    const notify = jest.fn();
    withdrawals.approveVerifiedPayoutWithin.mockResolvedValueOnce(notify);
    const occurredAt = '2026-12-07T08:59:31.000Z';
    await service.saveReceipt('attempt', 'KBZ123456', png, occurredAt);
    expect(preparation.updateMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          state: 'RECEIPT_SAVED',
          reason: null,
          receiptOccurredAt: new Date(occurredAt),
        }),
      }),
    );
    expect(withdrawals.saveVerifiedTransferAccount).toHaveBeenCalledWith('w');
    expect(withdrawals.approveVerifiedPayoutWithin).toHaveBeenCalledWith(
      prisma,
      'w',
      'attempt',
    );
    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify.mock.invocationCallOrder[0]).toBeGreaterThan(
      withdrawals.approveVerifiedPayoutWithin.mock.invocationCallOrder[0],
    );
  });

  it('removes an uncommitted screenshot when approval fails and saves no transfer details', async () => {
    const png = Buffer.from('89504e470d0a1a0a', 'hex');
    preparation.findUnique.mockResolvedValue({
      state: PAYOUT.dispatched,
      withdrawalId: 'w',
      paymentAccountId: 'account',
    });
    preparation.updateMany.mockResolvedValue({ count: 1 });
    storage.deleteObject.mockResolvedValue(undefined);
    withdrawals.approveVerifiedPayoutWithin.mockRejectedValueOnce(
      new Error('approval failed'),
    );
    await expect(
      service.saveReceipt(
        'attempt',
        'KBZ123456',
        png,
        '2026-12-07T08:59:31.000Z',
      ),
    ).rejects.toThrow('approval failed');
    expect(storage.deleteObject).toHaveBeenCalledWith(
      expect.stringContaining('withdrawal-preparations/attempt/'),
    );
    expect(withdrawals.saveVerifiedTransferAccount).not.toHaveBeenCalled();
  });

  it('preserves an incomplete legacy receipt and requires the bank time and original transaction to finish it', async () => {
    const png = Buffer.from('89504e470d0a1a0a', 'hex');
    preparation.findUnique.mockResolvedValue({
      state: PAYOUT.dispatched,
      withdrawalId: 'w',
      paymentAccountId: 'account',
      receiptKey: 'original',
      receiptTxCode: 'ABC123456',
    });
    preparation.updateMany.mockResolvedValue({ count: 1 });
    await expect(
      service.saveReceipt('attempt', 'ABC123456', png),
    ).rejects.toThrow('timestamp');
    await expect(
      service.saveReceipt(
        'attempt',
        'OTHER123456',
        png,
        '2026-12-07T08:59:31Z',
      ),
    ).rejects.toThrow('original');
    await service.saveReceipt(
      'attempt',
      'ABC123456',
      png,
      '2026-12-07T08:59:31Z',
    );
    expect(storage.uploadBuffer).not.toHaveBeenCalled();
    expect(preparation.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          receiptKey: 'original',
          receiptOccurredAt: new Date('2026-12-07T08:59:31Z'),
        }),
      }),
    );
  });

  it('exposes terminal status only for the requested attempt and account in receipt recovery', async () => {
    preparation.findMany
      .mockResolvedValueOnce([{ state: PAYOUT.blocked }])
      .mockResolvedValueOnce([]);
    await expect(
      service.waitingForReceipt('account', 'attempt'),
    ).resolves.toEqual({ job: null, state: 'BLOCKED' });
    expect(preparation.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          paymentAccountId: 'account',
          attemptId: 'attempt',
        }),
      }),
    );
    await expect(
      service.waitingForReceipt('account', 'stale'),
    ).resolves.toEqual({ job: null, state: 'CLOSED' });
  });

  it('recovers a unique ready payout without claiming or updating it', async () => {
    const ready = {
      attemptId: 'a',
      state: PAYOUT.dispatched,
      withdrawalId: 'w',
      updatedAt: new Date('2026-12-03T08:57:00Z'),
      withdrawal: {
        accountName: 'Test Recipient',
        accountNumber: '+959123456789',
        amount: 1000,
      },
    };
    preparation.findMany
      .mockResolvedValueOnce([ready])
      .mockResolvedValueOnce([ready, ready]);
    await expect(service.waitingForReceipt('account')).resolves.toEqual({
      job: {
        id: 'a',
        withdrawalId: 'w',
        readyAt: ready.updatedAt.getTime(),
        recipientName: 'Test Recipient',
        phoneNumber: '09123456789',
        amount: '1000.00',
      },
    });
    await expect(service.waitingForReceipt('account')).resolves.toEqual({
      job: null,
      needsSelection: true,
    });
    expect(preparation.updateMany).not.toHaveBeenCalled();
  });

  it('keeps unselected approved payouts out of phone recovery and preserves saved receipts', async () => {
    await expect(service.waitingForReceipt('account')).resolves.toEqual({
      job: null,
    });
    expect(preparation.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          paymentAccountId: 'account',
          state: PAYOUT.dispatched,
          withdrawal: { status: { in: ['PENDING', 'APPROVED'] } },
          OR: [
            { withdrawal: { status: 'PENDING' } },
            { recoveryTxCode: { not: null } },
          ],
        },
      }),
    );
    const row = {
      state: PAYOUT.dispatched,
      attemptId: 'a',
      withdrawalId: 'w',
      updatedAt: new Date(0),
      withdrawal: {
        status: 'APPROVED',
        createdAt: new Date(0),
        accountName: 'Fixture',
        accountNumber: '09123456789',
        amount: 1000,
      },
    };
    preparation.findMany
      .mockResolvedValueOnce([row])
      .mockResolvedValueOnce([{ ...row, state: PAYOUT.saved }])
      .mockResolvedValueOnce([{ ...row, recoveryTxCode: 'FULL123456' }]);
    await expect(service.waitingForReceipt('account', 'a')).resolves.toEqual({
      job: null,
      state: 'SETTLED',
    });
    await expect(service.waitingForReceipt('account', 'a')).resolves.toEqual({
      job: null,
      state: 'RECEIPT_SAVED',
    });
    await expect(service.waitingForReceipt('account')).resolves.toMatchObject({
      job: { id: 'a', expectedTxCode: 'FULL123456' },
    });
    expect(preparation.updateMany).not.toHaveBeenCalled();
  });
});
