import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { execFile } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { ConfigService } from '@nestjs/config';
import { Cron, Interval } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../generated/prisma/client';
import { randomUUID, createHash } from 'node:crypto';
import { MinioService } from '../common/storage/minio.service';

const exec = promisify(execFile);
const SEGMENT_BATCH = 6;

type Preparation =
  | { phase: 'waiting' | 'starting' | 'muxing' | 'uploading' }
  | { phase: 'reading'; percent: number };

type PackageJob = {
  key: string;
  progress: Preparation;
};
type Track = {
  id: string;
  language: string;
  label: string;
  objectKey: string;
  format: string;
};
export type PackageInput = {
  videoId: string;
  movieId: string;
  playlist: string;
  tracks: Track[];
};

@Injectable()
export class OfflinePackageService {
  private readonly logger = new Logger(OfflinePackageService.name);
  private polling = false;
  private readonly concurrency: number;
  constructor(
    private readonly storage: MinioService,
    private readonly db: PrismaService,
    config: ConfigService,
  ) {
    const limit = Number(config.get('OFFLINE_PACKAGE_CONCURRENCY') ?? 1);
    this.concurrency =
      Number.isInteger(limit) && limit >= 1 && limit <= 4 ? limit : 1;
  }

  async prepare(input: PackageInput) {
    const version = createHash('sha256')
      .update(JSON.stringify(input))
      .digest('hex');
    const key = `videos/${input.movieId}/hls/offline/${version}.mp4`;
    const row = await this.db.offlinePackageJob.findUnique({ where: { key } });
    if (row?.state === 'running' || row?.state === 'queued') {
      return {
        state: 'preparing' as const,
        preparation: row.progress ?? { phase: 'waiting' },
      };
    }
    if (
      row?.state === 'failed' &&
      row.updatedAt.getTime() > Date.now() - 60_000
    )
      throw new ServiceUnavailableException(
        'Download preparation failed. Please retry shortly.',
      );
    if (row?.state === 'deleting')
      return { state: 'preparing' as const, preparation: { phase: 'waiting' } };

    const bytes = await this.storage.objectSize(key);
    // Conditional transitions keep a concurrent cleanup or worker in charge.
    if (row) {
      const updated = await this.db.offlinePackageJob.updateMany({
        where: { key, state: row.state, updatedAt: row.updatedAt },
        data: {
          state: bytes ? 'ready' : 'queued',
          lastUsedAt: new Date(),
          progress: Prisma.DbNull,
        },
      });
      if (!updated.count)
        return {
          state: 'preparing' as const,
          preparation: { phase: 'waiting' },
        };
    } else {
      const inserted = await this.db.offlinePackageJob.createMany({
        data: [{ key, input, state: bytes ? 'ready' : 'queued' }],
        skipDuplicates: true,
      });
      if (!inserted.count)
        return {
          state: 'preparing' as const,
          preparation: { phase: 'waiting' },
        };
    }
    if (bytes) return { state: 'ready' as const, key, bytes, version };
    void this.poll();
    return { state: 'preparing' as const, preparation: { phase: 'waiting' } };
  }

  // The transaction owns only the FIFO claim, never a connection while FFmpeg runs.
  private claim() {
    return this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('offline-workers'))`;
      const now = new Date();
      const busy = await tx.offlinePackageJob.count({
        where: { state: 'running', leaseUntil: { gt: now } },
      });
      if (busy >= this.concurrency) return null;
      const row = await tx.offlinePackageJob.findFirst({
        where: {
          OR: [
            { state: 'queued' },
            { state: 'running', leaseUntil: { lte: now } },
          ],
        },
        orderBy: [{ createdAt: 'asc' }, { key: 'asc' }],
      });
      if (!row) return null;
      const token = randomUUID();
      const claimed = await tx.offlinePackageJob.updateMany({
        where: {
          key: row.key,
          state: row.state,
          token: row.token,
          leaseUntil: row.leaseUntil,
        },
        data: {
          state: 'running',
          token,
          leaseUntil: new Date(Date.now() + 120_000),
          progress: { phase: 'starting' },
        },
      });
      return claimed.count
        ? { key: row.key, input: row.input as PackageInput, token }
        : null;
    });
  }

  @Interval(3000)
  async poll() {
    if (this.polling) return;
    this.polling = true;
    try {
      for (let n = 0; n < this.concurrency; n++) {
        const work = await this.claim();
        if (!work) break;
        void this.process(work).catch(() =>
          this.logger.error('Offline worker lost database connection'),
        );
      }
    } catch {
      this.logger.warn('Offline queue unavailable. Will retry.');
    } finally {
      this.polling = false;
    }
  }

  private async process({
    key,
    input,
    token,
  }: {
    key: string;
    input: PackageInput;
    token: string;
  }) {
    const job: PackageJob = { key, progress: { phase: 'starting' } };
    const where = { key, token, state: 'running' };
    const renew = async () =>
      (
        await this.db.offlinePackageJob.updateMany({
          where,
          data: {
            leaseUntil: new Date(Date.now() + 120_000),
            progress: job.progress,
          },
        })
      ).count === 1;
    const timer = setInterval(
      () =>
        void renew().catch(() => this.logger.warn('Offline heartbeat failed')),
      5000,
    );
    let state = 'failed';
    try {
      // A crash may have happened after upload and before the database update.
      if (!(await this.storage.objectSize(key)))
        await this.build(input, job, renew);
      state = 'ready';
    } catch (error) {
      this.logger.warn(
        `Offline packaging failed for ${input.videoId} (${error instanceof Error ? error.name : 'error'})`,
      );
    } finally {
      clearInterval(timer);
      await this.db.offlinePackageJob.updateMany({
        where,
        data: {
          state,
          token: null,
          leaseUntil: null,
          progress: Prisma.DbNull,
          lastUsedAt: new Date(),
        },
      });
      void this.poll();
    }
  }

  @Cron('17 * * * *', { waitForCompletion: true })
  async cleanup() {
    const now = new Date();
    await this.db.offlineDownload.deleteMany({
      where: { pendingUntil: { lt: now } },
    });
    // Only delete reproducible cached MP4s last granted over a month ago.
    const cutoff = new Date(Date.now() - 31 * 86400_000);
    const stale = await this.db.offlinePackageJob.findMany({
      where: {
        OR: [
          { state: { in: ['ready', 'failed'] }, lastUsedAt: { lt: cutoff } },
          { state: 'deleting', leaseUntil: { lt: now } },
        ],
      },
      take: 25,
      orderBy: { lastUsedAt: 'asc' },
    });
    for (const row of stale) {
      if (
        !/^videos\/[a-f0-9-]{36}\/hls\/offline\/[a-f0-9]{64}\.mp4$/.test(
          row.key,
        )
      )
        continue;
      const token = randomUUID();
      const claimed = await this.db.offlinePackageJob.updateMany({
        where: {
          key: row.key,
          state: row.state,
          updatedAt: row.updatedAt,
          lastUsedAt: { lt: cutoff },
        },
        data: {
          state: 'deleting',
          token,
          leaseUntil: new Date(Date.now() + 600_000),
        },
      });
      if (!claimed.count) continue;
      try {
        await this.storage.deleteObject(row.key);
        await this.db.offlinePackageJob.deleteMany({
          where: { key: row.key, state: 'deleting', token },
        });
      } catch {
        this.logger.warn('Offline cache cleanup will retry');
      }
    }
  }

  private async *readSegments(
    prefix: string,
    segments: string[],
    job: PackageJob,
  ) {
    for (let index = 0; index < segments.length; index += SEGMENT_BATCH) {
      const batch = segments.slice(index, index + SEGMENT_BATCH);
      const sources = await Promise.allSettled(
        batch.map((name) => this.storage.getObjectStream(prefix + name)),
      );
      try {
        for (const [offset, source] of sources.entries()) {
          if (source.status === 'rejected') throw source.reason;
          if (!source.value)
            throw new Error(`Missing video segment ${batch[offset]}`);
          yield* source.value.stream;
          job.progress = {
            phase: 'reading',
            percent: Math.round((100 * (index + offset + 1)) / segments.length),
          };
        }
      } finally {
        for (const source of sources) {
          if (source.status === 'fulfilled') source.value?.stream.destroy();
        }
      }
    }
  }

  private async build(
    input: PackageInput,
    job: PackageJob,
    renew: () => Promise<boolean>,
  ) {
    const dir = await mkdtemp(join(tmpdir(), 'myanflix-offline-'));
    try {
      const playlist = await this.storage.readText(input.playlist);
      const lines = playlist.split(/\r?\n/).map((line) => line.trim());
      const segments = lines.filter((line) => line && !line.startsWith('#'));
      if (
        !lines.includes('#EXT-X-ENDLIST') ||
        !segments.length ||
        lines.some((line) =>
          /^#EXT-X-(KEY|MAP|BYTERANGE|DISCONTINUITY)/.test(line),
        ) ||
        segments.some((file) => !/^[\w-]+\.ts$/.test(file))
      )
        throw new UnprocessableEntityException('Unsupported offline rendition');
      const prefix = input.playlist.slice(
        0,
        input.playlist.lastIndexOf('/') + 1,
      );
      // Prefetch a few segments at a time and write them in playlist order.
      // Each response remains a stream, so memory does not scale with the movie.
      job.progress = { phase: 'reading', percent: 0 };
      await pipeline(
        this.readSegments(prefix, segments, job),
        createWriteStream(join(dir, 'input.ts')),
      );
      const args = [
        '-nostdin',
        '-loglevel',
        'error',
        '-protocol_whitelist',
        'file',
        '-f',
        'mpegts',
        '-i',
        'input.ts',
      ];
      const maps = ['-map', '0:v:0', '-map', '0:a:0?'];
      for (const [index, track] of input.tracks.entries()) {
        const file = 'sub-' + index;
        const format = track.format.toLowerCase();
        const decoder = format === 'vtt' ? 'webvtt' : format;
        if (!['webvtt', 'srt', 'ass'].includes(decoder))
          throw new Error('Unsupported subtitle format');
        await writeFile(
          join(dir, file),
          await this.storage.readText(track.objectKey),
        );
        args.push('-protocol_whitelist', 'file', '-f', decoder, '-i', file);
        maps.push(
          '-map',
          String(index + 1) + ':s:0',
          '-metadata:s:s:' + index,
          'title=' + track.label,
          '-metadata:s:s:' + index,
          'language=' +
            ({ en: 'eng', my: 'mya' }[track.language] ?? track.language),
        );
      }
      job.progress = { phase: 'muxing' };
      await exec(
        'ffmpeg',
        [
          ...args,
          ...maps,
          '-c:v',
          'copy',
          '-c:a',
          'copy',
          '-c:s',
          'mov_text',
          '-movflags',
          '+faststart',
          'movie.mp4',
        ],
        { cwd: dir, timeout: 15 * 60_000 },
      );
      job.progress = { phase: 'uploading' };
      if (!(await renew())) throw new Error('Lease lost');
      await this.storage.uploadFile(job.key, join(dir, 'movie.mp4'));
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }
}
