import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { MinioService } from '../common/storage/minio.service';
import { PrismaClient, VideoStatus } from '../generated/prisma/client';

/** Regenerate capped manifests for existing content without changing video rows. */
async function backfill(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL is required');
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  const minio = new MinioService(new ConfigService());
  const visited = new Set<string>();
  let cursor: string | undefined;
  let created = 0;
  let unavailable = 0;
  let failed = 0;

  try {
    for (;;) {
      const batch = await db.video.findMany({
        where: { status: VideoStatus.READY, hlsMasterPath: { not: null } },
        select: { id: true, hlsMasterPath: true, movieId: true },
        orderBy: { id: 'asc' },
        take: 100,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      });
      if (batch.length === 0) break;
      for (const { hlsMasterPath, movieId } of batch) {
        if (!hlsMasterPath || visited.has(hlsMasterPath)) continue;
        visited.add(hlsMasterPath);
        try {
          if (await minio.syncFreeMovieMaster(hlsMasterPath)) created++;
          else {
            unavailable++;
            console.warn(`Movie ${movieId}: no rendition at 480p or lower`);
          }
        } catch {
          failed++;
          console.error(`Movie ${movieId}: could not refresh its free playlist`);
        }
      }
      cursor = batch[batch.length - 1].id;
    }
  } finally {
    await db.$disconnect();
  }
  console.log(JSON.stringify({ generated: created, unavailable, failed }));
  if (failed > 0) process.exitCode = 1;
}

void backfill().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
