import { ConflictException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { PrismaService } from '../prisma/prisma.service';

// Never pin a pool connection across a file merge or remote copy. A crashed
// worker leaves a claim for reconciliation rather than starting another
// write to the same key on an arbitrary timeout.
export async function withUploadClaim<T>(
  db: PrismaService,
  resource: string,
  run: () => Promise<T>,
): Promise<T> {
  const token = randomUUID();
  const { count } = await db.uploadOperationClaim.createMany({
    data: [{ resource, token }],
    skipDuplicates: true,
  });
  if (count !== 1)
    throw new ConflictException('This upload is already being processed.');
  try {
    return await run();
  } finally {
    await db.uploadOperationClaim.deleteMany({ where: { resource, token } });
  }
}
