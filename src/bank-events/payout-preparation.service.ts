import { createHash, randomUUID } from 'node:crypto';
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
import {
  lockPayoutWithdrawal,
  PAYOUT,
  payoutPreparationState,
} from './payout-preparation-state';
import { claimWithdrawal } from './withdrawal-matcher';
import { storeTransaction } from '../bank-transactions/bank-transaction-store';
import type { BankTransaction, Withdrawal } from '../generated/prisma/client';
import { AuditService } from '../audit/audit.service';
import { Prisma } from '../generated/prisma/client';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.type';

const KBZPAY = /^(?:kbz\s*pay|k\s*pay)$/iu;
const CHECK_LEASE = 3 * 60_000;

type PayoutReceipt = {
  txCode: string;
  occurredAt: Date;
  screenshotKey: string;
  observed?: { amount: Prisma.Decimal; deviceSerial: string };
};

type ReceiptCommit = {
  notify: (() => void) | null;
  match?: Parameters<WithdrawalsService['notifyPayoutMatch']>[0];
};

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
    private readonly audit: AuditService,
  ) {}

  async status(withdrawalId: string) {
    const preparation =
      await this.prisma.withdrawalPayoutPreparation.findUnique({
        where: { withdrawalId },
        select: {
          attemptId: true,
          paymentAccountId: true,
          state: true,
          reason: true,
          updatedAt: true,
          receiptTxCode: true,
          recoveryTxCode: true,
          notes: true,
        },
      });
    return {
      preparation: preparation && {
        ...preparation,
        state: payoutPreparationState(preparation),
        canPrepareAgain: false,
      },
    };
  }

  async queue(
    withdrawalId: string,
    paymentAccountId: string,
    notes: string,
    adminId: string,
  ) {
    await this.prisma.$transaction(async (tx) => {
      await lockPayoutWithdrawal(tx, withdrawalId);
      const withdrawal = await tx.withdrawal.findUnique({
        where: { id: withdrawalId },
      });
      const account = await tx.paymentAccount.findUnique({
        where: { id: paymentAccountId },
      });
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
        throw new BadRequestException(
          'Choose an active company KBZPay account.',
        );
      }
      const fields = {
        paymentAccountId,
        notes,
        attemptId: randomUUID(),
        state: PAYOUT.queued,
        recoveryTxCode: null,
        reason: null,
      };
      const { count } = await tx.withdrawalPayoutPreparation.createMany({
        data: { withdrawalId, ...fields },
        skipDuplicates: true,
      });
      if (!count) {
        const retry = await tx.withdrawalPayoutPreparation.updateMany({
          where: {
            withdrawalId,
            withdrawal: { status: 'PENDING' },
            state: PAYOUT.blocked,
          },
          data: fields,
        });
        if (!retry.count)
          throw new ConflictException(
            'This payout already has an active preparation.',
          );
      }
    });
    return this.status(withdrawalId);
  }

  async claim(paymentAccountId: string, protocolVersion?: number) {
    if (protocolVersion !== 2) return { job: null };
    return this.prisma.$transaction(async (tx) => {
      // Serialize all claimers for this sending account, including when
      // there is no existing preparation row to lock.
      await tx.$queryRaw`SELECT "id" FROM "payment_accounts" WHERE "id" = ${paymentAccountId} FOR NO KEY UPDATE`;
      const cutoff = new Date(Date.now() - CHECK_LEASE);
      const busy = await tx.withdrawalPayoutPreparation.findFirst({
        where: {
          paymentAccountId,
          withdrawal: { status: 'PENDING' },
          OR: [
            { state: PAYOUT.checking, updatedAt: { gte: cutoff } },
            { state: PAYOUT.dispatched },
          ],
        },
        select: { withdrawalId: true },
      });
      if (busy) return { job: null };
      const available = {
        paymentAccountId,
        paymentAccount: { isActive: true },
        withdrawal: { status: 'PENDING' as const },
        OR: [
          { state: PAYOUT.queued },
          { state: PAYOUT.checking, updatedAt: { lt: cutoff } },
        ],
      };
      const preparation = await tx.withdrawalPayoutPreparation.findFirst({
        where: available,
        orderBy: [{ updatedAt: 'asc' }, { withdrawalId: 'asc' }],
        include: {
          withdrawal: {
            select: { accountName: true, accountNumber: true, amount: true },
          },
        },
      });
      if (!preparation) return { job: null };
      const attemptId = randomUUID();
      const claimed = await tx.withdrawalPayoutPreparation.updateMany({
        where: { ...available, attemptId: preparation.attemptId },
        data: { state: PAYOUT.checking, attemptId },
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
    });
  }

  /** The successful response is permission for precisely one phone action.
   * A lost response is an uncertain payout, never another authorization. */
  async dispatch(attemptId: string, paymentAccountId: string) {
    return this.prisma.$transaction(async (tx) => {
      // Same lock as claim: expiry cannot hand the phone to a second
      // withdrawal while an older claim is crossing the dispatch boundary.
      await tx.$queryRaw`SELECT "id" FROM "payment_accounts" WHERE "id" = ${paymentAccountId} FOR NO KEY UPDATE`;

      const preparation = await tx.withdrawalPayoutPreparation.findUnique({
        where: { attemptId },
        select: { withdrawalId: true },
      });
      if (!preparation)
        throw new ConflictException('This payout attempt has expired.');
      await lockPayoutWithdrawal(tx, preparation.withdrawalId);
      const { count } = await tx.withdrawalPayoutPreparation.updateMany({
        where: {
          attemptId,
          paymentAccountId,
          state: PAYOUT.checking,
          updatedAt: { gte: new Date(Date.now() - CHECK_LEASE) },
          withdrawal: { status: 'PENDING', holdTransactionId: { not: null } },
          paymentAccount: { isActive: true },
        },
        data: { state: PAYOUT.dispatched, reason: null },
      });
      if (!count)
        throw new ConflictException(
          'Payment dispatch was not authorized. Check the existing attempt.',
        );
      return { authorized: true };
    });
  }

  async report(attemptId: string, reason?: string) {
    if (reason) {
      // Only errors before dispatch are retryable. A timeout or USB error
      // reported after the grant cannot establish that the bank did not pay.
      const { count } =
        await this.prisma.withdrawalPayoutPreparation.updateMany({
          where: { attemptId, state: PAYOUT.checking },
          data: { state: PAYOUT.blocked, reason },
        });
      if (count) return { recorded: true, state: 'BLOCKED' };
    }
    const attempt = await this.prisma.withdrawalPayoutPreparation.findUnique({
      where: { attemptId },
      select: { state: true, updatedAt: true },
    });
    if (attempt?.state === PAYOUT.dispatched) {
      if (reason) {
        await this.prisma.withdrawalPayoutPreparation.updateMany({
          where: { attemptId, state: PAYOUT.dispatched, reason: null },
          data: { reason, updatedAt: attempt.updatedAt },
        });
      }
      return { recorded: true, state: 'READY' };
    }
    if (attempt?.state === PAYOUT.saved)
      return { recorded: true, state: 'RECEIPT_SAVED' };
    if (attempt?.state === PAYOUT.blocked && reason)
      return { recorded: true, state: 'BLOCKED' };
    throw new ConflictException(
      'This payout check has expired or has no dispatch authorization.',
    );
  }

  async waitingForReceipt(paymentAccountId: string, attemptId?: string) {
    const jobs = await this.prisma.withdrawalPayoutPreparation.findMany({
      where: {
        paymentAccountId,
        withdrawal: { status: { in: ['PENDING', 'APPROVED'] } },
        ...(attemptId
          ? { attemptId }
          : {
              state: PAYOUT.dispatched,
              OR: [
                { withdrawal: { status: 'PENDING' as const } },
                { recoveryTxCode: { not: null } },
              ],
            }),
      },
      select: {
        attemptId: true,
        withdrawalId: true,
        state: true,
        updatedAt: true,
        reason: true,
        receiptTxCode: true,
        recoveryTxCode: true,
        withdrawal: {
          select: {
            accountName: true,
            accountNumber: true,
            amount: true,
            createdAt: true,
            status: true,
          },
        },
      },
      orderBy: [
        { recoveryTxCode: { sort: 'desc', nulls: 'last' } },
        { withdrawalId: 'asc' },
      ],
      take: 2,
    });
    const [preparation] = jobs;
    if (!attemptId && jobs.length > 1 && !preparation.recoveryTxCode)
      return { job: null, needsSelection: true };
    if (!preparation || preparation.state !== PAYOUT.dispatched) {
      if (!attemptId) return { job: null };
      return {
        job: null,
        state: preparation ? payoutPreparationState(preparation) : 'CLOSED',
      };
    }
    // A legacy payment may already have been settled manually. Keep its
    // original attempt available for a late receipt upload without tying
    // up the phone indefinitely searching for that receipt.
    if (
      preparation.withdrawal.status === 'APPROVED' &&
      !preparation.recoveryTxCode
    ) {
      return { job: null, state: 'SETTLED' };
    }
    const expectedTxCode =
      preparation.recoveryTxCode ?? preparation.receiptTxCode;
    return {
      job: {
        ...(expectedTxCode && {
          expectedTxCode,
          startedAt: preparation.withdrawal.createdAt.getTime(),
        }),
        id: preparation.attemptId,
        withdrawalId: preparation.withdrawalId,
        readyAt: preparation.updatedAt.getTime(),
        phoneNumber: myanmarPhone(preparation.withdrawal.accountNumber),
        recipientName: preparation.withdrawal.accountName,
        amount: preparation.withdrawal.amount.toFixed(2),
      },
    };
  }

  // A receipt observed on one phone cannot distinguish two overlapping
  // transfers to the same destination for the same amount. Never assign it by list order.
  private async checkReceiptOwner(
    tx: Prisma.TransactionClient,
    attempt: {
      withdrawalId: string;
      paymentAccountId: string;
      withdrawal: {
        accountNumber: string;
        amount: Prisma.Decimal;
        createdAt: Date;
      };
    },
    occurredAt: Date,
    txCode: string,
  ) {
    const bankTime = occurredAt.getTime();
    if (
      !Number.isFinite(bankTime) ||
      bankTime <
        Math.floor(attempt.withdrawal.createdAt.getTime() / 1000) * 1000 ||
      bankTime > Date.now() + 60_000
    ) {
      throw new ConflictException(
        'The bank timestamp is outside this withdrawal.',
      );
    }
    const others = await tx.withdrawalPayoutPreparation.findMany({
      where: {
        withdrawalId: { not: attempt.withdrawalId },
        paymentAccountId: attempt.paymentAccountId,
        state: PAYOUT.dispatched,
        OR: [{ receiptTxCode: null }, { receiptTxCode: txCode }],
        withdrawal: {
          status: { in: ['PENDING', 'APPROVED'] },
          amount: attempt.withdrawal.amount,
          createdAt: { lt: new Date(bankTime + 1000) },
        },
      },
      select: { withdrawal: { select: { accountNumber: true } } },
    });
    const destination = myanmarPhone(attempt.withdrawal.accountNumber);
    if (
      !destination ||
      others.some(
        (other) => myanmarPhone(other.withdrawal.accountNumber) === destination,
      )
    ) {
      throw new ConflictException(
        'More than one payout could own this receipt. Bank reconciliation is required.',
      );
    }
  }

  private async findCompatibleBankRecord(
    tx: Prisma.TransactionClient,
    attempt: {
      paymentAccountId: string;
      withdrawalId: string;
      withdrawal: {
        accountName: string;
        accountNumber: string;
        amount: Prisma.Decimal;
      };
    },
    txCode: string,
  ) {
    const evidence = await tx.bankTransaction.findMany({
      where: {
        paymentAccountId: attempt.paymentAccountId,
        txCode: { equals: txCode, mode: 'insensitive' },
      },
      take: 2,
    });
    const [bank] = evidence;
    const destination = myanmarPhone(attempt.withdrawal.accountNumber);
    const bankNumber =
      bank?.counterpartyAccount && myanmarPhone(bank.counterpartyAccount);
    const normalizeName = (name: string) =>
      name.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu, ' ');
    if (
      bank &&
      (evidence.length !== 1 ||
        bank.direction !== 'SENT' ||
        bank.currency !== 'MMK' ||
        !bank.amount.equals(attempt.withdrawal.amount) ||
        bank.linkedDepositId ||
        (bank.linkedWithdrawalId &&
          bank.linkedWithdrawalId !== attempt.withdrawalId) ||
        (bank.state === 'MATCHED' &&
          bank.linkedWithdrawalId !== attempt.withdrawalId) ||
        (bankNumber && bankNumber !== destination) ||
        (bank.counterparty &&
          normalizeName(bank.counterparty) !==
            normalizeName(attempt.withdrawal.accountName)))
    ) {
      throw new ConflictException(
        'The bank transaction conflicts with this payout.',
      );
    }
    return {
      bank,
      verifiedDestination: Boolean(destination && bankNumber === destination),
    };
  }

  async matchBankReceipt(
    withdrawalId: string,
    attemptId: string,
    code: string,
    admin: AuthenticatedUser,
  ) {
    const txCode = code.toUpperCase();
    const notify = await this.prisma.$transaction(async (tx) => {
      const target = await tx.withdrawalPayoutPreparation.findUnique({
        where: { attemptId },
        select: { paymentAccountId: true },
      });
      if (!target)
        throw new ConflictException(
          'This payout attempt is no longer current.',
        );
      await tx.$queryRaw`SELECT "id" FROM "payment_accounts" WHERE "id" = ${target.paymentAccountId} FOR NO KEY UPDATE`;
      await lockPayoutWithdrawal(tx, withdrawalId);
      const attempt = await tx.withdrawalPayoutPreparation.findUnique({
        where: { withdrawalId },
        include: { withdrawal: true },
      });
      if (!attempt || attempt.attemptId !== attemptId)
        throw new ConflictException(
          'This payout attempt is no longer current.',
        );
      if (attempt.withdrawal.userId === admin.id)
        throw new ForbiddenException(
          'Staff cannot reconcile their own withdrawal.',
        );
      if (attempt.state === PAYOUT.saved && attempt.receiptTxCode === txCode)
        return null;
      if (
        attempt.state !== PAYOUT.dispatched ||
        attempt.withdrawal.status !== 'PENDING' ||
        (attempt.receiptTxCode && attempt.receiptTxCode !== txCode)
      ) {
        throw new ConflictException(
          'This attempt cannot accept the requested bank receipt.',
        );
      }
      const owner = await tx.withdrawalPayoutPreparation.findFirst({
        where: { receiptTxCode: txCode, withdrawalId: { not: withdrawalId } },
        select: { withdrawalId: true },
      });
      if (owner)
        throw new ConflictException(
          'This bank transaction is already assigned to another payout.',
        );
      const { bank, verifiedDestination } = await this.findCompatibleBankRecord(
        tx,
        attempt,
        txCode,
      );
      if (bank)
        await this.checkReceiptOwner(tx, attempt, bank.occurredAt, txCode);
      const verified = Boolean(verifiedDestination && bank?.screenshotKey);
      await this.audit.record({
        action: 'withdrawal.payout_receipt_recovery',
        actor: admin,
        tx,
        target: { type: 'withdrawal', id: withdrawalId },
        metadata: {
          attemptId,
          txCode,
          source: verified
            ? 'stored_outgoing_receipt'
            : 'phone_receipt_requested',
        },
      });
      if (!bank || !verified || !bank.screenshotKey) {
        // Select only one recovery target for the phone without moving any original
        // dispatch timestamp used to verify a receipt or unlock the review UI.
        await tx.$executeRaw`UPDATE "withdrawal_payout_preparations" SET "recoveryTxCode" = NULL
          WHERE "paymentAccountId" = ${target.paymentAccountId} AND "recoveryTxCode" IS NOT NULL AND "withdrawalId" <> ${withdrawalId}`;
        await tx.withdrawalPayoutPreparation.update({
          where: { attemptId },
          data: { recoveryTxCode: txCode, updatedAt: attempt.updatedAt },
        });
        return null;
      }
      await tx.withdrawalPayoutPreparation.update({
        where: { attemptId },
        data: {
          state: PAYOUT.saved,
          reason: null,
          receiptKey: bank.screenshotKey,
          receiptTxCode: txCode,
          receiptOccurredAt: bank.occurredAt,
          recoveryTxCode: null,
        },
      });
      const notify = await this.withdrawals.approveVerifiedPayoutWithin(
        tx,
        withdrawalId,
        attemptId,
      );
      if (!notify)
        throw new ConflictException(
          'The held withdrawal could not be approved.',
        );
      await claimWithdrawal(
        tx,
        this.audit,
        attempt.withdrawal,
        bank,
        new Date(),
        null,
        { trigger: 'payout_receipt_reconciliation', actor: admin },
      );
      return notify;
    });
    notify?.();
    // Also repair the account form if an earlier response was lost after commit.
    await this.withdrawals.saveVerifiedTransferAccount(withdrawalId);
    return this.status(withdrawalId);
  }

  async confirmBankFailure(
    withdrawalId: string,
    attemptId: string,
    bankFailureReference: string,
    admin: AuthenticatedUser,
  ) {
    await this.prisma.$transaction(async (tx) => {
      await lockPayoutWithdrawal(tx, withdrawalId);
      const attempt = await tx.withdrawalPayoutPreparation.findUnique({
        where: { withdrawalId },
        include: {
          withdrawal: {
            select: {
              amount: true,
              accountNumber: true,
              createdAt: true,
              userId: true,
              status: true,
              bankCheckedAt: true,
              transferTransactionCode: true,
              transferEventKey: true,
              bankTransaction: { select: { id: true } },
            },
          },
        },
      });
      if (
        !attempt ||
        attempt.attemptId !== attemptId ||
        attempt.withdrawal.status !== 'PENDING' ||
        attempt.state !== PAYOUT.dispatched ||
        payoutPreparationState(attempt) !== 'NEEDS_REVIEW'
      ) {
        throw new ConflictException(
          'This attempt is no longer awaiting bank review.',
        );
      }
      if (attempt.withdrawal.userId === admin.id)
        throw new ForbiddenException(
          'Staff cannot reconcile their own withdrawal.',
        );
      if (
        attempt.receiptKey ||
        attempt.receiptTxCode ||
        attempt.withdrawal.bankCheckedAt ||
        attempt.withdrawal.transferTransactionCode ||
        attempt.withdrawal.transferEventKey ||
        attempt.withdrawal.bankTransaction
      ) {
        throw new ConflictException(
          'This withdrawal already has bank payment evidence.',
        );
      }
      // The incoming notification may already be on file even if nobody has
      // linked it to this withdrawal yet. A failure assertion cannot override it.
      const outgoing = await tx.bankTransaction.findMany({
        where: {
          paymentAccountId: attempt.paymentAccountId,
          direction: 'SENT',
          currency: 'MMK',
          amount: attempt.withdrawal.amount,
          occurredAt: {
            gte: new Date(
              Math.floor(attempt.withdrawal.createdAt.getTime() / 1000) * 1000,
            ),
          },
          linkedDepositId: null,
          linkedWithdrawalId: null,
        },
        select: { counterpartyAccount: true, txCode: true },
      });
      const destination = myanmarPhone(attempt.withdrawal.accountNumber);
      if (
        outgoing.some(
          (bank) =>
            (destination &&
              bank.counterpartyAccount &&
              myanmarPhone(bank.counterpartyAccount) === destination) ||
            (attempt.recoveryTxCode &&
              bank.txCode.toUpperCase() === attempt.recoveryTxCode),
        )
      ) {
        throw new ConflictException(
          'An outgoing bank record may match this withdrawal. Reconcile its receipt first.',
        );
      }
      const { count } = await tx.withdrawalPayoutPreparation.updateMany({
        where: {
          withdrawalId,
          attemptId,
          state: PAYOUT.dispatched,
          receiptKey: null,
          receiptTxCode: null,
        },
        data: {
          state: PAYOUT.blocked,
          recoveryTxCode: null,
          reason: 'Bank confirmed this transfer failed.',
        },
      });
      if (!count)
        throw new ConflictException('This payout has already been reconciled.');
      await this.audit.record({
        action: 'withdrawal.payout_failure_confirmed',
        actor: admin,
        tx,
        target: { type: 'withdrawal', id: withdrawalId },
        metadata: {
          attemptId,
          paymentAccountId: attempt.paymentAccountId,
          bankFailureReference,
        },
      });
    });
    return this.status(withdrawalId);
  }

  async flagReceiptForReview(attemptId: string) {
    const preparation =
      await this.prisma.withdrawalPayoutPreparation.findUnique({
        where: { attemptId },
        select: { state: true, updatedAt: true, reason: true },
      });
    if (!preparation)
      throw new NotFoundException('Payout preparation not found.');
    if (preparation.state === PAYOUT.dispatched && !preparation.reason) {
      await this.prisma.withdrawalPayoutPreparation.updateMany({
        where: { attemptId, state: PAYOUT.dispatched, reason: null },
        data: {
          reason: 'Bank Monitor could not verify the KBZPay transfer result.',
          updatedAt: preparation.updatedAt,
        },
      });
    }
    return { recorded: true };
  }

  private async linkPayoutReceipt(
    tx: Prisma.TransactionClient,
    attempt: { withdrawal: Withdrawal; paymentAccountId: string },
    receipt: PayoutReceipt,
    existing: BankTransaction | undefined,
  ) {
    const { withdrawal, paymentAccountId } = attempt;
    const { txCode, occurredAt, screenshotKey, observed } = receipt;
    if (
      (withdrawal.transferPaymentAccountId &&
        withdrawal.transferPaymentAccountId !== paymentAccountId) ||
      (withdrawal.transferTransactionCode &&
        withdrawal.transferTransactionCode.toUpperCase() !==
          txCode.slice(-6)) ||
      (withdrawal.bankCheckedAt &&
        existing?.linkedWithdrawalId !== withdrawal.id) ||
      (existing &&
        Math.abs(existing.occurredAt.getTime() - occurredAt.getTime()) > 60_000)
    ) {
      throw new ConflictException(
        'The bank receipt conflicts with the transfer details.',
      );
    }

    if (withdrawal.bankCheckedAt) return;
    let bank = existing;
    if (!bank) {
      // Older uploads did not report the bank amount. Never substitute the
      // requested amount for missing evidence.
      if (!observed) return;
      const stored = await storeTransaction(tx, this.audit, {
        idempotencyKey: createHash('sha256')
          .update(
            JSON.stringify(['myanflix-kbzpay-sent', paymentAccountId, txCode]),
          )
          .digest('hex'),
        paymentAccountId,
        direction: 'sent',
        currency: 'MMK',
        ...observed,
        txCode,
        txCodeLast6: txCode.slice(-6),
        occurredAt,
        postedAt: null,
        counterparty: null,
        detailStatus: 'payout_receipt',
      });
      // A previously stored compatible event would already have been found
      // by full code. Never claim an unrelated row by its hash alone.
      if (!stored.created)
        throw new ConflictException(
          'The bank event changed. Retry receipt upload.',
        );
      bank = stored.row;
    }
    if (!bank.screenshotKey) {
      const attached = await tx.bankTransaction.updateMany({
        where: { id: bank.id, screenshotKey: null },
        data: { screenshotKey },
      });
      if (!attached.count)
        throw new ConflictException(
          'Bank evidence changed. Retry receipt upload.',
        );
      bank = { ...bank, screenshotKey };
      await this.audit.record({
        action: 'bank_transaction.screenshot_attach',
        actor: null,
        target: { type: 'bank_transaction', id: bank.id },
        metadata: { source: 'payout_receipt', withdrawalId: withdrawal.id },
        tx,
      });
    }
    const match = await claimWithdrawal(
      tx,
      this.audit,
      withdrawal,
      bank,
      new Date(),
      withdrawal.transferTransactionCode,
      { trigger: 'payout_receipt_reconciliation', actor: null },
    );
    return {
      bankId: bank.id,
      created: !existing,
      withdrawalIds: match.touchedWithdrawalIds,
    };
  }

  async saveReceipt(
    attemptId: string,
    txCode: string,
    image?: Buffer,
    occurredAt?: string,
    receiptAmount?: string,
    deviceSerial?: string,
  ) {
    if ((receiptAmount === undefined) !== (deviceSerial === undefined))
      throw new BadRequestException(
        'The receipt amount and phone are required together.',
      );
    const observed =
      receiptAmount !== undefined && deviceSerial
        ? { amount: new Prisma.Decimal(receiptAmount), deviceSerial }
        : undefined;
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
    const replay =
      preparation.state === PAYOUT.saved &&
      preparation.receiptTxCode === txCode;
    if (!replay && preparation.state !== PAYOUT.dispatched)
      throw new ConflictException('This payout is not awaiting a receipt.');
    if (replay && !observed && !occurredAt)
      occurredAt = preparation.receiptOccurredAt?.toISOString();
    if (!occurredAt || !Number.isFinite(Date.parse(occurredAt)))
      throw new BadRequestException('The bank receipt timestamp is required.');
    if (preparation.receiptTxCode && preparation.receiptTxCode !== txCode) {
      throw new ConflictException(
        'This receipt does not match the original bank transaction.',
      );
    }
    const existingKey = preparation.receiptKey;
    const key =
      existingKey ??
      `documents/bank-screenshots/withdrawal-preparations/${attemptId}/${randomUUID()}.png`;
    if (!existingKey) await this.storage.uploadBuffer(key, image);
    let unusedUpload = false;
    const receipt = {
      txCode,
      occurredAt: new Date(occurredAt),
      screenshotKey: key,
      observed,
    };
    let committed: ReceiptCommit;
    try {
      committed = await this.prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT "id" FROM "payment_accounts" WHERE "id" = ${preparation.paymentAccountId} FOR NO KEY UPDATE`;
        await lockPayoutWithdrawal(tx, preparation.withdrawalId);
        const current = await tx.withdrawalPayoutPreparation.findUniqueOrThrow({
          where: { withdrawalId: preparation.withdrawalId },
          include: { withdrawal: true },
        });
        if (
          current.attemptId !== attemptId ||
          current.paymentAccountId !== preparation.paymentAccountId
        )
          throw new ConflictException(
            'This payout attempt is no longer current.',
          );
        const w = current.withdrawal;
        if (observed && !observed.amount.equals(w.amount))
          throw new ConflictException(
            'The receipt amount differs from the withdrawal.',
          );
        if (
          current.state === PAYOUT.saved &&
          current.receiptTxCode === txCode
        ) {
          unusedUpload = !existingKey && current.receiptKey !== key;
          if (
            observed &&
            current.receiptOccurredAt?.getTime() !==
              receipt.occurredAt.getTime()
          )
            throw new ConflictException(
              'The saved receipt has a different transaction time.',
            );
          let match: ReceiptCommit['match'];
          // A verified re-upload can fill a missing legacy bank row. Never
          // relink a staff-unlinked event or overwrite an existing decision.
          if (
            observed &&
            current.receiptKey &&
            current.receiptOccurredAt &&
            w.status === 'APPROVED' &&
            !w.bankCheckedAt &&
            !w.transferEventKey &&
            w.matchStatus === 'UNVERIFIED' &&
            w.transferPaymentAccountId === current.paymentAccountId &&
            w.transferTransactionCode === txCode.slice(-6)
          ) {
            const { bank } = await this.findCompatibleBankRecord(
              tx,
              current,
              txCode,
            );
            if (!bank) {
              await this.checkReceiptOwner(
                tx,
                current,
                current.receiptOccurredAt,
                txCode,
              );
              match = await this.linkPayoutReceipt(
                tx,
                current,
                {
                  ...receipt,
                  screenshotKey: current.receiptKey,
                },
                undefined,
              );
            }
          }
          const notify = await this.withdrawals.approveVerifiedPayoutWithin(
            tx,
            preparation.withdrawalId,
            attemptId,
          );
          return { notify, match };
        }
        if (
          current.state !== PAYOUT.dispatched ||
          (current.recoveryTxCode && current.recoveryTxCode !== txCode) ||
          (current.receiptTxCode && current.receiptTxCode !== txCode)
        ) {
          throw new ConflictException(
            'The receipt does not match the active bank reference.',
          );
        }
        await this.checkReceiptOwner(tx, current, receipt.occurredAt, txCode);
        const { bank } = await this.findCompatibleBankRecord(
          tx,
          current,
          txCode,
        );
        const result = await tx.withdrawalPayoutPreparation.updateMany({
          where: { attemptId, state: PAYOUT.dispatched },
          data: {
            state: 'RECEIPT_SAVED',
            receiptTxCode: txCode,
            receiptKey: key,
            recoveryTxCode: null,
            receiptOccurredAt: receipt.occurredAt,
            reason: null,
          },
        });
        if (!result.count) {
          throw new ConflictException('A payout receipt was already recorded.');
        }
        const notify = await this.withdrawals.approveVerifiedPayoutWithin(
          tx,
          preparation.withdrawalId,
          attemptId,
        );
        if (!notify && w.status !== 'APPROVED')
          throw new ConflictException(
            'The held withdrawal could not be approved.',
          );
        const match = await this.linkPayoutReceipt(tx, current, receipt, bank);
        return { notify, match };
      });
    } catch (error) {
      // A dropped DB response can hide a committed receipt. Delete only if a
      // fresh read proves our uploaded image is not the durable evidence.
      if (!existingKey) {
        const owned = await this.prisma.withdrawalPayoutPreparation
          .findFirst({
            where: { receiptKey: key },
            select: { withdrawalId: true },
          })
          .then(Boolean, () => true);
        if (!owned) await this.storage.deleteObject(key).catch(() => undefined);
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'This bank transaction is already assigned to another payout.',
        );
      }
      throw error;
    }
    if (unusedUpload)
      await this.storage.deleteObject(key).catch(() => undefined);
    committed.notify?.();
    if (committed.match)
      await this.withdrawals.notifyPayoutMatch(committed.match);
    await this.withdrawals.saveVerifiedTransferAccount(
      preparation.withdrawalId,
    );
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
