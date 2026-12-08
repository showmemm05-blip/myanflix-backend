import type { MinioService } from '../common/storage/minio.service';
import type { Prisma } from '../generated/prisma/client';
import type { PrismaService } from '../prisma/prisma.service';
import type { WithdrawalsService } from '../withdrawals/withdrawals.service';
import { PayoutPreparationService } from './payout-preparation.service';

describe('PayoutPreparationService', () => {
  const preparation = {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    createMany: jest.fn(),
    updateMany: jest.fn(),
  };
  const prisma = {
    withdrawalPayoutPreparation: preparation,
    withdrawal: { findUnique: jest.fn() },
    paymentAccount: { findUnique: jest.fn() },
    $transaction: jest.fn(),
  };
  const storage = { uploadBuffer: jest.fn(), deleteObject: jest.fn() };
  const withdrawals = {
    approveVerifiedPayoutWithin: jest.fn().mockResolvedValue(null),
    saveVerifiedTransferAccount: jest.fn(),
  };
  const service = new PayoutPreparationService(
    prisma as unknown as PrismaService,
    storage as unknown as MinioService,
    withdrawals as unknown as WithdrawalsService,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    prisma.$transaction.mockImplementation((callback: (tx: Prisma.TransactionClient) => unknown) =>
      callback(prisma as unknown as Prisma.TransactionClient),
    );
  });
  afterEach(() => jest.restoreAllMocks());

  it('allows an explicit immediate local retry for a ready payout without a receipt', async () => {
    jest.replaceProperty(process, 'env', {
      ...process.env,
      PAYOUT_PREPARATION_IMMEDIATE_RETRY: 'false',
    });
    const ready = { state: 'READY', updatedAt: new Date(), receiptTxCode: null };
    preparation.findUnique.mockResolvedValue(ready);
    await expect(service.status('w')).resolves.toMatchObject({
      preparation: { canPrepareAgain: false },
    });

    process.env.PAYOUT_PREPARATION_IMMEDIATE_RETRY = 'true';
    await expect(service.status('w')).resolves.toMatchObject({
      preparation: { canPrepareAgain: true },
    });
    prisma.withdrawal.findUnique.mockResolvedValue({
      userId: 'customer', status: 'PENDING', holdTransactionId: 'hold',
      accountType: 'KBZPay', accountNumber: '09123456789',
    });
    prisma.paymentAccount.findUnique.mockResolvedValue({ isActive: true, type: 'KBZPay' });
    preparation.createMany.mockResolvedValue({ count: 0 });
    preparation.updateMany.mockResolvedValue({ count: 1 });
    await service.queue('w', 'a', 'Payment', 'admin', true);
    expect(preparation.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { withdrawalId: 'w', withdrawal: { status: 'PENDING' }, OR: [
        { state: 'BLOCKED' }, { state: 'READY', receiptKey: null, receiptTxCode: null },
      ] },
    }));
    preparation.findUnique.mockResolvedValue({ ...ready, receiptTxCode: 'KBZ123456' });
    await expect(service.status('w')).resolves.toMatchObject({
      preparation: { canPrepareAgain: false },
    });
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
    preparation.findUnique.mockResolvedValue({ state: 'QUEUED' });
    await expect(service.queue('w', 'a', 'Note', 'admin')).resolves.toEqual({
      preparation: { state: 'QUEUED', canPrepareAgain: false },
    });
    expect(preparation.createMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          withdrawalId: 'w',
          paymentAccountId: 'a',
          state: 'QUEUED',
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
    await expect(service.claim('a')).resolves.toEqual({ job: null });
    await service.report('current', 'Insufficient funds');
    expect(preparation.updateMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        data: { state: 'BLOCKED', reason: 'Insufficient funds' },
      }),
    );
  });

  it('keeps a saved payout receipt idempotent and rejects evidence for unprepared jobs', async () => {
    const png = Buffer.from('89504e470d0a1a0a', 'hex');
    preparation.findUnique
      .mockResolvedValueOnce({ state: 'CHECKING' })
      .mockResolvedValueOnce({
        state: 'RECEIPT_SAVED',
        withdrawalId: 'w',
        receiptTxCode: 'KBZ123456',
      });
    await expect(
      service.saveReceipt('attempt', 'KBZ123456', png),
    ).rejects.toThrow('not awaiting');
    await expect(
      service.saveReceipt('attempt', 'kbz123456', png),
    ).resolves.toEqual({ recorded: true });
    expect(storage.uploadBuffer).not.toHaveBeenCalled();
    expect(withdrawals.approveVerifiedPayoutWithin).toHaveBeenCalledWith(prisma, 'w', 'attempt');
    expect(withdrawals.saveVerifiedTransferAccount).toHaveBeenCalledWith('w');
  });

  it('shows an unverified result as needing review without changing its preparation time', async () => {
    const updatedAt = new Date();
    const attempt = { state: 'READY', updatedAt, reason: null, withdrawalId: 'w' };
    preparation.findUnique.mockResolvedValueOnce(attempt);
    await service.flagReceiptForReview('attempt');
    expect(preparation.updateMany).toHaveBeenCalledWith({
      where: { attemptId: 'attempt', state: 'READY', reason: null },
      data: { reason: expect.any(String), updatedAt },
    });
    preparation.findUnique.mockResolvedValue({ ...attempt, reason: 'Unverified result' });
    await expect(service.status('withdrawal')).resolves.toMatchObject({
      preparation: { state: 'NEEDS_REVIEW', updatedAt },
    });
    const png = Buffer.from('89504e470d0a1a0a', 'hex');
    preparation.updateMany.mockResolvedValue({ count: 1 });
    const notify = jest.fn();
    withdrawals.approveVerifiedPayoutWithin.mockResolvedValueOnce(notify);
    const occurredAt = '2026-12-07T08:59:31.000Z';
    await service.saveReceipt('attempt', 'KBZ123456', png, occurredAt);
    expect(preparation.updateMany).toHaveBeenLastCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        state: 'RECEIPT_SAVED',
        reason: null,
        receiptOccurredAt: new Date(occurredAt),
      }),
    }));
    expect(withdrawals.saveVerifiedTransferAccount).toHaveBeenCalledWith('w');
    expect(withdrawals.approveVerifiedPayoutWithin).toHaveBeenCalledWith(prisma, 'w', 'attempt');
    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify.mock.invocationCallOrder[0]).toBeGreaterThan(
      withdrawals.approveVerifiedPayoutWithin.mock.invocationCallOrder[0],
    );
  });

  it('removes an uncommitted screenshot when approval fails and saves no transfer details', async () => {
    const png = Buffer.from('89504e470d0a1a0a', 'hex');
    preparation.findUnique.mockResolvedValue({ state: 'READY', withdrawalId: 'w' });
    preparation.updateMany.mockResolvedValue({ count: 1 });
    storage.deleteObject.mockResolvedValue(undefined);
    withdrawals.approveVerifiedPayoutWithin.mockRejectedValueOnce(new Error('approval failed'));
    await expect(service.saveReceipt('attempt', 'KBZ123456', png, '2026-12-07T08:59:31.000Z'))
      .rejects.toThrow('approval failed');
    expect(storage.deleteObject).toHaveBeenCalledWith(
      expect.stringContaining('withdrawal-preparations/attempt/'),
    );
    expect(withdrawals.saveVerifiedTransferAccount).not.toHaveBeenCalled();
  });

  it('recovers a unique ready payout without claiming or updating it', async () => {
    const ready = {
      attemptId: 'a',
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
    });
    expect(preparation.updateMany).not.toHaveBeenCalled();
  });
});
