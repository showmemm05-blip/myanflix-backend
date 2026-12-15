import type { Prisma } from '../generated/prisma/client';

export const RECEIPT_WINDOW = 30 * 60_000;

// Only v2 machines can claim these rows. Old binaries must never see a job
// that requires a single-use dispatch grant as an old-style QUEUED job.
export const PAYOUT = {
  queued: 'PRECHECK_QUEUED',
  checking: 'PRECHECK_RUNNING',
  blocked: 'PRECHECK_BLOCKED',
  dispatched: 'DISPATCH_AUTHORIZED',
  saved: 'RECEIPT_SAVED',
} as const;

export function payoutPreparationState(
  preparation: { state: string; reason: string | null; updatedAt: Date },
  now = Date.now(),
) {
  switch (preparation.state) {
    case PAYOUT.queued:
      return 'QUEUED';
    case PAYOUT.checking:
      return 'CHECKING';
    case PAYOUT.blocked:
      return 'BLOCKED';
    case PAYOUT.dispatched:
      return preparation.reason ||
        preparation.updatedAt.getTime() + RECEIPT_WINDOW <= now
        ? 'NEEDS_REVIEW'
        : 'READY';
    case PAYOUT.saved:
      return 'RECEIPT_SAVED';
    default:
      return 'NEEDS_REVIEW';
  }
}

/** Refund/approval, dispatch, and bank reconciliation all take this lock first. */
export async function lockPayoutWithdrawal(
  tx: Prisma.TransactionClient,
  id: string,
) {
  await tx.$queryRaw`SELECT "id" FROM "withdrawals" WHERE "id" = ${id} FOR NO KEY UPDATE`;
}

export function mayHavePaid(state: string) {
  return (
    state !== PAYOUT.queued &&
    state !== PAYOUT.checking &&
    state !== PAYOUT.blocked
  );
}
