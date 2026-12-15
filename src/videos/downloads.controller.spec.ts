import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { MinioService } from '../common/storage/minio.service';
import { OfflinePackageService } from './offline-package.service';
import { DownloadsController } from './downloads.controller';

it('does not issue a new URL after removal during package preparation', async () => {
  let reserved = true;
  const tx = {
    $queryRaw: jest.fn(),
    offlineDownload: {
      findUnique: jest.fn(() => (reserved ? {} : null)),
      deleteMany: jest.fn(() => {
        reserved = false;
      }),
    },
    userSubscription: {
      findFirst: () => ({ expiresAt: new Date(Date.now() + 60_000) }),
    },
  };
  const user = { id: 'user' } as AuthenticatedUser;
  const offlineUrl = jest.fn();
  const prepare = jest.fn();
  const moduleRef = await Test.createTestingModule({
    controllers: [DownloadsController],
    providers: [
      { provide: ConfigService, useValue: {} },
      {
        provide: PrismaService,
        useValue: {
          $transaction: (run: (client: typeof tx) => unknown) => run(tx),
          movie: {
            findUnique: () => ({
              status: 'PUBLISHED',
              seriesId: null,
              videos: [
                {
                  id: 'video',
                  status: 'READY',
                  hlsMasterPath: 'v/master.m3u8',
                  renditions: [{ playlistPath: 'v/720p/index.m3u8' }],
                  subtitles: [],
                },
              ],
            }),
          },
        },
      },
      { provide: OfflinePackageService, useValue: { prepare } },
      { provide: MinioService, useValue: { offlineUrl } },
    ],
  }).compile();
  const controller = moduleRef.get(DownloadsController);
  prepare.mockImplementation(async () => {
    await controller.remove(user, 'movie', 'device');
    return { state: 'ready', key: 'object' };
  });
  await expect(
    controller.request(user, 'movie', { deviceId: 'device', quality: '720p' }),
  ).rejects.toMatchObject({ status: 409 });
  expect(offlineUrl).not.toHaveBeenCalled();
  await moduleRef.close();
});
