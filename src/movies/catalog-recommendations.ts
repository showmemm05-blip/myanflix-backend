import { Prisma } from '../generated/prisma/client';
import type { PrismaService } from '../prisma/prisma.service';

export const recommendationSelect = {
  id: true,
  title: true,
  country: true,
  language: true,
  genre: true,
  categories: { select: { id: true } },
} satisfies Prisma.MovieSelect & Prisma.SeriesSelect;

export async function recentSearchTerms(prisma: PrismaService, userId: string) {
  const searches = await prisma.searchQuery.findMany({
    where: { userId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: 60,
    select: { normalizedTerm: true },
  });
  return [
    ...new Set(searches.map(({ normalizedTerm }) => normalizedTerm)),
  ].slice(0, 12);
}

// Both catalogues use the same scoring rules. Category membership is the only
// different join. Use a fixed SQL fragment, never a supplied table name.
export function recommendationScore(kind: 'movie' | 'series') {
  const relation =
    kind === 'movie'
      ? Prisma.sql`"_CategoryToMovie"`
      : Prisma.sql`"_CategoryToSeries"`;
  return Prisma.sql`(
    COALESCE((weights -> 'countries' ->> LOWER(BTRIM(candidate.country)))::double precision, 0)
    + COALESCE((weights -> 'languages' ->> LOWER(BTRIM(candidate.language)))::double precision, 0)
    + COALESCE((weights -> 'genres' ->> LOWER(BTRIM(candidate.genre)))::double precision, 0)
    + COALESCE((weights -> 'titles' ->> candidate.id)::double precision, 0)
    + CASE WHEN weights -> 'categories' <> '{}'::jsonb THEN COALESCE((
        SELECT MAX((weights -> 'categories' ->> LOWER(relation."A"))::double precision)
        FROM ${relation} AS relation
        WHERE relation."B" = candidate.id
      ), 0) ELSE 0 END
  )`;
}
