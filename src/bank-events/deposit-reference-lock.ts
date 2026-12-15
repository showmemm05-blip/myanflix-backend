import type { Prisma } from '../generated/prisma/client';

// Lock an absent match too. Both an inbound phone event and a new deposit
// look for the other row, so SELECT FOR UPDATE on either table alone misses
// concurrent inserts. Risk scoring also looks across payment accounts.
export async function lockDepositReference(
  tx: Prisma.TransactionClient,
  reference: string,
) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('deposit-reference'), hashtext(${reference.toUpperCase()}))`;
}
