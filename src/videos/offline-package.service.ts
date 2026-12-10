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
import { createHash } from 'node:crypto';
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
  private active: PackageJob | null = null;
  private failure: { key: string; until: number } | null = null;
  constructor(private readonly storage: MinioService) {}

  async prepare(input: PackageInput) {
    const version = createHash('sha256')
      .update(JSON.stringify(input))
      .digest('hex');
    const key = `videos/${input.movieId}/hls/offline/${version}.mp4`;
    const bytes = await this.storage.objectSize(key);
    if (bytes) return { state: 'ready' as const, key, bytes, version };
    if (this.failure?.key === key && this.failure.until > Date.now())
      throw new ServiceUnavailableException(
        'Download preparation failed. Please retry shortly.',
      );
    if (!this.active) {
      const job: PackageJob = { key, progress: { phase: 'starting' } };
      this.active = job;
      void this.build(input, job)
        .catch((error: unknown) => {
          this.failure = { key, until: Date.now() + 60_000 };
          const reason = error instanceof Error ? error.message : String(error);
          this.logger.warn(
            `Offline packaging failed for ${input.videoId}: ${reason}`,
          );
        })
        .finally(() => {
          this.active = null;
        });
    }
    const preparation: Preparation =
      this.active.key === key ? this.active.progress : { phase: 'waiting' };
    return { state: 'preparing' as const, preparation };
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

  private async build(input: PackageInput, job: PackageJob) {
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
      await this.storage.uploadFile(job.key, join(dir, 'movie.mp4'));
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }
}
