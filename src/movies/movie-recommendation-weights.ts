import type { MovieFacets } from './movies.service';

const FACET_WEIGHTS = { countries: 4, languages: 3, genres: 2, categories: 1 };
const SEARCH_FACETS = ['countries', 'languages', 'genres'] as const;

type Facet = keyof typeof FACET_WEIGHTS;
type MovieSignal = {
  id: string;
  country: string | null;
  language: string;
  genre: string;
  categories: { id: string }[];
};

const COUNTRY_ALIASES: Record<string, string[]> = {
  korean: ['korea', 'south korea', 'ကိုရီးယား'],
  japanese: ['japan', 'ဂျပန်'],
  chinese: ['china', 'တရုတ်'],
  thai: ['thailand', 'ထိုင်း'],
  indian: ['india', 'အိန္ဒိယ'],
  myanmar: ['burma', 'burmese', 'မြန်မာ'],
};

const LANGUAGE_NAMES: Record<string, string> = {
  ko: 'korean',
  ja: 'japanese',
  zh: 'chinese',
  th: 'thai',
  hi: 'hindi',
  my: 'myanmar',
  en: 'english',
};

function searchable(value: string) {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();
}

export function buildRecommendationWeights(
  watches: readonly { progress: number; movie: MovieSignal }[],
  searchTerms: readonly string[],
  searchMovies: readonly (MovieSignal & { title: string })[],
  facets?: Pick<MovieFacets, 'countries' | 'languages' | 'genres'>,
) {
  const weights = {
    countries: new Map<string, number>(),
    languages: new Map<string, number>(),
    genres: new Map<string, number>(),
    categories: new Map<string, number>(),
    titles: new Map<string, number>(),
  };

  const add = (facet: Facet, value: string | null, weight: number) => {
    const key = value?.trim().toLowerCase();
    if (!key || key === 'other') return;
    const scores = weights[facet];
    scores.set(key, (scores.get(key) ?? 0) + weight * FACET_WEIGHTS[facet]);
  };

  const addMovie = (movie: MovieSignal, weight: number) => {
    add('countries', movie.country, weight);
    add('languages', movie.language, weight);
    add('genres', movie.genre, weight);
    for (const category of movie.categories)
      add('categories', category.id, weight);
  };

  watches.forEach(({ movie, progress }, index) => {
    const engagement = Math.max(0, Math.min(100, progress)) / 100;
    addMovie(movie, (1.5 + engagement) / (1 + index * 0.18));
  });

  const termRanks = new Map(searchTerms.map((term, index) => [term, index]));
  for (const movie of searchMovies) {
    const index = termRanks.get(movie.title.toLowerCase());
    if (index === undefined) continue;
    const weight = 1 / (1 + index * 0.25);
    addMovie(movie, weight);
    weights.titles.set(movie.id, 3 * weight);
  }

  const normalizedTerms = searchTerms.map(searchable);
  for (const facet of SEARCH_FACETS) {
    for (const { value } of facets?.[facet] ?? []) {
      const key = searchable(value);
      const languageName =
        facet === 'languages' ? LANGUAGE_NAMES[key.split(' ')[0]] : undefined;
      const name = languageName ?? key;
      const aliases = Object.entries(COUNTRY_ALIASES).find(
        ([country, synonyms]) => country === name || synonyms.includes(name),
      );
      const phrases = [
        key,
        name,
        ...(aliases ? [aliases[0], ...aliases[1]] : []),
      ].filter((phrase) => phrase.length > 2);
      const index = normalizedTerms.findIndex((term) =>
        phrases.some((phrase) =>
          /[\u1000-\u109f]/.test(phrase)
            ? term.includes(phrase)
            : ` ${term} `.includes(` ${phrase} `),
        ),
      );
      if (index >= 0) add(facet, value, 1.8 / (1 + index * 0.25));
    }
  }

  return Object.fromEntries(
    Object.entries(weights).map(([facet, scores]) => [
      facet,
      Object.fromEntries(scores),
    ]),
  );
}
