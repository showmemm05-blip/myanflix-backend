import { Test, TestingModule } from '@nestjs/testing';
import { Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  SeriesService,
  buildSeriesWhere,
  seriesCastWhere,
  seriesOrderBy,
  seriesSearchOr,
} from './series.service';
import { SeriesSort } from './dto/series-query.dto';
import { DESCRIPTION_REQUIRED_CODE } from '../movies/description-languages';
import { PrismaService } from '../prisma/prisma.service';
import { MinioService } from '../common/storage/minio.service';
import { StorageService } from '../common/storage/storage.service';
import { AuditService } from '../audit/audit.service';
import { TrackingService } from '../tracking/tracking.service';
import {
  AccessType,
  MovieStatus,
  Role,
  SeriesStatus,
} from '../generated/prisma/client';

/** A staff actor for the audit calls — the mocked AuditService records nothing. */
const ACTOR = {
  id: 'admin-1',
  username: 'boss',
  role: Role.ADMIN,
  appRoleId: null,
} as const;

describe('SeriesService', () => {
  let service: SeriesService;
  let prisma: {
    series: {
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      findMany: jest.Mock;
      count: jest.Mock;
      groupBy: jest.Mock;
      aggregate: jest.Mock;
    };
    movie: { groupBy: jest.Mock; findMany: jest.Mock; count: jest.Mock };
    seriesPurchase: { findMany: jest.Mock };
    watchHistory: { findMany: jest.Mock };
    $transaction: jest.Mock;
  };

  let minioService: {
    imageUrl: jest.Mock;
    canonicalImageUrl: jest.Mock;
    keyFromPublicUrl: jest.Mock;
    deleteByPrefix: jest.Mock;
    deleteObject: jest.Mock;
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    // Mirrors the real MinioService.imageUrl(): a URL under our bucket is
    // re-hosted against the current request, anything else passes through.
    minioService = {
      imageUrl: jest.fn((url: string | null | undefined) => {
        if (!url) return url ?? null;
        const match = /\/movies\/(.+)$/.exec(url);
        return match ? `http://current-host:8080/movies/${match[1]}` : url;
      }),
      // What is stored is what was sent; the real canonical form is proven
      // in minio.service.spec.ts.
      canonicalImageUrl: jest.fn((url: string | null) => url),
      // Mirrors the real keyFromPublicUrl(): recovers the object key from a
      // URL under our bucket, null for anything external.
      keyFromPublicUrl: jest.fn((url: string) => {
        const match = /\/movies\/(.+)$/.exec(url);
        return match ? match[1] : null;
      }),
      deleteByPrefix: jest.fn().mockResolvedValue(undefined),
      deleteObject: jest.fn().mockResolvedValue(undefined),
    };

    prisma = {
      series: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        groupBy: jest.fn().mockResolvedValue([]),
        aggregate: jest.fn().mockResolvedValue({
          _min: { releaseYear: null },
          _max: { releaseYear: null },
        }),
      },
      movie: { groupBy: jest.fn(), findMany: jest.fn(), count: jest.fn() },
      seriesPurchase: { findMany: jest.fn() },
      watchHistory: { findMany: jest.fn() },
      $transaction: jest.fn(async (arg: unknown) =>
        typeof arg === 'function'
          ? (arg as (t: unknown) => Promise<unknown>)(undefined)
          : Promise.all(arg as Promise<unknown>[]),
      ),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SeriesService,
        { provide: TrackingService, useValue: {} },
        { provide: PrismaService, useValue: prisma },
        { provide: MinioService, useValue: minioService },
        // The REAL key builder, so the delete assertions below pin the
        // actual storage layout rather than a mock's idea of it. It only
        // reads STORAGE_PATH for LOCAL paths, which deletion never touches.
        StorageService,
        { provide: ConfigService, useValue: { get: () => undefined } },
        {
          provide: AuditService,
          useValue: { record: jest.fn().mockResolvedValue(undefined) },
        },
      ],
    }).compile();

    service = module.get(SeriesService);
  });

  describe('getSeasons', () => {
    it('throws NotFoundException for an unknown series', async () => {
      prisma.series.findUnique.mockResolvedValue(null);
      await expect(service.getSeasons('nope', Role.ADMIN)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('reports distinct season numbers with per-season episode counts, in order', async () => {
      prisma.series.findUnique.mockResolvedValue({ id: 'series-1' });
      prisma.movie.groupBy.mockResolvedValue([
        { seasonNumber: 1, _count: { seasonNumber: 8 } },
        { seasonNumber: 2, _count: { seasonNumber: 3 } },
      ]);

      const result = await service.getSeasons('series-1', Role.ADMIN);

      expect(result).toEqual([
        { seasonNumber: 1, episodeCount: 8 },
        { seasonNumber: 2, episodeCount: 3 },
      ]);
    });
  });

  describe('getEpisodes', () => {
    it('regular users only ever see PUBLISHED episodes — same rule as the movies catalog', async () => {
      prisma.series.findUnique.mockResolvedValue({
        id: 'series-1',
        status: SeriesStatus.PUBLISHED,
      });
      prisma.movie.findMany.mockResolvedValue([]);

      await service.getEpisodes('series-1', Role.USER);

      expect(prisma.movie.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            seriesId: 'series-1',
            status: MovieStatus.PUBLISHED,
          }),
        }),
      );
    });

    it('staff see every episode regardless of status, and can narrow to one season', async () => {
      prisma.series.findUnique.mockResolvedValue({ id: 'series-1' });
      prisma.movie.findMany.mockResolvedValue([]);

      await service.getEpisodes('series-1', Role.ADMIN, 2);

      const where = prisma.movie.findMany.mock.calls[0][0].where;
      expect(where.seriesId).toBe('series-1');
      expect(where.seasonNumber).toBe(2);
      expect(where.status).toBeUndefined();
    });

    it('orders by season then episode — playback order, not upload order', async () => {
      prisma.series.findUnique.mockResolvedValue({ id: 'series-1' });
      prisma.movie.findMany.mockResolvedValue([]);

      await service.getEpisodes('series-1', Role.ADMIN);

      expect(prisma.movie.findMany.mock.calls[0][0].orderBy).toEqual([
        { seasonNumber: 'asc' },
        { episodeNumber: 'asc' },
        { createdAt: 'asc' },
      ]);
    });

    /**
     * MovieResponseDto renders an UNLOADED relation as `[]`, which the admin's
     * edit dialog cannot tell apart from "this episode genuinely has no cast"
     * — so it seeds its form with the empty list and saves it straight back as
     * a deliberate deletion. Forgetting an include here therefore silently
     * wipes an episode's cast and categories on the next unrelated edit, which
     * is exactly what happened before CATALOG_INCLUDE was shared.
     */
    it('loads every relation a movie response carries, so an edit cannot wipe it', async () => {
      prisma.series.findUnique.mockResolvedValue({ id: 'series-1' });
      prisma.movie.findMany.mockResolvedValue([]);

      await service.getEpisodes('series-1', Role.ADMIN);

      expect(prisma.movie.findMany.mock.calls[0][0].include).toMatchObject({
        categories: true,
        actors: true,
      });
    });
  });

  describe('findEpisodesForAdmin', () => {
    /**
     * The companion to getEpisodes' relation test, and the query the bug
     * actually bit: this one was missing BOTH actors and categories, so the
     * Series > Ready to Publish screen handed the edit dialog an episode with
     * neither, and the next save wrote that emptiness back.
     */
    it('loads every relation a movie response carries, so an edit cannot wipe it', async () => {
      prisma.movie.findMany.mockResolvedValue([]);
      prisma.movie.count.mockResolvedValue(0);

      await service.findEpisodesForAdmin({});

      expect(prisma.movie.findMany.mock.calls[0][0].include).toMatchObject({
        categories: true,
        actors: true,
      });
    });

    it('still carries the parent show, which is what the queue lists episodes under', async () => {
      prisma.movie.findMany.mockResolvedValue([]);
      prisma.movie.count.mockResolvedValue(0);

      await service.findEpisodesForAdmin({});

      expect(prisma.movie.findMany.mock.calls[0][0].include.series).toEqual({
        select: { id: true, title: true },
      });
    });

    // H-24: the queue used to load one 100-row page and search only that.
    it('searches the episode title and the show title on the server, count included', async () => {
      prisma.movie.findMany.mockResolvedValue([]);
      prisma.movie.count.mockResolvedValue(0);

      await service.findEpisodesForAdmin({
        search: '  pilot ',
        status: MovieStatus.READY_TO_PUBLISH,
      });

      const expected = {
        seriesId: { not: null },
        status: MovieStatus.READY_TO_PUBLISH,
        OR: [
          { title: { contains: 'pilot', mode: 'insensitive' } },
          { series: { title: { contains: 'pilot', mode: 'insensitive' } } },
        ],
      };
      expect(prisma.movie.findMany.mock.calls[0][0].where).toEqual(expected);
      expect(prisma.movie.count).toHaveBeenCalledWith({ where: expected });
    });

    it('treats a blank search as no search', async () => {
      prisma.movie.findMany.mockResolvedValue([]);
      prisma.movie.count.mockResolvedValue(0);

      await service.findEpisodesForAdmin({ search: '   ' });

      expect(prisma.movie.findMany.mock.calls[0][0].where).toEqual({
        seriesId: { not: null },
      });
    });
  });

  describe('getPlayerEpisodes', () => {
    const episodes = [
      {
        id: 'ep-1',
        title: 'Pilot',
        seasonNumber: 1,
        episodeNumber: 1,
        duration: 42,
        thumbnailUrl: 't1',
        posterUrl: 'p1',
      },
      {
        id: 'ep-2',
        title: 'Episode 2',
        seasonNumber: 1,
        episodeNumber: 2,
        duration: 40,
        thumbnailUrl: 't2',
        posterUrl: 'p2',
      },
      {
        id: 'ep-3',
        title: 'Season Finale',
        seasonNumber: 2,
        episodeNumber: 1,
        duration: 45,
        thumbnailUrl: 't3',
        posterUrl: 'p3',
      },
    ];

    it('throws NotFoundException for an unknown series', async () => {
      prisma.series.findUnique.mockResolvedValue(null);
      await expect(
        service.getPlayerEpisodes('nope', 'user-1', Role.USER),
      ).rejects.toThrow(NotFoundException);
    });

    it('regular users only ever see PUBLISHED episodes — same rule as getEpisodes', async () => {
      prisma.series.findUnique.mockResolvedValue({
        id: 'series-1',
        status: SeriesStatus.PUBLISHED,
      });
      prisma.movie.findMany.mockResolvedValue([]);
      prisma.watchHistory.findMany.mockResolvedValue([]);

      await service.getPlayerEpisodes('series-1', 'user-1', Role.USER);

      expect(prisma.movie.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            seriesId: 'series-1',
            status: MovieStatus.PUBLISHED,
          }),
        }),
      );
    });

    it('groups episodes by season, in season/episode order', async () => {
      prisma.series.findUnique.mockResolvedValue({ id: 'series-1' });
      prisma.movie.findMany.mockResolvedValue(episodes);
      prisma.watchHistory.findMany.mockResolvedValue([]);

      const result = await service.getPlayerEpisodes(
        'series-1',
        'user-1',
        Role.ADMIN,
      );

      expect(result.seasons).toEqual([
        {
          seasonNumber: 1,
          episodes: [
            {
              id: 'ep-1',
              title: 'Pilot',
              episodeNumber: 1,
              duration: 42,
              thumbnailUrl: 't1',
              posterUrl: 'p1',
              watchProgress: null,
            },
            {
              id: 'ep-2',
              title: 'Episode 2',
              episodeNumber: 2,
              duration: 40,
              thumbnailUrl: 't2',
              posterUrl: 'p2',
              watchProgress: null,
            },
          ],
        },
        {
          seasonNumber: 2,
          episodes: [
            {
              id: 'ep-3',
              title: 'Season Finale',
              episodeNumber: 1,
              duration: 45,
              thumbnailUrl: 't3',
              posterUrl: 'p3',
              watchProgress: null,
            },
          ],
        },
      ]);
    });

    it("attaches the caller's own watch progress per episode via one batched query, not one per episode", async () => {
      prisma.series.findUnique.mockResolvedValue({
        id: 'series-1',
        status: SeriesStatus.PUBLISHED,
      });
      prisma.movie.findMany.mockResolvedValue(episodes);
      prisma.watchHistory.findMany.mockResolvedValue([
        { movieId: 'ep-1', progress: 100, lastPosition: 2520 },
        { movieId: 'ep-2', progress: 35, lastPosition: 840 },
      ]);

      const result = await service.getPlayerEpisodes(
        'series-1',
        'user-1',
        Role.USER,
      );

      expect(prisma.watchHistory.findMany).toHaveBeenCalledTimes(1);
      expect(prisma.watchHistory.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            userId: 'user-1',
            movieId: { in: ['ep-1', 'ep-2', 'ep-3'] },
          },
        }),
      );

      const [season1] = result.seasons;
      expect(season1.episodes[0].watchProgress).toEqual({
        progressPercent: 100,
        lastPositionSeconds: 2520,
      });
      expect(season1.episodes[1].watchProgress).toEqual({
        progressPercent: 35,
        lastPositionSeconds: 840,
      });
      expect(result.seasons[1].episodes[0].watchProgress).toBeNull();
    });

    it('skips the watch-history query entirely when the series has no episodes', async () => {
      prisma.series.findUnique.mockResolvedValue({
        id: 'series-1',
        status: SeriesStatus.PUBLISHED,
      });
      prisma.movie.findMany.mockResolvedValue([]);

      const result = await service.getPlayerEpisodes(
        'series-1',
        'user-1',
        Role.USER,
      );

      expect(prisma.watchHistory.findMany).not.toHaveBeenCalled();
      expect(result.seasons).toEqual([]);
    });

    it('skips any episode with no seasonNumber — it cannot be grouped', async () => {
      prisma.series.findUnique.mockResolvedValue({ id: 'series-1' });
      prisma.movie.findMany.mockResolvedValue([
        {
          id: 'ep-orphan',
          title: 'Orphan',
          seasonNumber: null,
          episodeNumber: null,
          duration: 10,
          thumbnailUrl: null,
          posterUrl: null,
        },
        ...episodes,
      ]);
      prisma.watchHistory.findMany.mockResolvedValue([]);

      const result = await service.getPlayerEpisodes(
        'series-1',
        'user-1',
        Role.ADMIN,
      );

      const allIds = result.seasons.flatMap((s) => s.episodes.map((e) => e.id));
      expect(allIds).not.toContain('ep-orphan');
      expect(allIds).toHaveLength(3);
    });
  });

  /**
   * Poster/cover/thumbnail URLs are persisted absolute, baked with whatever
   * host uploaded them, so every read path has to re-derive the host from
   * the current request (MinioService.imageUrl) or the images 404 the
   * moment this machine changes networks.
   */
  describe('persisted image URLs are re-hosted per request', () => {
    const stale = (name: string) =>
      `http://192.168.10.122:8080/movies/images/${name}.jpeg`;
    const fresh = (name: string) =>
      `http://current-host:8080/movies/images/${name}.jpeg`;

    it('re-hosts poster and cover on the series list', async () => {
      prisma.series.findMany.mockResolvedValue([
        {
          id: 'series-1',
          title: 'A Show',
          posterUrl: stale('poster'),
          coverUrl: stale('cover'),
          _count: { episodes: 4 },
        },
      ]);
      prisma.series.count.mockResolvedValue(1);

      const result = await service.findAll({}, Role.ADMIN);

      expect(result.items[0]).toMatchObject({
        id: 'series-1',
        title: 'A Show',
        posterUrl: fresh('poster'),
        coverUrl: fresh('cover'),
        episodeCount: 4,
      });
    });

    it('re-hosts poster and cover on series detail, leaving an external one alone', async () => {
      prisma.series.findUnique.mockResolvedValue({
        id: 'series-1',
        status: SeriesStatus.PUBLISHED,
        posterUrl: stale('poster'),
        coverUrl: 'https://picsum.photos/seed/A%20Show-cover/1280/720',
        categories: [],
      });

      const result = await service.getForViewer(
        'series-1',
        'user-1',
        Role.USER,
      );

      expect(result.posterUrl).toBe(fresh('poster'));
      expect(result.coverUrl).toBe(
        'https://picsum.photos/seed/A%20Show-cover/1280/720',
      );
    });

    it('re-hosts episode thumbnails and posters on the player episode list', async () => {
      prisma.series.findUnique.mockResolvedValue({ id: 'series-1' });
      prisma.movie.findMany.mockResolvedValue([
        {
          id: 'ep-1',
          title: 'Pilot',
          seasonNumber: 1,
          episodeNumber: 1,
          duration: 42,
          thumbnailUrl: stale('thumb'),
          posterUrl: null,
        },
      ]);
      prisma.watchHistory.findMany.mockResolvedValue([]);

      const result = await service.getPlayerEpisodes(
        'series-1',
        'user-1',
        Role.ADMIN,
      );

      expect(result.seasons[0].episodes[0]).toMatchObject({
        thumbnailUrl: fresh('thumb'),
        posterUrl: null,
      });
    });
  });

  describe('getForViewer', () => {
    const series = {
      id: 'series-1',
      accessType: AccessType.SUBSCRIPTION,
      status: SeriesStatus.PUBLISHED,
      categories: [],
      posterUrl: null,
      coverUrl: null,
    };

    it('throws NotFoundException for an unknown series', async () => {
      prisma.series.findUnique.mockResolvedValue(null);
      await expect(
        service.getForViewer('nope', 'user-1', Role.USER),
      ).rejects.toThrow(NotFoundException);
    });

    it('returns the series as-is — access is a global per-user subscription flag, not computed per item', async () => {
      prisma.series.findUnique.mockResolvedValue(series);

      const result = await service.getForViewer(
        'series-1',
        'user-1',
        Role.USER,
      );

      expect(result).toEqual({ ...series, actors: [] });
      expect(prisma.seriesPurchase.findMany).not.toHaveBeenCalled();
    });

    it.each([SeriesStatus.DRAFT, SeriesStatus.UNPUBLISHED])(
      'a %s series does not exist for regular users — same NotFoundException as a bogus id, no leak',
      async (status) => {
        prisma.series.findUnique.mockResolvedValue({ ...series, status });

        await expect(
          service.getForViewer('series-1', 'user-1', Role.USER),
        ).rejects.toThrow(NotFoundException);
      },
    );

    it('staff see a DRAFT series normally', async () => {
      const draft = { ...series, status: SeriesStatus.DRAFT };
      prisma.series.findUnique.mockResolvedValue(draft);

      const result = await service.getForViewer(
        'series-1',
        'admin-1',
        Role.SUPER_ADMIN,
      );

      expect(result).toEqual({ ...draft, actors: [] });
    });
  });

  /**
   * Same trap CATALOG_INCLUDE closes for movies: an unloaded cast renders as
   * `[]`, the admin form seeds itself with that, and the next unrelated save
   * `set`s the empty list back — wiping the cast. So every read that reaches
   * a client must load actors.
   */
  describe('cast is loaded on every series read', () => {
    const stored = {
      id: 'series-1',
      title: 'A Show',
      status: SeriesStatus.PUBLISHED,
      posterUrl: null,
      coverUrl: null,
      categories: [],
      actors: [],
    };

    it('detail loads categories AND actors', async () => {
      prisma.series.findUnique.mockResolvedValue(stored);
      await service.findByIdOrThrow('series-1');
      expect(prisma.series.findUnique.mock.calls[0][0].include).toEqual({
        categories: true,
        actors: true,
      });
    });

    it('list rows load actors alongside the episode count', async () => {
      prisma.series.findMany.mockResolvedValue([]);
      prisma.series.count.mockResolvedValue(0);
      await service.findAll({}, Role.USER);
      expect(prisma.series.findMany.mock.calls[0][0].include).toEqual({
        categories: true,
        actors: true,
        _count: { select: { episodes: true } },
      });
    });

    it("update's audit `before` loads the cast too, or a save would diff it as appearing from nothing", async () => {
      prisma.series.findUnique.mockResolvedValue(stored);
      prisma.series.update.mockResolvedValue(stored);
      await service.update('series-1', { title: 'Renamed' }, ACTOR);
      expect(prisma.series.findUnique.mock.calls[0][0].include).toEqual({
        categories: true,
        actors: true,
      });
    });
  });

  describe('cast on the response — MovieActorRef shape, headshots re-hosted', () => {
    const stale = 'http://192.168.10.122:8080/movies/images/actor/jc.jpeg';
    const fresh = 'http://current-host:8080/movies/images/actor/jc.jpeg';
    const jackie = {
      id: 'actor-1',
      name: 'Jackie Chan',
      imageUrl: stale,
      createdAt: new Date('2026-01-01'),
      updatedAt: new Date('2026-01-02'),
    };

    it('detail trims each actor to { id, name, imageUrl } with the URL re-hosted', async () => {
      prisma.series.findUnique.mockResolvedValue({
        id: 'series-1',
        status: SeriesStatus.PUBLISHED,
        posterUrl: null,
        coverUrl: null,
        categories: [],
        actors: [jackie],
      });

      const result = await service.getForViewer('series-1', 'u', Role.USER);

      expect(result.actors).toEqual([
        { id: 'actor-1', name: 'Jackie Chan', imageUrl: fresh },
      ]);
    });

    it('list rows carry the same trimmed cast', async () => {
      prisma.series.findMany.mockResolvedValue([
        {
          id: 'series-1',
          posterUrl: null,
          coverUrl: null,
          categories: [],
          actors: [jackie],
          _count: { episodes: 1 },
        },
      ]);
      prisma.series.count.mockResolvedValue(1);

      const result = await service.findAll({}, Role.USER);

      expect(result.items[0].actors).toEqual([
        { id: 'actor-1', name: 'Jackie Chan', imageUrl: fresh },
      ]);
      expect(result.items[0].episodeCount).toBe(1);
    });
  });

  describe('create / update — actorIds', () => {
    const row = {
      id: 'series-1',
      title: 'A Show',
      status: SeriesStatus.DRAFT,
      posterUrl: null,
      coverUrl: null,
      categories: [],
      actors: [],
    };
    const base = {
      title: 'A Show',
      description: 'd',
      genre: 'Action',
      language: 'en',
      releaseYear: 2020,
    };

    it('create connects the submitted cast and returns it with the row', async () => {
      prisma.series.create.mockResolvedValue(row);

      await service.create({ ...base, actorIds: ['a1', 'a2'] }, ACTOR);

      const args = prisma.series.create.mock.calls[0][0];
      expect(args.data.actors).toEqual({
        connect: [{ id: 'a1' }, { id: 'a2' }],
      });
      expect(args.data.actorIds).toBeUndefined();
      expect(args.include).toEqual({ categories: true, actors: true });
    });

    it('create without actorIds leaves the relation untouched', async () => {
      prisma.series.create.mockResolvedValue(row);
      await service.create(base, ACTOR);
      expect(prisma.series.create.mock.calls[0][0].data.actors).toBeUndefined();
    });

    it('update SETs the cast — the submitted list is the whole cast', async () => {
      prisma.series.findUnique.mockResolvedValue(row);
      prisma.series.update.mockResolvedValue(row);

      await service.update('series-1', { actorIds: ['a2'] }, ACTOR);

      const args = prisma.series.update.mock.calls[0][0];
      expect(args.data.actors).toEqual({ set: [{ id: 'a2' }] });
      expect(args.data.actorIds).toBeUndefined();
    });

    it('update without actorIds does not touch the cast', async () => {
      prisma.series.findUnique.mockResolvedValue(row);
      prisma.series.update.mockResolvedValue(row);

      await service.update('series-1', { title: 'Renamed' }, ACTOR);

      expect(prisma.series.update.mock.calls[0][0].data.actors).toBeUndefined();
    });
  });

  describe('create / update — the series type (country)', () => {
    const row = {
      id: 'series-1',
      title: 'A Show',
      status: SeriesStatus.DRAFT,
      posterUrl: null,
      coverUrl: null,
      categories: [],
      actors: [],
    };
    const base = {
      title: 'A Show',
      description: 'd',
      genre: 'Drama',
      language: 'Burmese',
      releaseYear: 2024,
    };

    it('create stores the picked type as sent', async () => {
      prisma.series.create.mockResolvedValue(row);
      await service.create({ ...base, country: 'Korean' }, ACTOR);
      expect(prisma.series.create.mock.calls[0][0].data.country).toBe('Korean');
    });

    it('update stores an empty type ("Not set") as null', async () => {
      prisma.series.findUnique.mockResolvedValue(row);
      prisma.series.update.mockResolvedValue(row);
      await service.update('series-1', { country: '' }, ACTOR);
      expect(prisma.series.update.mock.calls[0][0].data.country).toBeNull();
    });

    it('update without a type leaves it alone', async () => {
      prisma.series.findUnique.mockResolvedValue(row);
      prisma.series.update.mockResolvedValue(row);
      await service.update('series-1', { title: 'Renamed' }, ACTOR);
      expect(prisma.series.update.mock.calls[0][0].data).not.toHaveProperty(
        'country',
      );
    });
  });

  /**
   * A series response is the stored row passed through, and guests read it.
   * The TMDB bookkeeping is staff-only (read through the /tmdb routes), so
   * it must be gone from EVERY path that returns a show.
   */
  describe('series responses never carry tmdbId, tmdbFetchedAt or tmdbAuto', () => {
    const linked = {
      id: 'series-1',
      title: 'Stranger Things',
      description: 'A town.',
      descriptionMm: 'မြို့ငယ်လေးတစ်မြို့',
      status: SeriesStatus.PUBLISHED,
      posterUrl: null,
      coverUrl: null,
      tmdbId: 66732,
      tmdbFetchedAt: new Date('2026-11-06T00:00:00.000Z'),
      tmdbAuto: { v: 1, title: 'Stranger Things', releaseYear: 2016 },
      categories: [],
      actors: [],
    };
    const expectNoTmdb = (response: object) => {
      expect(response).not.toHaveProperty('tmdbId');
      expect(response).not.toHaveProperty('tmdbFetchedAt');
      expect(response).not.toHaveProperty('tmdbAuto');
      expect(Object.keys(response).filter((key) => /tmdb/i.test(key))).toEqual(
        [],
      );
      // What a client does read is still there.
      expect(response).toMatchObject({
        id: 'series-1',
        title: 'Stranger Things',
        description: 'A town.',
        descriptionMm: 'မြို့ငယ်လေးတစ်မြို့',
      });
    };

    it('the list (guests, users and staff alike)', async () => {
      prisma.series.findMany.mockResolvedValue([
        { ...linked, _count: { episodes: 8 } },
      ]);
      prisma.series.count.mockResolvedValue(1);

      for (const role of [Role.USER, Role.ADMIN]) {
        const { items } = await service.findAll({}, role);
        expectNoTmdb(items[0]);
        expect(items[0].episodeCount).toBe(8);
      }
    });

    it('the relevance-sorted list', async () => {
      prisma.series.count.mockResolvedValueOnce(1).mockResolvedValueOnce(0);
      prisma.series.findMany.mockResolvedValue([
        { ...linked, _count: { episodes: 8 } },
      ]);

      const { items } = await service.findAll(
        { search: 'stranger', sort: SeriesSort.RELEVANCE },
        Role.USER,
      );

      expectNoTmdb(items[0]);
    });

    it('the detail a viewer opens, and the one staff open', async () => {
      prisma.series.findUnique.mockResolvedValue(linked);

      expectNoTmdb(
        await service.getForViewer('series-1', undefined, Role.USER),
      );
      expectNoTmdb(await service.findByIdOrThrow('series-1'));
    });

    it('the row create returns', async () => {
      prisma.series.create.mockResolvedValue(linked);

      expectNoTmdb(
        await service.create(
          {
            title: 'Stranger Things',
            description: 'A town.',
            genre: 'Drama',
            language: 'English',
            releaseYear: 2016,
          },
          ACTOR,
        ),
      );
    });

    it('the row update returns', async () => {
      prisma.series.findUnique.mockResolvedValue(linked);
      prisma.series.update.mockResolvedValue(linked);

      expectNoTmdb(
        await service.update('series-1', { title: 'Stranger Things' }, ACTOR),
      );
    });

    it('the row publish / unpublish returns', async () => {
      prisma.series.findUnique.mockResolvedValue({
        ...linked,
        status: SeriesStatus.DRAFT,
      });
      prisma.series.update.mockResolvedValue(linked);

      expectNoTmdb(
        await service.updateStatus('series-1', SeriesStatus.PUBLISHED, ACTOR),
      );
    });

    it('never changes the stored row it was given', async () => {
      const row = { ...linked };
      prisma.series.findUnique.mockResolvedValue(row);

      await service.findByIdOrThrow('series-1');

      expect(row.tmdbId).toBe(66732);
      expect(row.tmdbAuto).toEqual(linked.tmdbAuto);
    });
  });

  describe('create / update — the description in each language', () => {
    const row = {
      id: 'series-1',
      title: 'A Show',
      description: 'A town.',
      descriptionMm: null as string | null,
      status: SeriesStatus.DRAFT,
      posterUrl: null,
      coverUrl: null,
      categories: [],
      actors: [],
    };
    const base = {
      title: 'A Show',
      genre: 'Drama',
      language: 'English',
      releaseYear: 2016,
    };
    const createData = () =>
      prisma.series.create.mock.calls[0][0].data as Record<string, unknown>;
    const updateData = () =>
      prisma.series.update.mock.calls[0][0].data as Record<string, unknown>;

    beforeEach(() => {
      prisma.series.create.mockResolvedValue(row);
      prisma.series.update.mockResolvedValue(row);
    });

    it('create stores both texts as sent, and a Burmese-only show is allowed', async () => {
      await service.create(
        { ...base, description: 'A town.', descriptionMm: 'မြို့ငယ်လေး' },
        ACTOR,
      );
      expect(createData()).toMatchObject({
        description: 'A town.',
        descriptionMm: 'မြို့ငယ်လေး',
      });

      prisma.series.create.mockClear();
      await service.create(
        { ...base, description: '', descriptionMm: 'မြို့ငယ်လေး' },
        ACTOR,
      );
      expect(createData()).toMatchObject({
        description: '',
        descriptionMm: 'မြို့ငယ်လေး',
      });
    });

    it.each(['', '   '])(
      'create stores a blank Burmese description (%p) as NULL, so the clients fall back to English',
      async (descriptionMm) => {
        await service.create(
          { ...base, description: 'A town.', descriptionMm },
          ACTOR,
        );
        expect(createData().descriptionMm).toBeNull();
      },
    );

    it('create without a Burmese description leaves the column to its default', async () => {
      await service.create({ ...base, description: 'A town.' }, ACTOR);
      expect(createData()).not.toHaveProperty('descriptionMm');
    });

    it.each([
      ['neither given', { description: '' }],
      ['both blank', { description: ' ', descriptionMm: '  ' }],
    ])(
      'create refuses a show with no description in either language (%s) and writes nothing',
      async (_why, descriptions) => {
        await expect(
          service.create({ ...base, ...descriptions }, ACTOR),
        ).rejects.toMatchObject({
          code: DESCRIPTION_REQUIRED_CODE,
          status: 400,
        });
        expect(prisma.series.create).not.toHaveBeenCalled();
      },
    );

    it('update stores a blanked Burmese description as NULL', async () => {
      prisma.series.findUnique.mockResolvedValue({
        ...row,
        descriptionMm: 'မြို့ငယ်လေး',
      });

      await service.update('series-1', { descriptionMm: '' }, ACTOR);

      expect(updateData().descriptionMm).toBeNull();
    });

    it('update lets the English text be blanked while a Burmese one stays, or arrives in the same save', async () => {
      prisma.series.findUnique.mockResolvedValue({
        ...row,
        descriptionMm: 'မြို့ငယ်လေး',
      });
      await service.update('series-1', { description: '' }, ACTOR);
      expect(updateData()).toMatchObject({ description: '' });
      expect(updateData()).not.toHaveProperty('descriptionMm');

      prisma.series.update.mockClear();
      prisma.series.findUnique.mockResolvedValue(row);
      await service.update(
        'series-1',
        { description: '', descriptionMm: 'မြို့ငယ်လေး' },
        ACTOR,
      );
      expect(updateData()).toMatchObject({
        description: '',
        descriptionMm: 'မြို့ငယ်လေး',
      });
    });

    it.each([
      [
        'blanking the only description',
        { description: 'A town.', descriptionMm: null },
        { description: '' },
      ],
      [
        'blanking the Burmese text of a Burmese-only show',
        { description: '', descriptionMm: 'မြို့ငယ်လေး' },
        { descriptionMm: ' ' },
      ],
      [
        'blanking both at once',
        { description: 'A town.', descriptionMm: 'မြို့ငယ်လေး' },
        { description: '', descriptionMm: '' },
      ],
    ])(
      'update refuses %s — a show keeps a description in at least one language — and writes nothing',
      async (_why, stored, change) => {
        prisma.series.findUnique.mockResolvedValue({ ...row, ...stored });

        await expect(
          service.update('series-1', change, ACTOR),
        ).rejects.toMatchObject({
          code: DESCRIPTION_REQUIRED_CODE,
          status: 400,
        });
        expect(prisma.series.update).not.toHaveBeenCalled();
      },
    );

    it('update never refuses a save that touches neither description — a show created from TMDB may have none yet', async () => {
      prisma.series.findUnique.mockResolvedValue({
        ...row,
        description: '',
        descriptionMm: null,
      });

      await service.update('series-1', { genre: 'Sci-Fi' }, ACTOR);

      expect(updateData()).toMatchObject({ genre: 'Sci-Fi' });
      expect(updateData()).not.toHaveProperty('description');
      expect(updateData()).not.toHaveProperty('descriptionMm');
    });
  });

  describe('update — a TMDB picture that leaves a show is deleted', () => {
    const TMDB_POSTER =
      'images/series/tmdb-0b5e7c1a-3d2f-4e8a-9b6c-1f2e3d4c5b6a.jpg';
    const TMDB_COVER =
      'images/series/tmdb-1f2e3d4c-3d2f-4e8a-9b6c-0b5e7c1a5b6a.jpg';
    const STAFF_POSTER =
      'images/series/7c1a0b5e-3d2f-4e8a-9b6c-1f2e3d4c5b6a.jpg';
    const NEW_POSTER = 'images/series/2e3d4c5b-3d2f-4e8a-9b6c-0b5e7c1a1f6a.jpg';
    const at = (key: string, host = 'cdn.example') =>
      `https://${host}/movies/${key}`;

    const stored = {
      id: 'series-1',
      title: 'Stranger Things',
      description: 'A town.',
      descriptionMm: null,
      status: SeriesStatus.DRAFT,
      posterUrl: at(TMDB_POSTER),
      coverUrl: at(TMDB_COVER),
      categories: [],
      actors: [],
    };

    beforeEach(() => {
      prisma.series.findUnique.mockResolvedValue(stored);
    });

    it('deletes the TMDB poster a staff upload replaced — after the row is written — and keeps the banner', async () => {
      prisma.series.update.mockResolvedValue({
        ...stored,
        posterUrl: at(NEW_POSTER),
      });

      await service.update('series-1', { posterUrl: at(NEW_POSTER) }, ACTOR);

      expect(minioService.deleteObject).toHaveBeenCalledTimes(1);
      expect(minioService.deleteObject).toHaveBeenCalledWith(TMDB_POSTER);
      expect(prisma.series.update.mock.invocationCallOrder[0]).toBeLessThan(
        minioService.deleteObject.mock.invocationCallOrder[0],
      );
    });

    it('leaves a replaced STAFF picture alone — only TMDB pictures are cleaned up', async () => {
      prisma.series.findUnique.mockResolvedValue({
        ...stored,
        posterUrl: at(STAFF_POSTER),
      });
      prisma.series.update.mockResolvedValue({
        ...stored,
        posterUrl: at(NEW_POSTER),
      });

      await service.update('series-1', { posterUrl: at(NEW_POSTER) }, ACTOR);

      expect(minioService.deleteObject).not.toHaveBeenCalled();
    });

    it('deletes nothing when the form echoes the same pictures back, even under another host', async () => {
      prisma.series.update.mockResolvedValue({
        ...stored,
        posterUrl: at(TMDB_POSTER, 'localhost:8080'),
        coverUrl: at(TMDB_COVER, 'localhost:8080'),
      });

      await service.update(
        'series-1',
        {
          title: 'Stranger Things',
          posterUrl: at(TMDB_POSTER, 'localhost:8080'),
          coverUrl: at(TMDB_COVER, 'localhost:8080'),
        },
        ACTOR,
      );

      expect(minioService.deleteObject).not.toHaveBeenCalled();
    });

    it('a delete that fails is logged and the save still succeeds', async () => {
      const warn = jest
        .spyOn(Logger.prototype, 'warn')
        .mockImplementation(() => undefined);
      minioService.deleteObject.mockRejectedValue(new Error('storage is down'));
      prisma.series.update.mockResolvedValue({
        ...stored,
        posterUrl: at(NEW_POSTER),
      });

      await expect(
        service.update('series-1', { posterUrl: at(NEW_POSTER) }, ACTOR),
      ).resolves.toMatchObject({ id: 'series-1' });

      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining(
          `Failed to delete the replaced TMDB image ${TMDB_POSTER} of series series-1`,
        ),
      );
      warn.mockRestore();
    });

    it('publishing a show never deletes its pictures', async () => {
      prisma.series.update.mockResolvedValue({
        ...stored,
        status: SeriesStatus.PUBLISHED,
      });

      await service.updateStatus('series-1', SeriesStatus.PUBLISHED, ACTOR);

      expect(minioService.deleteObject).not.toHaveBeenCalled();
    });
  });

  describe('findAll — series-level visibility', () => {
    beforeEach(() => {
      prisma.series.findMany.mockResolvedValue([]);
      prisma.series.count.mockResolvedValue(0);
    });

    const whereUsed = () =>
      prisma.series.findMany.mock.calls[0][0].where as Record<string, unknown>;

    it('forces status=PUBLISHED for regular users', async () => {
      await service.findAll({}, Role.USER);
      expect(whereUsed().status).toBe(SeriesStatus.PUBLISHED);
    });

    it('ignores (does not honor) a status filter passed by a regular user', async () => {
      await service.findAll({ status: SeriesStatus.DRAFT }, Role.USER);
      expect(whereUsed().status).toBe(SeriesStatus.PUBLISHED);
    });

    it('staff see every status by default', async () => {
      await service.findAll({}, Role.ADMIN);
      expect(whereUsed().status).toBeUndefined();
    });

    it('staff can narrow to one status', async () => {
      await service.findAll(
        { status: SeriesStatus.UNPUBLISHED },
        Role.SUPER_ADMIN,
      );
      expect(whereUsed().status).toBe(SeriesStatus.UNPUBLISHED);
    });
  });

  describe('findAll — canonical filter params & sort subset', () => {
    beforeEach(() => {
      prisma.series.findMany.mockResolvedValue([]);
      prisma.series.count.mockResolvedValue(0);
    });

    const findManyArgs = () =>
      prisma.series.findMany.mock.calls[0][0] as Record<string, unknown>;

    it('defaults to recentlyAdded with a deterministic id tiebreak', async () => {
      await service.findAll({}, Role.USER);
      expect(findManyArgs().orderBy).toEqual([
        { createdAt: 'desc' },
        { id: 'desc' },
      ]);
    });

    it.each([
      [
        SeriesSort.NEWEST,
        [{ releaseYear: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
      ],
      [
        SeriesSort.OLDEST,
        [{ releaseYear: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
      ],
      [SeriesSort.TITLE, [{ title: 'asc' }, { id: 'asc' }]],
    ] as const)('maps sort %s', async (sort, expected) => {
      await service.findAll({ sort }, Role.USER);
      expect(findManyArgs().orderBy).toEqual(expected);
    });

    it('search ORs title+description (either language) on plain sorts', async () => {
      await service.findAll({ search: 'thrones' }, Role.USER);
      const where = findManyArgs().where as { OR: unknown };
      expect(where.OR).toEqual([
        { title: { contains: 'thrones', mode: 'insensitive' } },
        { description: { contains: 'thrones', mode: 'insensitive' } },
        { descriptionMm: { contains: 'thrones', mode: 'insensitive' } },
      ]);
      // The count runs over the same predicate, so the total includes a
      // show found only by its Burmese description.
      expect(prisma.series.count.mock.calls[0][0].where.OR).toEqual(where.OR);
    });

    it('relevance without a term falls back to the default sort', async () => {
      await service.findAll({ sort: SeriesSort.RELEVANCE }, Role.USER);
      expect(findManyArgs().orderBy).toEqual([
        { createdAt: 'desc' },
        { id: 'desc' },
      ]);
    });

    it('relevance with a term takes the two-tier path: total = count1 + count2, tiers disjoint', async () => {
      prisma.series.count.mockResolvedValueOnce(2).mockResolvedValueOnce(1);
      prisma.series.findMany.mockResolvedValue([]);

      const result = await service.findAll(
        { search: 'thrones', sort: SeriesSort.RELEVANCE },
        Role.USER,
      );

      expect(result.total).toBe(3);
      const titleCond = { title: { contains: 'thrones', mode: 'insensitive' } };
      const [tier1Call, tier2Call] = prisma.series.count.mock.calls;
      expect(tier1Call[0].where.AND).toContainEqual(titleCond);
      expect(tier2Call[0].where.AND).toContainEqual({ NOT: titleCond });
      // Tier 2 is a description match in either language.
      expect(tier2Call[0].where.AND).toContainEqual({
        OR: [
          { description: { contains: 'thrones', mode: 'insensitive' } },
          { descriptionMm: { contains: 'thrones', mode: 'insensitive' } },
        ],
      });
    });

    it('search (top-level OR) and actorIds (under AND) compose instead of overwriting each other', async () => {
      await service.findAll({ search: 'thrones', actorIds: ['a1'] }, Role.USER);
      const where = findManyArgs().where as {
        OR: unknown[];
        AND: unknown[];
      };
      expect(where.OR).toEqual(seriesSearchOr('thrones'));
      expect(where.AND).toEqual([seriesCastWhere(['a1'])]);
    });

    it('USER forcing to PUBLISHED survives every new param', async () => {
      await service.findAll(
        {
          status: SeriesStatus.DRAFT,
          genres: ['Drama'],
          languages: ['Burmese', 'English'],
          yearFrom: 2000,
          yearTo: 2020,
          actorIds: ['a1'],
          search: 'a',
        },
        Role.USER,
      );
      const where = findManyArgs().where as Record<string, unknown>;
      expect(where.status).toBe(SeriesStatus.PUBLISHED);
    });
  });

  describe('getFacets', () => {
    beforeEach(() => {
      prisma.series.groupBy.mockImplementation(({ by }: { by: string[] }) =>
        Promise.resolve(
          by[0] === 'genre'
            ? [
                { genre: 'Drama', _count: 1 },
                { genre: 'Action', _count: 2 },
              ]
            : by[0] === 'country'
              ? [{ country: 'Myanmar', _count: 3 }]
              : [{ language: 'Burmese', _count: 3 }],
        ),
      );
      prisma.series.aggregate.mockResolvedValue({
        _min: { releaseYear: 2015 },
        _max: { releaseYear: 2026 },
      });
    });

    it('reports genres/languages/years over PUBLISHED series, count-desc', async () => {
      const facets = await service.getFacets();

      expect(facets).toEqual({
        genres: [
          { value: 'Action', count: 2 },
          { value: 'Drama', count: 1 },
        ],
        languages: [{ value: 'Burmese', count: 3 }],
        countries: [{ value: 'Myanmar', count: 3 }],
        years: { min: 2015, max: 2026 },
      });
      for (const call of prisma.series.groupBy.mock.calls) {
        expect(call[0].where).toEqual({ status: SeriesStatus.PUBLISHED });
      }
    });

    it('caches for 60s — a second call within the TTL never hits prisma again', async () => {
      await service.getFacets();
      const calls = prisma.series.groupBy.mock.calls.length;

      await service.getFacets();

      expect(prisma.series.groupBy.mock.calls.length).toBe(calls);
    });
  });

  describe('updateStatus', () => {
    it('throws NotFoundException for an unknown series', async () => {
      prisma.series.findUnique.mockResolvedValue(null);
      await expect(
        service.updateStatus('nope', SeriesStatus.PUBLISHED, ACTOR),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.series.update).not.toHaveBeenCalled();
    });

    it('updates only the status and returns the admin shape (categories included)', async () => {
      prisma.series.findUnique.mockResolvedValue({
        id: 'series-1',
        status: SeriesStatus.DRAFT,
        posterUrl: null,
        coverUrl: null,
        categories: [],
      });
      prisma.series.update.mockResolvedValue({
        id: 'series-1',
        title: 'A Show',
        status: SeriesStatus.PUBLISHED,
        posterUrl: null,
        coverUrl: null,
        categories: [],
      });

      const result = await service.updateStatus(
        'series-1',
        SeriesStatus.PUBLISHED,
        ACTOR,
      );

      expect(prisma.series.update).toHaveBeenCalledWith({
        where: { id: 'series-1' },
        data: { status: SeriesStatus.PUBLISHED },
        include: { categories: true, actors: true },
      });
      expect(result.status).toBe(SeriesStatus.PUBLISHED);
    });
  });

  describe('remove', () => {
    // Episode artwork is uploaded with purpose=movie (an episode IS a Movie
    // row); the series' own poster/cover go to images/series/.
    const img = (name: string, purpose = 'series') =>
      `http://192.168.10.122:8080/movies/images/${purpose}/${name}.jpeg`;

    const makeSeries = (episodes: unknown[]) => ({
      id: 'series-1',
      title: 'A Show',
      posterUrl: img('series-poster'),
      coverUrl: img('series-cover'),
      episodes,
    });

    const episode = (id: string, overrides: Record<string, unknown> = {}) => ({
      id,
      posterUrl: null,
      coverUrl: null,
      thumbnailUrl: null,
      videos: [],
      ...overrides,
    });

    beforeEach(() => {
      prisma.series.delete.mockResolvedValue({});
      // Shared-asset guard default: nothing else references any image key.
      prisma.movie.count.mockResolvedValue(0);
      prisma.series.count.mockResolvedValue(0);
    });

    it('throws NotFoundException for an unknown series and deletes nothing', async () => {
      prisma.series.findUnique.mockResolvedValue(null);

      await expect(service.remove('nope', ACTOR)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.series.delete).not.toHaveBeenCalled();
      expect(minioService.deleteByPrefix).not.toHaveBeenCalled();
      expect(minioService.deleteObject).not.toHaveBeenCalled();
    });

    it('deletes the series row (Cascade takes the episodes) and reports the episode count', async () => {
      prisma.series.findUnique.mockResolvedValue(
        makeSeries([episode('ep-1'), episode('ep-2')]),
      );

      const result = await service.remove('series-1', ACTOR);

      expect(prisma.series.delete).toHaveBeenCalledWith({
        where: { id: 'series-1' },
      });
      expect(result).toEqual({
        deletedEpisodes: 2,
        storageCleanup: 'complete',
        failedObjects: [],
      });
    });

    it("cleans MinIO per episode's TWO id-keyed prefixes plus every episode and series image key", async () => {
      prisma.series.findUnique.mockResolvedValue(
        makeSeries([
          episode('ep-1', {
            posterUrl: img('ep1-poster', 'movie'),
            thumbnailUrl: img('ep1-thumb', 'movie'),
          }),
          episode('ep-2'),
        ]),
      );

      await service.remove('series-1', ACTOR);

      expect(minioService.deleteByPrefix).toHaveBeenCalledWith('videos/ep-1/');
      expect(minioService.deleteByPrefix).toHaveBeenCalledWith(
        'subtitles/ep-1/',
      );
      expect(minioService.deleteByPrefix).toHaveBeenCalledWith('videos/ep-2/');
      expect(minioService.deleteByPrefix).toHaveBeenCalledWith(
        'subtitles/ep-2/',
      );
      const deletedKeys = minioService.deleteObject.mock.calls.map((c) => c[0]);
      expect(deletedKeys).toEqual(
        expect.arrayContaining([
          'images/movie/ep1-poster.jpeg',
          'images/movie/ep1-thumb.jpeg',
          'images/series/series-poster.jpeg',
          'images/series/series-cover.jpeg',
        ]),
      );
    });

    it('sweeps every subtitle source through the episode prefix, never object by object', async () => {
      prisma.series.findUnique.mockResolvedValue(
        makeSeries([
          episode('ep-1', {
            videos: [
              {
                subtitles: [
                  { objectKey: 'subtitles/ep-1/sub-1.vtt' }, // single upload
                  { objectKey: 'subtitles/ep-1/en.srt' }, // bulk bundle
                ],
              },
            ],
          }),
        ]),
      );

      await service.remove('series-1', ACTOR);

      expect(minioService.deleteByPrefix).toHaveBeenCalledWith(
        'subtitles/ep-1/',
      );
      // Both flows write under the same movie-keyed prefix now, so no
      // subtitle is ever deleted individually and there is nothing to
      // de-duplicate against the videos/ prefix.
      const deletedKeys = minioService.deleteObject.mock.calls.map((c) => c[0]);
      expect(deletedKeys).not.toContain('subtitles/ep-1/sub-1.vtt');
      expect(deletedKeys).not.toContain('subtitles/ep-1/en.srt');
    });

    it('skips an image key another surviving row still references — the shared-asset guard', async () => {
      prisma.series.findUnique.mockResolvedValue(makeSeries([episode('ep-1')]));
      // Another movie still references the series poster key.
      prisma.movie.count.mockImplementation(
        ({
          where,
        }: {
          where: { OR: { posterUrl?: { contains: string } }[] };
        }) =>
          Promise.resolve(
            where.OR[0].posterUrl?.contains ===
              'images/series/series-poster.jpeg'
              ? 1
              : 0,
          ),
      );

      const result = await service.remove('series-1', ACTOR);

      const deletedKeys = minioService.deleteObject.mock.calls.map((c) => c[0]);
      expect(deletedKeys).not.toContain('images/series/series-poster.jpeg');
      expect(deletedKeys).toContain('images/series/series-cover.jpeg');
      // A skipped shared key is not a failure.
      expect(result.storageCleanup).toBe('complete');
    });

    it('a MinIO failure yields storageCleanup partial with the failed keys, is logged, and never rolls back the DB delete', async () => {
      prisma.series.findUnique.mockResolvedValue(
        makeSeries([episode('ep-1'), episode('ep-2')]),
      );
      minioService.deleteByPrefix.mockImplementation((prefix: string) =>
        prefix === 'videos/ep-1/'
          ? Promise.reject(new Error('minio down'))
          : Promise.resolve(),
      );
      minioService.deleteObject.mockImplementation((key: string) =>
        key === 'images/series/series-cover.jpeg'
          ? Promise.reject(new Error('minio down'))
          : Promise.resolve(),
      );
      const errorSpy = jest
        .spyOn(service['logger'], 'error')
        .mockImplementation(() => undefined);

      const result = await service.remove('series-1', ACTOR);

      expect(prisma.series.delete).toHaveBeenCalledWith({
        where: { id: 'series-1' },
      });
      expect(result.deletedEpisodes).toBe(2);
      expect(result.storageCleanup).toBe('partial');
      expect(result.failedObjects).toEqual(
        expect.arrayContaining([
          'videos/ep-1/',
          'images/series/series-cover.jpeg',
        ]),
      );
      expect(result.failedObjects).toHaveLength(2);
      expect(errorSpy).toHaveBeenCalledWith(
        expect.stringContaining('videos/ep-1/'),
      );
    });
  });

  /**
   * The series-level gate: seasons, episodes and player-episodes of a
   * non-PUBLISHED series are 404 for regular users (indistinguishable from
   * a nonexistent series) while staff keep full access for management.
   */
  describe('series-level gating of seasons/episodes', () => {
    const draft = {
      id: 'series-1',
      status: SeriesStatus.DRAFT,
      posterUrl: null,
      coverUrl: null,
      categories: [],
    };

    it('getSeasons: 404 for USER on a non-PUBLISHED series', async () => {
      prisma.series.findUnique.mockResolvedValue(draft);
      await expect(service.getSeasons('series-1', Role.USER)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.movie.groupBy).not.toHaveBeenCalled();
    });

    it('getSeasons: staff still list seasons of a DRAFT series', async () => {
      prisma.series.findUnique.mockResolvedValue(draft);
      prisma.movie.groupBy.mockResolvedValue([]);
      await expect(service.getSeasons('series-1', Role.ADMIN)).resolves.toEqual(
        [],
      );
    });

    it('getEpisodes: 404 for USER on a non-PUBLISHED series', async () => {
      prisma.series.findUnique.mockResolvedValue({
        ...draft,
        status: SeriesStatus.UNPUBLISHED,
      });
      await expect(service.getEpisodes('series-1', Role.USER)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.movie.findMany).not.toHaveBeenCalled();
    });

    it('getEpisodes: staff still list episodes of an UNPUBLISHED series', async () => {
      prisma.series.findUnique.mockResolvedValue({
        ...draft,
        status: SeriesStatus.UNPUBLISHED,
      });
      prisma.movie.findMany.mockResolvedValue([]);
      await expect(
        service.getEpisodes('series-1', Role.ADMIN),
      ).resolves.toEqual([]);
    });

    it('getPlayerEpisodes: 404 for USER on a non-PUBLISHED series', async () => {
      prisma.series.findUnique.mockResolvedValue(draft);
      await expect(
        service.getPlayerEpisodes('series-1', 'user-1', Role.USER),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.movie.findMany).not.toHaveBeenCalled();
    });

    it('getPlayerEpisodes: staff still get the grouped list for a DRAFT series', async () => {
      prisma.series.findUnique.mockResolvedValue(draft);
      prisma.movie.findMany.mockResolvedValue([]);
      const result = await service.getPlayerEpisodes(
        'series-1',
        'admin-1',
        Role.SUPER_ADMIN,
      );
      expect(result.seasons).toEqual([]);
    });

    /**
     * The gate only needs the show's status, so it must not load the series
     * with its categories and cast (and re-host every image) three times per
     * series page view.
     */
    it.each([
      ['getSeasons', () => service.getSeasons('series-1', Role.USER)],
      ['getEpisodes', () => service.getEpisodes('series-1', Role.USER)],
      [
        'getPlayerEpisodes',
        () => service.getPlayerEpisodes('series-1', 'user-1', Role.USER),
      ],
    ])('%s: the gate reads only the status', async (_name, call) => {
      prisma.series.findUnique.mockResolvedValue({
        status: SeriesStatus.PUBLISHED,
      });
      prisma.movie.groupBy.mockResolvedValue([]);
      prisma.movie.findMany.mockResolvedValue([]);

      await call();

      expect(prisma.series.findUnique).toHaveBeenCalledTimes(1);
      expect(prisma.series.findUnique).toHaveBeenCalledWith({
        where: { id: 'series-1' },
        select: { status: true },
      });
      expect(minioService.imageUrl).not.toHaveBeenCalled();
    });

    it.each([Role.USER, Role.ADMIN])(
      'an unknown series is the same 404 for %s',
      async (role) => {
        prisma.series.findUnique.mockResolvedValue(null);
        await expect(
          service.getPlayerEpisodes('nope', 'user-1', role),
        ).rejects.toThrow('Series not found');
        await expect(service.getEpisodes('nope', role)).rejects.toThrow(
          'Series not found',
        );
        expect(prisma.movie.findMany).not.toHaveBeenCalled();
      },
    );
  });

  describe('findAll — categoryId and ids narrow, never widen', () => {
    beforeEach(() => {
      prisma.series.findMany.mockResolvedValue([]);
      prisma.series.count.mockResolvedValue(0);
    });

    it('a USER asking for a category still gets PUBLISHED series only', async () => {
      const categoryId = '11111111-1111-4111-8111-111111111111';
      await service.findAll({ categoryId }, Role.USER);

      const where = prisma.series.findMany.mock.calls[0][0].where;
      expect(where.categories).toEqual({ some: { id: categoryId } });
      expect(where.status).toBe(SeriesStatus.PUBLISHED);
      expect(prisma.series.count.mock.calls[0][0].where).toEqual(where);
    });

    it('a USER asking for ids (incl. an unpublished one) still gets PUBLISHED only', async () => {
      const ids = [
        '22222222-2222-4222-8222-222222222222',
        '33333333-3333-4333-8333-333333333333',
      ];
      await service.findAll({ ids, status: SeriesStatus.DRAFT }, Role.USER);

      const where = prisma.series.findMany.mock.calls[0][0].where;
      expect(where.id).toEqual({ in: ids });
      // The DRAFT the caller asked for is ignored; the database never
      // returns an unpublished id to a viewer.
      expect(where.status).toBe(SeriesStatus.PUBLISHED);
    });
  });
});

/** The pure series where-builder — the movie builder's subset, same rules. */
describe('buildSeriesWhere', () => {
  it('single genre keeps equals-insensitive; 2+ use exact in', () => {
    expect(buildSeriesWhere({ genres: ['drama'] }, Role.USER).genre).toEqual({
      equals: 'drama',
      mode: 'insensitive',
    });
    expect(
      buildSeriesWhere({ genres: ['Drama', 'Action'] }, Role.USER).genre,
    ).toEqual({ in: ['Drama', 'Action'] });
  });

  it('swapped year bounds are normalized', () => {
    expect(
      buildSeriesWhere({ yearFrom: 2020, yearTo: 2000 }, Role.USER).releaseYear,
    ).toEqual({ gte: 2000, lte: 2020 });
  });

  it('USER is forced to PUBLISHED; staff keep their status filter', () => {
    expect(
      buildSeriesWhere({ status: SeriesStatus.DRAFT }, Role.USER).status,
    ).toBe(SeriesStatus.PUBLISHED);
    expect(
      buildSeriesWhere({ status: SeriesStatus.DRAFT }, Role.ADMIN).status,
    ).toBe(SeriesStatus.DRAFT);
  });

  it('never includes the search term — the caller applies it (OR vs relevance tiers)', () => {
    const where = buildSeriesWhere({ search: 'thrones' }, Role.USER);
    expect(where.OR).toBeUndefined();
    // One branch per searched column: title, description, Burmese description.
    expect(seriesSearchOr('thrones')).toEqual([
      { title: { contains: 'thrones', mode: 'insensitive' } },
      { description: { contains: 'thrones', mode: 'insensitive' } },
      { descriptionMm: { contains: 'thrones', mode: 'insensitive' } },
    ]);
  });

  it('actorIds: show-level OR episode-level credit, placed under AND so the search OR can coexist', () => {
    const where = buildSeriesWhere({ actorIds: ['a1', 'a2'] }, Role.USER);

    expect(where.OR).toBeUndefined();
    expect(where.AND).toEqual([
      {
        OR: [
          { actors: { some: { id: { in: ['a1', 'a2'] } } } },
          {
            episodes: {
              some: { actors: { some: { id: { in: ['a1', 'a2'] } } } },
            },
          },
        ],
      },
    ]);
    // The other facets stay top-level (AND across facets).
    expect(where.status).toBe(SeriesStatus.PUBLISHED);
  });

  it('an empty actorIds list adds nothing', () => {
    expect(buildSeriesWhere({ actorIds: [] }, Role.USER).AND).toBeUndefined();
  });

  it('categoryId filters by category and keeps the USER-only PUBLISHED rule', () => {
    expect(buildSeriesWhere({ categoryId: 'c1' }, Role.USER)).toEqual({
      categories: { some: { id: 'c1' } },
      status: SeriesStatus.PUBLISHED,
    });
    // Staff keep their full view (no forced status), still narrowed.
    expect(buildSeriesWhere({ categoryId: 'c1' }, Role.ADMIN)).toEqual({
      categories: { some: { id: 'c1' } },
    });
  });

  it('ids narrows to those series and keeps the USER-only PUBLISHED rule', () => {
    expect(buildSeriesWhere({ ids: ['s1', 's2'] }, Role.USER)).toEqual({
      id: { in: ['s1', 's2'] },
      status: SeriesStatus.PUBLISHED,
    });
  });

  it('an empty ids list adds nothing', () => {
    expect(buildSeriesWhere({ ids: [] }, Role.USER).id).toBeUndefined();
  });
});

describe('seriesOrderBy', () => {
  it('every chain ends in id for deterministic pagination', () => {
    for (const sort of [
      SeriesSort.RECENTLY_ADDED,
      SeriesSort.NEWEST,
      SeriesSort.OLDEST,
      SeriesSort.TITLE,
    ] as const) {
      const chain = seriesOrderBy(sort);
      expect(Object.keys(chain[chain.length - 1])).toEqual(['id']);
    }
  });
});
