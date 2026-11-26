import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import {
  AccessType,
  MovieStatus,
  Role,
  SeriesStatus,
  VideoStatus,
} from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { MinioService } from '../common/storage/minio.service';
import { TrackingService } from '../tracking/tracking.service';
import { VideosService } from './videos.service';

describe('VideosService — recordWatchProgress', () => {
  let service: VideosService;
  let prisma: {
    movie: { findUnique: jest.Mock };
    watchHistory: { findUnique: jest.Mock; upsert: jest.Mock };
  };
  let trackingService: { recordWatchActivity: jest.Mock };

  beforeEach(async () => {
    jest.clearAllMocks();

    prisma = {
      movie: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'movie-1',
          status: MovieStatus.PUBLISHED,
          seriesId: null,
          series: null,
        }),
      },
      watchHistory: {
        findUnique: jest.fn().mockResolvedValue(null),
        upsert: jest.fn().mockResolvedValue({
          id: 'history-1',
          userId: 'user-1',
          movieId: 'movie-1',
          progress: 40,
          lastPosition: 240,
        }),
      },
    };
    trackingService = {
      recordWatchActivity: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VideosService,
        { provide: PrismaService, useValue: prisma },
        { provide: MinioService, useValue: {} },
        { provide: TrackingService, useValue: trackingService },
      ],
    }).compile();

    service = module.get(VideosService);
  });

  it('upserts watch history exactly as before and returns it unchanged', async () => {
    const result = await service.recordWatchProgress(
      'user-1',
      'movie-1',
      40,
      240,
      Role.USER,
    );

    expect(prisma.watchHistory.upsert).toHaveBeenCalledWith({
      where: { userId_movieId: { userId: 'user-1', movieId: 'movie-1' } },
      create: {
        userId: 'user-1',
        movieId: 'movie-1',
        progress: 40,
        lastPosition: 240,
      },
      update: { progress: 40, lastPosition: 240 },
    });
    expect(result).toEqual(
      expect.objectContaining({ id: 'history-1', lastPosition: 240 }),
    );
  });

  it('derives the watch delta from the STORED previous position, never the client', async () => {
    prisma.watchHistory.findUnique.mockResolvedValue({ lastPosition: 225 });

    await service.recordWatchProgress('user-1', 'movie-1', 40, 240, Role.USER);

    expect(trackingService.recordWatchActivity).toHaveBeenCalledWith({
      userId: 'user-1',
      movieId: 'movie-1',
      previousPosition: 225,
      nextPosition: 240,
    });
  });

  it('reads the previous position BEFORE the upsert overwrites it', async () => {
    const order: string[] = [];
    prisma.watchHistory.findUnique.mockImplementation(() => {
      order.push('read');
      return Promise.resolve({ lastPosition: 225 });
    });
    prisma.watchHistory.upsert.mockImplementation(() => {
      order.push('write');
      return Promise.resolve({});
    });

    await service.recordWatchProgress('user-1', 'movie-1', 40, 240, Role.USER);

    expect(order).toEqual(['read', 'write']);
  });

  it('treats a first-ever heartbeat as starting from 0', async () => {
    prisma.watchHistory.findUnique.mockResolvedValue(null);

    await service.recordWatchProgress('user-1', 'movie-1', 2, 8, Role.USER);

    expect(trackingService.recordWatchActivity).toHaveBeenCalledWith(
      expect.objectContaining({ previousPosition: 0, nextPosition: 8 }),
    );
  });

  it('404s before touching anything when the movie does not exist', async () => {
    prisma.movie.findUnique.mockResolvedValue(null);

    await expect(
      service.recordWatchProgress('user-1', 'movie-1', 40, 240, Role.USER),
    ).rejects.toThrow(NotFoundException);
    expect(prisma.watchHistory.upsert).not.toHaveBeenCalled();
    expect(trackingService.recordWatchActivity).not.toHaveBeenCalled();
  });

  it('still saves the heartbeat when watch-activity tracking fails', async () => {
    trackingService.recordWatchActivity.mockRejectedValue(new Error('db down'));

    await expect(
      service.recordWatchProgress('user-1', 'movie-1', 40, 240, Role.USER),
    ).resolves.toEqual(expect.objectContaining({ id: 'history-1' }));
    expect(prisma.watchHistory.upsert).toHaveBeenCalled();
  });

  /**
   * L-45: a heartbeat is held to the same publish rule as /stream. A regular
   * viewer gets the SAME 404 as a missing id — so the route is neither a
   * write path for titles they cannot play nor an oracle for hidden ids —
   * while staff keep recording progress on their draft previews.
   */
  describe('publish visibility (same rule as getStreamInfo)', () => {
    const expectNothingTouched = () => {
      expect(prisma.watchHistory.findUnique).not.toHaveBeenCalled();
      expect(prisma.watchHistory.upsert).not.toHaveBeenCalled();
      expect(trackingService.recordWatchActivity).not.toHaveBeenCalled();
    };

    it.each([MovieStatus.DRAFT, MovieStatus.ARCHIVED])(
      'answers a USER the "missing" 404 for a %s title and writes nothing',
      async (status) => {
        prisma.movie.findUnique.mockResolvedValue({
          id: 'movie-1',
          status,
          seriesId: null,
          series: null,
        });

        await expect(
          service.recordWatchProgress('user-1', 'movie-1', 40, 240, Role.USER),
        ).rejects.toThrow(new NotFoundException('Movie not found'));
        expectNothingTouched();
      },
    );

    it('answers a USER 404 for a PUBLISHED episode whose series is not PUBLISHED', async () => {
      prisma.movie.findUnique.mockResolvedValue({
        id: 'movie-1',
        status: MovieStatus.PUBLISHED,
        seriesId: 'series-1',
        series: { status: SeriesStatus.DRAFT },
      });

      await expect(
        service.recordWatchProgress('user-1', 'movie-1', 40, 240, Role.USER),
      ).rejects.toThrow(new NotFoundException('Movie not found'));
      expectNothingTouched();
    });

    it('records a USER heartbeat for a PUBLISHED episode of a PUBLISHED series', async () => {
      prisma.movie.findUnique.mockResolvedValue({
        id: 'movie-1',
        status: MovieStatus.PUBLISHED,
        seriesId: 'series-1',
        series: { status: SeriesStatus.PUBLISHED },
      });

      await expect(
        service.recordWatchProgress('user-1', 'movie-1', 40, 240, Role.USER),
      ).resolves.toEqual(expect.objectContaining({ id: 'history-1' }));
      expect(prisma.watchHistory.upsert).toHaveBeenCalled();
      expect(trackingService.recordWatchActivity).toHaveBeenCalled();
    });

    it.each([Role.ADMIN, Role.SUPER_ADMIN])(
      'keeps recording a %s staff preview of a DRAFT title, exactly as before',
      async (role) => {
        prisma.movie.findUnique.mockResolvedValue({
          id: 'movie-1',
          status: MovieStatus.DRAFT,
          seriesId: 'series-1',
          series: { status: SeriesStatus.DRAFT },
        });

        await expect(
          service.recordWatchProgress('user-1', 'movie-1', 40, 240, role),
        ).resolves.toEqual(expect.objectContaining({ id: 'history-1' }));
        expect(prisma.watchHistory.upsert).toHaveBeenCalled();
        expect(trackingService.recordWatchActivity).toHaveBeenCalled();
      },
    );

    it('asks the database for the publish state it decides on', async () => {
      await service.recordWatchProgress(
        'user-1',
        'movie-1',
        40,
        240,
        Role.USER,
      );

      expect(prisma.movie.findUnique).toHaveBeenCalledWith({
        where: { id: 'movie-1' },
        select: {
          id: true,
          status: true,
          seriesId: true,
          series: { select: { status: true } },
        },
      });
    });
  });
});

/**
 * The stream grant. The subscription check is the ONLY thing between a
 * viewer and a playable link now that the link itself carries the cache
 * server's token, so these pin down two things: who gets past the check,
 * and that every URL in a successful response is the SIGNED one.
 */
describe('VideosService — getStreamInfo', () => {
  const MOVIE_ID = 'f41b5f3d-cadf-40ab-b789-4192ee772a5e';
  const MASTER_KEY = `videos/${MOVIE_ID}/hls/master.m3u8`;
  const FREE_MASTER_KEY = `videos/${MOVIE_ID}/hls/master-480p.m3u8`;
  const PREMIUM_EXPIRY = new Date('2099-01-01T00:00:00Z');

  let service: VideosService;
  let prisma: {
    movie: { findUnique: jest.Mock };
    video: { findFirst: jest.Mock };
    subtitle: { findMany: jest.Mock };
    userSubscription: { findFirst: jest.Mock };
  };
  let minioService: { signedPlaybackUrl: jest.Mock; playbackUrl: jest.Mock; objectExists: jest.Mock };

  const readyVideo = {
    id: 'video-1',
    status: VideoStatus.READY,
    hlsMasterPath: MASTER_KEY,
    // Loaded in the same query as the video (include: { subtitles: true }).
    subtitles: [] as Array<Record<string, unknown>>,
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    prisma = {
      movie: {
        findUnique: jest.fn().mockResolvedValue({
          id: MOVIE_ID,
          status: MovieStatus.PUBLISHED,
          accessType: AccessType.SUBSCRIPTION,
          seriesId: 'series-1',
          series: { status: SeriesStatus.PUBLISHED, accessType: AccessType.SUBSCRIPTION },
        }),
      },
      video: { findFirst: jest.fn().mockResolvedValue(readyVideo) },
      subtitle: { findMany: jest.fn().mockResolvedValue([]) },
      userSubscription: { findFirst: jest.fn().mockResolvedValue(null) },
    };
    minioService = {
      objectExists: jest.fn().mockResolvedValue(true),
      signedPlaybackUrl: jest.fn((key: string) => `signed:${key}`),
      playbackUrl: jest.fn((key: string) => `plain:${key}`),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VideosService,
        { provide: PrismaService, useValue: prisma },
        { provide: MinioService, useValue: minioService },
        { provide: TrackingService, useValue: {} },
      ],
    }).compile();

    service = module.get(VideosService);
  });

  it('403s a USER without an active subscription on a SUBSCRIPTION episode, before any URL is minted', async () => {
    await expect(
      service.getStreamInfo(MOVIE_ID, 'user-1', Role.USER),
    ).rejects.toThrow(ForbiddenException);

    expect(prisma.userSubscription.findFirst).toHaveBeenCalledWith({
      where: { userId: 'user-1', expiresAt: { gt: expect.any(Date) } },
      orderBy: { expiresAt: 'desc' },
      select: { expiresAt: true },
    });
    expect(minioService.signedPlaybackUrl).not.toHaveBeenCalled();
    expect(minioService.playbackUrl).not.toHaveBeenCalled();
  });

  it('lets a subscribed USER through', async () => {
    prisma.userSubscription.findFirst.mockResolvedValue({ expiresAt: PREMIUM_EXPIRY });

    const result = await service.getStreamInfo(MOVIE_ID, 'user-1', Role.USER);

    expect(result.playlistUrl).toBe(`signed:${MASTER_KEY}`);
  });

  it('returns capped playback for a standalone movie even with a legacy Premium flag', async () => {
    prisma.movie.findUnique.mockResolvedValue({
      id: MOVIE_ID,
      status: MovieStatus.PUBLISHED,
      accessType: AccessType.SUBSCRIPTION,
      seriesId: null,
      series: null,
    });
    prisma.video.findFirst.mockResolvedValue({
      ...readyVideo,
      renditions: ['480p', '1080p', '360p', '720p'].map((resolution) => ({
        resolution,
        playlistPath: `videos/${MOVIE_ID}/hls/${resolution}/index.m3u8`,
      })),
    });

    const result = await service.getStreamInfo(MOVIE_ID, 'user-1', Role.USER);
    expect(result).toMatchObject({
      playlistUrl: `signed:${FREE_MASTER_KEY}`,
      maxVideoHeight: 480,
      upgradeQuality: '1080p',
    });
    expect(result.qualities.map(({ label }) => label)).toEqual(['480p', '360p']);
    expect(minioService.signedPlaybackUrl).toHaveBeenCalledWith(FREE_MASTER_KEY, { tier: '480p' });
    expect(minioService.signedPlaybackUrl.mock.calls).toHaveLength(3);
  });

  it('checks subscriptions on free titles and grants Premium playback until the subscription ends', async () => {
    prisma.movie.findUnique.mockResolvedValue({
      status: MovieStatus.PUBLISHED,
      accessType: AccessType.FREE,
      seriesId: null,
    });
    prisma.userSubscription.findFirst.mockResolvedValue({ expiresAt: PREMIUM_EXPIRY });

    const result = await service.getStreamInfo(MOVIE_ID, 'user-1', Role.USER);
    expect(result).toMatchObject({ playlistUrl: `signed:${MASTER_KEY}`, maxVideoHeight: 1080, upgradeQuality: null });
    expect(minioService.signedPlaybackUrl).toHaveBeenCalledWith(
      MASTER_KEY,
      { tier: '1080p', expiresAt: PREMIUM_EXPIRY },
    );
  });

  it('does not issue an unrestricted fallback for a free title without a capped master', async () => {
    prisma.movie.findUnique.mockResolvedValue({
      status: MovieStatus.PUBLISHED,
      accessType: AccessType.FREE,
      seriesId: null,
    });
    minioService.objectExists.mockResolvedValue(false);
    await expect(service.getStreamInfo(MOVIE_ID, 'user-1', Role.USER)).rejects.toThrow(NotFoundException);
    expect(minioService.signedPlaybackUrl).not.toHaveBeenCalled();
  });

  it('lets an ADMIN through without the subscription lookup', async () => {
    const result = await service.getStreamInfo(MOVIE_ID, 'admin-1', Role.ADMIN);

    expect(prisma.userSubscription.findFirst).not.toHaveBeenCalled();
    expect(result.playlistUrl).toBe(`signed:${MASTER_KEY}`);
  });

  it('gates an episode by the parent series, not its own accessType', async () => {
    prisma.movie.findUnique.mockResolvedValue({
      id: MOVIE_ID,
      status: MovieStatus.PUBLISHED,
      accessType: AccessType.FREE,
      seriesId: 'series-1',
      series: {
        status: SeriesStatus.PUBLISHED,
        accessType: AccessType.SUBSCRIPTION,
      },
    });

    await expect(
      service.getStreamInfo(MOVIE_ID, 'user-1', Role.USER),
    ).rejects.toThrow(ForbiddenException);
    expect(minioService.signedPlaybackUrl).not.toHaveBeenCalled();
  });

  it('404s when the movie does not exist', async () => {
    prisma.movie.findUnique.mockResolvedValue(null);

    await expect(
      service.getStreamInfo(MOVIE_ID, 'user-1', Role.USER),
    ).rejects.toThrow(NotFoundException);
  });

  /**
   * H-7: the publish decision is part of the grant. A regular viewer is only
   * ever sent a playable link for a title the catalogue would show them —
   * the same rule as MoviesService.findByIdOrThrow — so an archived, draft
   * or not-yet-released title, or an episode of a show that is not
   * PUBLISHED, answers exactly like an id that does not exist. Checked
   * before the subscription lookup, so a non-subscriber cannot tell an
   * unpublished title from a missing one by getting a 403 instead of a 404.
   */
  describe('unpublished titles', () => {
    const standalone = (status: MovieStatus) => ({
      id: MOVIE_ID,
      status,
      accessType: AccessType.FREE,
      seriesId: null,
      series: null,
    });
    const episode = (status: MovieStatus, seriesStatus: SeriesStatus) => ({
      id: MOVIE_ID,
      status,
      accessType: AccessType.FREE,
      seriesId: 'series-1',
      series: { status: seriesStatus, accessType: AccessType.FREE },
    });

    it.each([
      MovieStatus.DRAFT,
      MovieStatus.ARCHIVED,
      MovieStatus.READY_TO_PUBLISH,
      MovieStatus.PROCESSING,
      MovieStatus.UPLOADING,
      MovieStatus.FAILED,
    ])(
      'a USER gets the same 404 as a missing title for a %s movie, and no URL is minted',
      async (status) => {
        prisma.movie.findUnique.mockResolvedValue(standalone(status));

        await expect(
          service.getStreamInfo(MOVIE_ID, 'user-1', Role.USER),
        ).rejects.toThrow(new NotFoundException('Movie not found'));
        expect(prisma.video.findFirst).not.toHaveBeenCalled();
        expect(minioService.signedPlaybackUrl).not.toHaveBeenCalled();
      },
    );

    it('404s (not 403) a non-subscriber on an unpublished SUBSCRIPTION title — no existence leak', async () => {
      prisma.movie.findUnique.mockResolvedValue({
        ...standalone(MovieStatus.ARCHIVED),
        accessType: AccessType.SUBSCRIPTION,
      });

      await expect(
        service.getStreamInfo(MOVIE_ID, 'user-1', Role.USER),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.userSubscription.findFirst).not.toHaveBeenCalled();
    });

    it.each([SeriesStatus.DRAFT, SeriesStatus.UNPUBLISHED])(
      'a USER gets 404 for a PUBLISHED episode of a %s series',
      async (seriesStatus) => {
        prisma.movie.findUnique.mockResolvedValue(
          episode(MovieStatus.PUBLISHED, seriesStatus),
        );

        await expect(
          service.getStreamInfo(MOVIE_ID, 'user-1', Role.USER),
        ).rejects.toThrow(new NotFoundException('Movie not found'));
        expect(minioService.signedPlaybackUrl).not.toHaveBeenCalled();
      },
    );

    it('a USER gets 404 for a DRAFT episode even when its series is PUBLISHED', async () => {
      prisma.movie.findUnique.mockResolvedValue(
        episode(MovieStatus.DRAFT, SeriesStatus.PUBLISHED),
      );

      await expect(
        service.getStreamInfo(MOVIE_ID, 'user-1', Role.USER),
      ).rejects.toThrow(NotFoundException);
      expect(minioService.signedPlaybackUrl).not.toHaveBeenCalled();
    });

    it('a USER can play a PUBLISHED episode of a PUBLISHED series', async () => {
      prisma.movie.findUnique.mockResolvedValue(
        episode(MovieStatus.PUBLISHED, SeriesStatus.PUBLISHED),
      );

      const result = await service.getStreamInfo(MOVIE_ID, 'user-1', Role.USER);

      expect(result.playlistUrl).toBe(`signed:${FREE_MASTER_KEY}`);
    });

    it.each([Role.SUPER_ADMIN, Role.ADMIN, Role.CONTENT_UPLOADER])(
      'staff preview keeps working: %s can play a DRAFT movie',
      async (role) => {
        prisma.movie.findUnique.mockResolvedValue(
          standalone(MovieStatus.DRAFT),
        );

        const result = await service.getStreamInfo(MOVIE_ID, 'staff-1', role);

        expect(result.playlistUrl).toBe(`signed:${MASTER_KEY}`);
      },
    );

    it('staff preview keeps working: an ADMIN can play an episode of an UNPUBLISHED series', async () => {
      prisma.movie.findUnique.mockResolvedValue(
        episode(MovieStatus.READY_TO_PUBLISH, SeriesStatus.UNPUBLISHED),
      );

      const result = await service.getStreamInfo(
        MOVIE_ID,
        'admin-1',
        Role.ADMIN,
      );

      expect(result.playlistUrl).toBe(`signed:${MASTER_KEY}`);
    });
  });

  it('404s when there is no READY video, even for staff', async () => {
    prisma.video.findFirst.mockResolvedValue({
      ...readyVideo,
      status: VideoStatus.PROCESSING,
      hlsMasterPath: null,
    });

    await expect(
      service.getStreamInfo(MOVIE_ID, 'admin-1', Role.ADMIN),
    ).rejects.toThrow(NotFoundException);
    expect(minioService.signedPlaybackUrl).not.toHaveBeenCalled();
  });

  it('signs the playlist AND every subtitle url — nothing plain leaks out', async () => {
    prisma.userSubscription.findFirst.mockResolvedValue({ expiresAt: PREMIUM_EXPIRY });
    prisma.video.findFirst.mockResolvedValue({
      ...readyVideo,
      subtitles: [
        {
          id: 'sub-en',
          language: 'en',
          label: 'English',
          format: 'SRT',
          isDefault: true,
          objectKey: `subtitles/${MOVIE_ID}/sub-en.srt`,
        },
        {
          id: 'sub-my',
          language: 'my',
          label: 'Myanmar',
          format: 'VTT',
          isDefault: false,
          objectKey: `subtitles/${MOVIE_ID}/sub-my.vtt`,
        },
      ],
    });

    const result = await service.getStreamInfo(MOVIE_ID, 'user-1', Role.USER);

    expect(result).toEqual({
      playlistUrl: `signed:${MASTER_KEY}`,
      // The fixture carries no `renditions` column at all — the honest answer
      // is an empty ladder, not a missing key, so a client never has to branch
      // on undefined.
      qualities: [],
      maxVideoHeight: 1080,
      upgradeQuality: null,
      subtitles: [
        expect.objectContaining({
          id: 'sub-en',
          isDefault: true,
          url: `signed:subtitles/${MOVIE_ID}/sub-en.srt`,
        }),
        expect.objectContaining({
          id: 'sub-my',
          isDefault: false,
          url: `signed:subtitles/${MOVIE_ID}/sub-my.vtt`,
        }),
      ],
    });
    // The latest video and its subtitles come back in ONE query; the old
    // separate subtitle lookup is gone.
    expect(prisma.video.findFirst).toHaveBeenCalledWith({
      where: { movieId: MOVIE_ID },
      orderBy: { createdAt: 'desc' },
      include: { subtitles: true },
    });
    expect(prisma.subtitle.findMany).not.toHaveBeenCalled();
    expect(minioService.playbackUrl).not.toHaveBeenCalled();
  });

  it('reads only the movie and series fields the checks need (no whole rows)', async () => {
    prisma.userSubscription.findFirst.mockResolvedValue({ expiresAt: PREMIUM_EXPIRY });

    await service.getStreamInfo(MOVIE_ID, 'user-1', Role.USER);

    expect(prisma.movie.findUnique).toHaveBeenCalledWith({
      where: { id: MOVIE_ID },
      select: {
        status: true,
        seriesId: true,
        series: { select: { status: true, accessType: true } },
      },
    });
  });

  it('keeps the order: visibility 404, then the subscription 403, and only then the video is loaded and signed', async () => {
    // A USER without a subscription on a SUBSCRIPTION title: the video is
    // never even read.
    await expect(
      service.getStreamInfo(MOVIE_ID, 'user-1', Role.USER),
    ).rejects.toThrow(ForbiddenException);
    expect(prisma.video.findFirst).not.toHaveBeenCalled();

    // With a subscription: subscription check strictly before the video read.
    prisma.userSubscription.findFirst.mockResolvedValue({ expiresAt: PREMIUM_EXPIRY });
    await service.getStreamInfo(MOVIE_ID, 'user-1', Role.USER);
    expect(
      prisma.userSubscription.findFirst.mock.invocationCallOrder.at(-1)!,
    ).toBeLessThan(prisma.video.findFirst.mock.invocationCallOrder[0]);
  });

  /**
   * The ladder as something a client can pin. These pin down the three things
   * a player depends on: every rung is SIGNED (a rendition playlist is fetched
   * by the same cache server, under the same token as the master), the order is
   * decided here rather than by whichever producer wrote the column, and a
   * column that cannot be trusted degrades instead of failing the stream.
   */
  it('signs every rendition playlist and returns it best-first', async () => {
    prisma.video.findFirst.mockResolvedValue({
      ...readyVideo,
      // Ascending, the order the bulk-upload path writes — the response must
      // not echo it.
      renditions: [
        {
          resolution: '240p',
          playlistPath: `videos/${MOVIE_ID}/hls/240p/index.m3u8`,
        },
        {
          resolution: '720p',
          playlistPath: `videos/${MOVIE_ID}/hls/720p/index.m3u8`,
        },
        {
          resolution: '480p',
          playlistPath: `videos/${MOVIE_ID}/hls/480p/index.m3u8`,
        },
      ],
    });

    const result = await service.getStreamInfo(MOVIE_ID, 'admin-1', Role.ADMIN);

    expect(result.qualities).toEqual([
      { label: '720p', url: `signed:videos/${MOVIE_ID}/hls/720p/index.m3u8` },
      { label: '480p', url: `signed:videos/${MOVIE_ID}/hls/480p/index.m3u8` },
      { label: '240p', url: `signed:videos/${MOVIE_ID}/hls/240p/index.m3u8` },
    ]);
    // The master is still the response's own playlistUrl — "Auto" is unchanged.
    expect(result.playlistUrl).toBe(`signed:${MASTER_KEY}`);
    expect(minioService.playbackUrl).not.toHaveBeenCalled();
  });

  it('returns an empty ladder when renditions is null', async () => {
    prisma.video.findFirst.mockResolvedValue({
      ...readyVideo,
      renditions: null,
    });

    const result = await service.getStreamInfo(MOVIE_ID, 'admin-1', Role.ADMIN);

    expect(result.qualities).toEqual([]);
    expect(result.playlistUrl).toBe(`signed:${MASTER_KEY}`);
  });

  it('drops malformed entries instead of emitting a rung with no url', async () => {
    prisma.video.findFirst.mockResolvedValue({
      ...readyVideo,
      renditions: [
        'not-an-object',
        null,
        { resolution: '720p' },
        { playlistPath: `videos/${MOVIE_ID}/hls/480p/index.m3u8` },
        {
          resolution: '',
          playlistPath: `videos/${MOVIE_ID}/hls/360p/index.m3u8`,
        },
        {
          resolution: '240p',
          playlistPath: `videos/${MOVIE_ID}/hls/240p/index.m3u8`,
        },
      ],
    });

    const result = await service.getStreamInfo(MOVIE_ID, 'admin-1', Role.ADMIN);

    expect(result.qualities).toEqual([
      { label: '240p', url: `signed:videos/${MOVIE_ID}/hls/240p/index.m3u8` },
    ]);
  });

  it('drops a rendition whose path cannot be signed rather than failing the stream', async () => {
    const LOCAL_PATH = '/var/tmp/transcode/720p/index.m3u8';
    minioService.signedPlaybackUrl.mockImplementation((key: string) => {
      // What stream-signature.ts really does with a key outside a scope: the
      // transcoder holds a LOCAL ffmpeg output path until the upload rewrites
      // it, and a legacy row can carry one for good.
      if (!key.startsWith('videos/')) throw new Error('StreamKeyNotSignable');
      return `signed:${key}`;
    });
    prisma.video.findFirst.mockResolvedValue({
      ...readyVideo,
      renditions: [
        { resolution: '720p', playlistPath: LOCAL_PATH },
        {
          resolution: '480p',
          playlistPath: `videos/${MOVIE_ID}/hls/480p/index.m3u8`,
        },
      ],
    });

    const result = await service.getStreamInfo(MOVIE_ID, 'admin-1', Role.ADMIN);

    expect(result.qualities).toEqual([
      { label: '480p', url: `signed:videos/${MOVIE_ID}/hls/480p/index.m3u8` },
    ]);
    expect(result.playlistUrl).toBe(`signed:${MASTER_KEY}`);
  });
});

describe('VideosService — getLatestStatusForMovie', () => {
  const MASTER_KEY =
    'videos/f41b5f3d-cadf-40ab-b789-4192ee772a5e/hls/master.m3u8';

  let service: VideosService;
  let prisma: { video: { findFirst: jest.Mock } };
  let minioService: { signedPlaybackUrl: jest.Mock; playbackUrl: jest.Mock };

  beforeEach(async () => {
    prisma = { video: { findFirst: jest.fn() } };
    minioService = {
      signedPlaybackUrl: jest.fn((key: string) => `signed:${key}`),
      playbackUrl: jest.fn((key: string) => `plain:${key}`),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VideosService,
        { provide: PrismaService, useValue: prisma },
        { provide: MinioService, useValue: minioService },
        { provide: TrackingService, useValue: {} },
      ],
    }).compile();

    service = module.get(VideosService);
  });

  it('signs hlsMasterPath', async () => {
    prisma.video.findFirst.mockResolvedValue({
      id: 'video-1',
      status: VideoStatus.READY,
      hlsMasterPath: MASTER_KEY,
      renditions: [],
    });

    const result = await service.getLatestStatusForMovie('movie-1');

    expect(result.hlsMasterPath).toBe(`signed:${MASTER_KEY}`);
    expect(minioService.playbackUrl).not.toHaveBeenCalled();
  });

  it('keeps a null hlsMasterPath null while processing', async () => {
    prisma.video.findFirst.mockResolvedValue({
      id: 'video-1',
      status: VideoStatus.PROCESSING,
      hlsMasterPath: null,
      renditions: null,
    });

    const result = await service.getLatestStatusForMovie('movie-1');

    expect(result.hlsMasterPath).toBeNull();
    expect(minioService.signedPlaybackUrl).not.toHaveBeenCalled();
  });

  it('404s when the movie has no video at all', async () => {
    prisma.video.findFirst.mockResolvedValue(null);

    await expect(service.getLatestStatusForMovie('movie-1')).rejects.toThrow(
      NotFoundException,
    );
  });
});

describe('VideosService — getWatchProgress', () => {
  let service: VideosService;
  let prisma: { watchHistory: { findUnique: jest.Mock } };

  beforeEach(async () => {
    prisma = { watchHistory: { findUnique: jest.fn() } };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VideosService,
        { provide: PrismaService, useValue: prisma },
        { provide: MinioService, useValue: {} },
        { provide: TrackingService, useValue: {} },
      ],
    }).compile();
    service = module.get(VideosService);
  });

  it("returns the caller's own row as { position, progress, updatedAt } from ONE keyed lookup", async () => {
    const updatedAt = new Date('2026-10-07T10:00:00Z');
    prisma.watchHistory.findUnique.mockResolvedValue({
      lastPosition: 1234,
      progress: 41.5,
      updatedAt,
    });

    await expect(
      service.getWatchProgress('user-1', 'movie-1'),
    ).resolves.toEqual({ position: 1234, progress: 41.5, updatedAt });
    expect(prisma.watchHistory.findUnique).toHaveBeenCalledTimes(1);
    expect(prisma.watchHistory.findUnique).toHaveBeenCalledWith({
      where: { userId_movieId: { userId: 'user-1', movieId: 'movie-1' } },
      select: { lastPosition: true, progress: true, updatedAt: true },
    });
  });

  it('returns null when the caller has never watched the title', async () => {
    prisma.watchHistory.findUnique.mockResolvedValue(null);

    await expect(
      service.getWatchProgress('user-1', 'movie-1'),
    ).resolves.toBeNull();
  });
});
