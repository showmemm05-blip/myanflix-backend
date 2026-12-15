import { HttpStatus } from '@nestjs/common';
import { CodedHttpException } from '../common/errors/coded-http.exception';
import { createHash } from 'node:crypto';
import { Prisma } from '../generated/prisma/client';
import type { PrismaService } from '../prisma/prisma.service';

type Operation = 'withdrawal' | 'subscription';
type Committed<T> = { response: T; afterCommit?: () => void | Promise<void> };

/** The response saved here is the HTTP wire representation (including ISO dates).
 * Only authenticated self-service endpoints call this helper. Never fingerprint
 * or include an authorization code in the request payload or saved response.
 */
export async function runWalletRequest<C, T extends object>(
  prisma: PrismaService,
  userId: string,
  operation: Operation,
  intent: { idempotencyKey?: string; requestUserId?: string },
  input: (string | number | null)[],
  validate: () => Promise<C>,
  apply: (tx: Prisma.TransactionClient, context: C) => Promise<Committed<T>>,
): Promise<T> {
  if (intent.requestUserId && intent.requestUserId !== userId) {
    throw new CodedHttpException(
      HttpStatus.FORBIDDEN,
      'WALLET_ACCOUNT_CHANGED',
      'Your signed-in account changed. Reopen your wallet before submitting.',
    );
  }
  const key = intent.idempotencyKey?.toLowerCase();
  const hash = createHash('sha256').update(JSON.stringify(input)).digest('hex');

  async function replay(db: Prisma.TransactionClient): Promise<T | undefined> {
    if (!key) return;
    const prior = await db.walletRequestReceipt.findUnique({
      where: {
        userId_operation_requestKey: { userId, operation, requestKey: key },
      },
      select: { requestHash: true, response: true },
    });
    if (!prior) return;
    if (prior.requestHash !== hash) {
      throw new CodedHttpException(
        HttpStatus.CONFLICT,
        'WALLET_INTENT_CONFLICT',
        'An earlier request completed with different details. Check your wallet history before submitting again.',
      );
    }
    return prior.response as T;
  }

  const prior = await replay(prisma);
  if (prior) return prior;
  let context: C;
  try {
    context = await validate();
  } catch (error) {
    // A concurrent copy can commit between the replay probe and a balance
    // check. Its committed response takes precedence over a stale refusal.
    const committed = await replay(prisma);
    if (committed) return committed;
    throw error;
  }

  const result = await prisma.$transaction(
    async (tx): Promise<Committed<T>> => {
      if (key) {
        const lock = JSON.stringify(['wallet-request', userId, operation, key]);
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${lock}, 0))`;
        const existing = await replay(tx);
        if (existing) return { response: existing };
      }
      const committed = await apply(tx, context);
      if (key) {
        await tx.walletRequestReceipt.create({
          data: {
            userId,
            operation,
            requestKey: key,
            requestHash: hash,
            response: JSON.parse(
              JSON.stringify(committed.response),
            ) as Prisma.InputJsonObject,
          },
        });
      }
      return committed;
    },
  );
  await result.afterCommit?.();
  return result.response;
}
