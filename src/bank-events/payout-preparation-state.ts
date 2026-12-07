export const RECEIPT_WINDOW = 30 * 60_000;

export function payoutPreparationState(
  preparation: { state: string; reason: string | null; updatedAt: Date },
  now = Date.now(),
) {
  if (
    preparation.state === 'READY' &&
    (preparation.reason || preparation.updatedAt.getTime() + RECEIPT_WINDOW <= now)
  ) {
    return 'NEEDS_REVIEW';
  }
  return preparation.state;
}
