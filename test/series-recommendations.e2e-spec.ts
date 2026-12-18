import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

type Page = { items: { id: string; episodeCount: number }[]; total: number };

describe('Series recommendations (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const viewers = [randomUUID(), randomUUID()];
  const tokens: string[] = [];
  const shows: string[] = Array.from({ length: 22 }, () => randomUUID());
  const episodes = shows.map(() => randomUUID());
  const secondEpisode = randomUUID();
  const url = '/api/series/recommendations';
  const api = () => request(app.getHttpServer());

  beforeAll(async () => {
    const fixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = fixture.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
    prisma = app.get(PrismaService);
    for (const id of viewers) {
      await prisma.user.create({
        data: {
          id,
          username: 'series_' + id.slice(0, 8),
          password: 'unused',
          role: 'USER',
          status: 'ACTIVE',
        },
      });
      tokens.push(
        'Bearer ' +
          (await app.get(JwtService).signAsync(
            { sub: id },
            {
              secret: app.get(ConfigService).get<string>('JWT_SECRET'),
              expiresIn: '15m',
            },
          )),
      );
    }
    await prisma.series.createMany({
      data: shows.map((id, index) => ({
        id,
        title: 'Series ' + id,
        genre: 'Drama',
        description: 'Fixture',
        releaseYear: 2026,
        country: index < 2 ? 'Korea' : 'Myanmar',
        language: index < 2 ? 'ko' : 'Burmese',
        createdAt: new Date(2026, 0, index + 1),
        status: index === 20 ? ('DRAFT' as const) : ('PUBLISHED' as const),
      })),
    });
    const base = {
      genre: 'Drama',
      description: 'Test',
      language: 'English',
      duration: 100,
      releaseYear: 2026,
      status: 'PUBLISHED' as const,
      seasonNumber: 1,
    };
    await prisma.movie.createMany({
      data: [
        ...shows.map((seriesId, i) => ({
          ...base,
          id: episodes[i],
          title: 'Episode ' + i,
          seriesId,
          episodeNumber: 1,
          status: i === 21 ? ('DRAFT' as const) : base.status,
        })),
        {
          ...base,
          id: secondEpisode,
          title: 'Episode two',
          seriesId: shows[1],
          episodeNumber: 2,
        },
        {
          ...base,
          id: randomUUID(),
          title: 'Unpublished',
          seriesId: shows[1],
          episodeNumber: 3,
          status: 'DRAFT',
        },
      ],
    });
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.searchQuery.deleteMany({
        where: { userId: { in: viewers } },
      });
      await prisma.movie.deleteMany({ where: { seriesId: { in: shows } } });
      await prisma.series.deleteMany({ where: { id: { in: shows } } });
      await prisma.user.deleteMany({ where: { id: { in: viewers } } });
    }
    await app.close();
  });

  async function feed(viewer: number, page = 1, limit = 100) {
    const res = await api()
      .get(url)
      .query({ page, limit })
      .set('Authorization', tokens[viewer])
      .expect(200)
      .expect('Cache-Control', 'private, no-store');
    const data = (res.body as { data: Page }).data;
    expect(JSON.stringify(data)).not.toMatch(
      /tmdb|normalizedTerm|userId|lastPosition/i,
    );
    return data;
  }

  it('rejects unauthenticated requests and attempts to choose another viewer', async () => {
    await api().get(url).expect(401);
    await api()
      .get(url)
      .query({ userId: viewers[1] })
      .set('Authorization', tokens[0])
      .expect(400);
  });

  it('uses only the viewer’s searches, skips previews and preserves the movies route', async () => {
    for (const params of [
      { searchContext: 'preview' },
      { searchContext: 'combined' },
      { page: 2 },
      {},
    ]) {
      await api()
        .get('/api/series')
        .query({ search: 'Korean series', ...params })
        .set('Authorization', tokens[0])
        .expect(200);
    }
    // Search logging runs asynchronously after the catalogue read.
    const where = { userId: viewers[0] };
    for (
      let i = 0;
      i < 50 && !(await prisma.searchQuery.count({ where }));
      i++
    ) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    expect(await prisma.searchQuery.count({ where })).toBe(1);
    const result = await feed(0);
    const own = result.items.filter(({ id }) => shows.includes(id));
    expect(own).toHaveLength(20);
    expect(own[0]).toMatchObject({ id: shows[1], episodeCount: 2 });
    expect(own[1].id).toBe(shows[0]);
    expect((await feed(1)).items.find(({ id }) => shows.includes(id))?.id).toBe(
      shows[19],
    );
    await api()
      .get('/api/movies/recommendations')
      .set('Authorization', tokens[0])
      .expect(200);
  });

  it('groups multiple episodes, ranks similar shows first and keeps all watched shows on the last pages', async () => {
    const progress = (id: string, percent: number, position: number) =>
      api()
        .patch('/api/videos/' + id + '/watch-progress')
        .set('Authorization', tokens[1])
        .send({ progress: percent, lastPosition: position })
        .expect(200);
    await progress(episodes[0], 0, 0);
    await progress(episodes[1], 0, 3);
    const started = (await feed(1)).items.filter(({ id }) =>
      shows.includes(id),
    );
    expect(started.at(-1)?.id).toBe(shows[1]);
    expect(started[0].id).toBe(shows[0]);
    await progress(secondEpisode, 60, 60);
    const initial = (await feed(1)).items.filter(({ id }) =>
      shows.includes(id),
    );
    expect(initial).toHaveLength(20);
    expect(initial[0].id).toBe(shows[0]);
    expect(initial.at(-1)?.id).toBe(shows[1]);

    await prisma.watchHistory.createMany({
      data: episodes.slice(2, 19).map((movieId) => ({
        movieId,
        userId: viewers[1],
        progress: 10,
      })),
    });
    const ids: string[] = [];
    for (let page = 1; ; page++) {
      const data = await feed(1, page, 7);
      ids.push(...data.items.map(({ id }) => id));
      if (page * 7 >= data.total) break;
    }
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(ids.slice(-18))).toEqual(new Set(shows.slice(1, 19)));
  });
});
