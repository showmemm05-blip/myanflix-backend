import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { MinioService } from '../common/storage/minio.service';
import { PrismaService } from '../prisma/prisma.service';
import { WithdrawalsService } from '../withdrawals/withdrawals.service';
import { payoutPreparationState, RECEIPT_WINDOW } from './payout-preparation-state';

const KBZPAY = /^(?:kbz\s*pay|k\s*pay)$/iu;
const CHECK_LEASE = 3 * 60_000;

function myanmarPhone(value: string) {
  const stripped = value
    .normalize('NFKC')
    .replace(/[၀-၉]/g, (digit) => String(digit.charCodeAt(0) - 0x1040))
    .replace(/[ -]/g, '')
    .replace(/^\+?959/, '09');
  return /^09\d{7,10}$/.test(stripped) ? stripped : null;
}

@Injectable()
export class PayoutPreparationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: MinioService,
    private readonly withdrawals: WithdrawalsService,
  ) {}

  private get immediateRetryEnabled() {
    return process.env.PAYOUT_PREPARATION_IMMEDIATE_RETRY === 'true';
  }

  async status(withdrawalId: string) {
    const preparation =
      await this.prisma.withdrawalPayoutPreparation.findUnique({
        where: { withdrawalId },
        select: {
          paymentAccountId: true,
          state: true,
          reason: true,
          updatedAt: true,
          receiptTxCode: true,
          notes: true,
        },
      });
    return {
      preparation: preparation && {
        ...preparation,
        state: payoutPreparationState(preparation),
        canPrepareAgain:
          preparation.state === 'READY' &&
          !preparation.receiptTxCode &&
          (this.immediateRetryEnabled ||
            preparation.updatedAt.getTime() + RECEIPT_WINDOW <= Date.now()),
      },
    };
  }

  async queue(
    withdrawalId: string,
    paymentAccountId: string,
    notes: string,
    adminId: string,
    retryExpired = false,
  ) {
    const [withdrawal, account] = await Promise.all([
      this.prisma.withdrawal.findUnique({ where: { id: withdrawalId } }),
      this.prisma.paymentAccount.findUnique({
        where: { id: paymentAccountId },
      }),
    ]);
    if (!withdrawal) throw new NotFoundException('Withdrawal not found');
    if (withdrawal.userId === adminId)
      throw new ForbiddenException(
        'Staff cannot prepare their own withdrawal.',
      );
    if (withdrawal.status !== 'PENDING' || !withdrawal.holdTransactionId) {
      throw new BadRequestException(
        'Only pending withdrawals with funds on hold can be prepared.',
      );
    }
    if (
      !KBZPAY.test(withdrawal.accountType) ||
      !myanmarPhone(withdrawal.accountNumber)
    ) {
      throw new BadRequestException(
        'This withdrawal needs a KBZPay recipient phone number.',
      );
    }
    if (!account?.isActive || !KBZPAY.test(account.type)) {
      throw new BadRequestException('Choose an active company KBZPay account.');
    }
    const fields = {
      paymentAccountId,
      notes,
      attemptId: randomUUID(),
      state: 'QUEUED',
      reason: null,
    };
    const { count } = await this.prisma.withdrawalPayoutPreparation.createMany({
      data: { withdrawalId, ...fields },
      skipDuplicates: true,
    });
    if (!count) {
      const retry = await this.prisma.withdrawalPayoutPreparation.updateMany({
        where: {
          withdrawalId,
          withdrawal: { status: 'PENDING' },
          OR: [
            { state: 'BLOCKED' },
            ...(retryExpired
              ? [
                  {
                    state: 'READY',
                    receiptKey: null,
                    receiptTxCode: null,
                    ...(!this.immediateRetryEnabled && {
                      updatedAt: { lte: new Date(Date.now() - RECEIPT_WINDOW) },
                    }),
                  },
                ]
              : []),
          ],
        },
        data: fields,
      });
      if (!retry.count)
        throw new ConflictException(
          'This payout already has an active preparation.',
        );
    }
    return this.status(withdrawalId);
  }

  async claim(paymentAccountId: string) {
    const now = Date.now();
    if (
      await this.prisma.withdrawalPayoutPreparation.findFirst({
        where: {
          paymentAccountId,
          withdrawal: { status: 'PENDING' },
          OR: [
            {
              state: 'CHECKING',
              updatedAt: { gte: new Date(now - CHECK_LEASE) },
            },
            {
              state: 'READY',
              updatedAt: { gte: new Date(now - RECEIPT_WINDOW) },
            },
          ],
        },
        select: { withdrawalId: true },
      })
    )
      return { job: null };
    const available = {
      paymentAccountId,
      paymentAccount: { isActive: true },
      withdrawal: { status: 'PENDING' as const },
      OR: [
        { state: 'QUEUED' },
        { state: 'CHECKING', updatedAt: { lt: new Date(now - CHECK_LEASE) } },
      ],
    };
    const preparation = await this.prisma.withdrawalPayoutPreparation.findFirst(
      {
        where: available,
        orderBy: [{ updatedAt: 'asc' }, { withdrawalId: 'asc' }],
        include: {
          withdrawal: {
            select: { accountName: true, accountNumber: true, amount: true },
          },
        },
      },
    );
    if (!preparation) return { job: null };
    const attemptId = randomUUID();
    const claimed = await this.prisma.withdrawalPayoutPreparation.updateMany({
      where: { ...available, attemptId: preparation.attemptId },
      data: { state: 'CHECKING', attemptId },
    });
    if (!claimed.count) return { job: null };
    return {
      job: {
        id: attemptId,
        withdrawalId: preparation.withdrawalId,
        phoneNumber: myanmarPhone(preparation.withdrawal.accountNumber),
        recipientName: preparation.withdrawal.accountName,
        amount: preparation.withdrawal.amount.toFixed(2),
        notes: preparation.notes,
      },
    };
  }

  async report(attemptId: string, reason?: string) {
    const state = reason ? 'BLOCKED' : 'READY';
    const result = await this.prisma.withdrawalPayoutPreparation.updateMany({
      where: {
        attemptId,
        state: 'CHECKING',
        withdrawal: { status: 'PENDING' },
        paymentAccount: { isActive: true },
      },
      data: { state, reason: reason ?? null },
    });
    if (
      !result.count &&
      !(await this.prisma.withdrawalPayoutPreparation.findFirst({
        where: { attemptId, state, reason: reason ?? null },
        select: { attemptId: true },
      }))
    )
      throw new ConflictException('This payout check has expired.');
    return { recorded: true };
  }

  async waitingForReceipt(paymentAccountId: string) {
    const jobs = await this.prisma.withdrawalPayoutPreparation.findMany({
      where: {
        paymentAccountId,
        state: 'READY',
        withdrawal: { status: { in: ['PENDING', 'APPROVED'] } },
      },
      select: {
        attemptId: true,
        withdrawalId: true,
        updatedAt: true,
        withdrawal: {
          select: { accountName: true, accountNumber: true, amount: true },
        },
      },
      take: 2,
    });
    if (jobs.length !== 1) return { job: null };
    const [preparation] = jobs;
    return {
      job: {
        id: preparation.attemptId,
        withdrawalId: preparation.withdrawalId,
        readyAt: preparation.updatedAt.getTime(),
        phoneNumber: myanmarPhone(preparation.withdrawal.accountNumber),
        recipientName: preparation.withdrawal.accountName,
        amount: preparation.withdrawal.amount.toFixed(2),
      },
    };
  }

  async flagReceiptForReview(attemptId: string) {
    const preparation = await this.prisma.withdrawalPayoutPreparation.findUnique({
      where: { attemptId },
      select: { state: true, updatedAt: true, reason: true },
    });
    if (!preparation) throw new NotFoundException('Payout preparation not found.');
    if (preparation.state === 'READY' && !preparation.reason) {
      await this.prisma.withdrawalPayoutPreparation.updateMany({
        where: { attemptId, state: 'READY', reason: null },
        data: {
          reason: 'Bank Monitor could not verify the KBZPay transfer result.',
          updatedAt: preparation.updatedAt,
        },
      });
    }
    return { recorded: true };
  }

  async saveReceipt(
    attemptId: string,
    txCode: string,
    image?: Buffer,
    occurredAt?: string,
  ) {
    if (
      !image ||
      !image.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))
    ) {
      throw new BadRequestException('A PNG payout receipt is required.');
    }
    const preparation =
      await this.prisma.withdrawalPayoutPreparation.findUnique({
        where: { attemptId },
      });
    if (!preparation)
      throw new NotFoundException('Payout preparation not found.');
    txCode = txCode.toUpperCase();
    if (
      preparation.state === 'RECEIPT_SAVED' &&
      preparation.receiptTxCode === txCode
    ) {
      const notifyApproval = await this.prisma.$transaction((tx) =>
        this.withdrawals.approveVerifiedPayoutWithin(
          tx,
          preparation.withdrawalId,
          attemptId,
        ),
      );
      notifyApproval?.();
      await this.withdrawals.saveVerifiedTransferAccount(preparation.withdrawalId);
      return { recorded: true };
    }
    if (preparation.state !== 'READY')
      throw new ConflictException('This payout is not awaiting a receipt.');
    const key = `documents/bank-screenshots/withdrawal-preparations/${attemptId}/${randomUUID()}.png`;
    await this.storage.uploadBuffer(key, image);
    let notifyApproval: (() => void) | null;
    try {
      notifyApproval = await this.prisma.$transaction(async (tx) => {
        const result = await tx.withdrawalPayoutPreparation.updateMany({
          where: { attemptId, state: 'READY' },
          data: {
            state: 'RECEIPT_SAVED',
            receiptTxCode: txCode,
            receiptKey: key,
            receiptOccurredAt: occurredAt ? new Date(occurredAt) : null,
            reason: null,
          },
        });
        if (!result.count) {
          throw new ConflictException('A payout receipt was already recorded.');
        }
        return this.withdrawals.approveVerifiedPayoutWithin(
          tx,
          preparation.withdrawalId,
          attemptId,
        );
      });
    } catch (error) {
      await this.storage.deleteObject(key).catch(() => undefined);
      throw error;
    }
    notifyApproval?.();
    await this.withdrawals.saveVerifiedTransferAccount(preparation.withdrawalId);
    return { recorded: true };
  }

  async receipt(withdrawalId: string) {
    const preparation =
      await this.prisma.withdrawalPayoutPreparation.findUnique({
        where: { withdrawalId },
      });
    const object =
      preparation?.receiptKey &&
      (await this.storage.getObjectStream(preparation.receiptKey));
    if (!object)
      throw new NotFoundException('No payout receipt has been saved.');
    return new StreamableFile(object.stream, { type: 'image/png' });
  }
}
