import { randomUUID } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../src/prisma/prisma.service';
import type { MinioService } from '../src/common/storage/minio.service';
import {
  OfflinePackageService,
  type PackageInput,
} from '../src/videos/offline-package.service';

describe('offline worker queue with two PostgreSQL clients', () => {
  const config = new ConfigService({ DATABASE_URL: process.env.DATABASE_URL });
  const first = new PrismaService(config);
  const second = new PrismaService(config);
  const files = new Set<string>();
  const storage = {
    objectSize: jest.fn((key: string) => (files.has(key) ? 512 : null)),
    deleteObject: jest.fn((key: string) => files.delete(key)),
  } as unknown as MinioService;
  const a = new OfflinePackageService(storage, first, config);
  const b = new OfflinePackageService(storage, second, config);
  const movieId = randomUUID();
  const base = { videoId: randomUUID(), movieId, tracks: [] };
  const input: PackageInput = { ...base, playlist: '480p/index.m3u8' };
  const where = { key: { startsWith: 'videos/' + movieId + '/' } };
  afterAll(async () => {
    await first.offlinePackageJob.deleteMany({ where });
    await Promise.all([first.$disconnect(), second.$disconnect()]);
  });
  it('orders queued work, excludes duplicate owners and retires only stale cache objects', async () => {
    let done!: () => void;
    const gate = new Promise<void>((resolve) => {
      done = resolve;
    });
    const build = jest.fn(async (_: PackageInput, { key }: { key: string }) => {
      await gate;
      files.add(key);
    });
    Object.assign(a, { build });
    Object.assign(b, { build });
    await Promise.all([a.prepare(input), b.prepare(input), a.prepare(input)]);
    await b.prepare({ ...input, playlist: '720p/index.m3u8' });
    const waitFor = async (ready: () => Promise<boolean>) => {
      for (let i = 0; i < 100; i++) {
        if (await ready()) return;
        await new Promise((r) => setTimeout(r, 20));
      }
      throw Error('Queue did not settle');
    };
    await waitFor(() => Promise.resolve(build.mock.calls.length > 0));
    await Promise.all([a.poll(), b.poll()]);
    expect(build).toHaveBeenCalledTimes(1);
    expect(await first.offlinePackageJob.count({ where })).toBe(2);
    done();
    await waitFor(
      async () =>
        (await first.offlinePackageJob.count({
          where: { ...where, state: 'ready' },
        })) === 2,
    );
    expect(build).toHaveBeenCalledTimes(2);
    const ready = await b.prepare(input);
    expect(ready.state).toBe('ready');
    await first.offlinePackageJob.updateMany({
      where: { ...where, key: build.mock.calls[0][1].key },
      data: { lastUsedAt: new Date(0) },
    });
    await a.cleanup();
    expect(files.size).toBe(1);
    expect(await first.offlinePackageJob.count({ where })).toBe(1);
  });
});
