import { posix } from 'node:path';

export const FREE_MASTER_FILENAME = 'master-480p.m3u8';
export const FREE_QUALITY_HEIGHT = 480;
export const MOVIE_RENDITIONS = ['240p', '360p', '480p', '720p', '1080p'] as const;

export function isFreeMovieRendition(resolution: string): boolean {
  return MOVIE_RENDITIONS.some(
    (tier) => tier === resolution && parseInt(tier, 10) <= FREE_QUALITY_HEIGHT,
  );
}

export function freeMovieMasterKey(masterKey: string): string {
  return posix.join(posix.dirname(masterKey), FREE_MASTER_FILENAME);
}

/** Keep the uploaded master’s variant attributes and relative media groups. */
export function buildFreeMovieMaster(master: string): string | null {
  const lines = master.replace(/\r\n?/g, '\n').split('\n');
  if (lines[0]?.trim() !== '#EXTM3U') return null;

  const headers = ['#EXTM3U'];
  const variants: string[] = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith('#EXT-X-STREAM-INF:')) {
      const uri = lines[i + 1]?.trim().replace(/^\.\//, '');
      const match = /^(\d+p)\/index\.m3u8$/.exec(uri ?? '');
      if (uri && match && isFreeMovieRendition(match[1])) variants.push(line, uri);
      continue;
    }
    if (/^#EXT-X-(VERSION:|INDEPENDENT-SEGMENTS$|START:)/.test(line)) {
      headers.push(line);
      continue;
    }
    if (line.startsWith('#EXT-X-MEDIA:')) {
      const hasUri = /(?:[:,])\s*URI=/.test(line);
      const uri = /(?:[:,])\s*URI="([^"]+)"/.exec(line)?.[1];
      if (!hasUri || /^(?:\.\/)?(?:subs|audio)\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\.m3u8$/.test(uri ?? '')) {
        headers.push(line);
      }
    }
  }
  return variants.length ? [...headers, ...variants, ''].join('\n') : null;
}
