import { buildFreeMovieMaster, freeMovieMasterKey } from './free-movie-playlist';

const variant = (label: string, uri = `${label}/index.m3u8`) =>
  `#EXT-X-STREAM-INF:BANDWIDTH=1200000,SUBTITLES="subs"\n${uri}`;

describe('buildFreeMovieMaster', () => {
  it('keeps the low ladder, bandwidth attributes and relative subtitle groups', () => {
    const subtitles =
      '#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="subs",URI="subs/english.m3u8"';
    const master = [
      '#EXTM3U',
      '#EXT-X-VERSION:3',
      subtitles,
      variant('1080p'),
      variant('720p'),
      variant('480p', './480p/index.m3u8'),
      variant('360p'),
    ].join('\r\n');

    expect(buildFreeMovieMaster(master)).toBe([
      '#EXTM3U',
      '#EXT-X-VERSION:3',
      subtitles,
      variant('480p'),
      variant('360p'),
      '',
    ].join('\n'));
  });

  it('fails closed for an HD-only title or foreign and ambiguous variant paths', () => {
    const source = [
      '#EXTM3U',
      variant('720p'),
      variant('480p', '../480p/index.m3u8'),
      variant('480p', 'https://other/480p/index.m3u8'),
      variant('480p', '480p/index.m3u8?next=1080p'),
    ].join('\n');
    expect(buildFreeMovieMaster(source)).toBeNull();
  });

  it('keeps the capped playlist within the current replacement package', () => {
    expect(freeMovieMasterKey('videos/id/hls/v-deadcafe/master.m3u8')).toBe(
      'videos/id/hls/v-deadcafe/master-480p.m3u8',
    );
  });
});
