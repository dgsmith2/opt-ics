export interface FeedConfig {
  slug: string;
  url: string;
  title: string;
}

export function getFeeds(): FeedConfig[] {
  const feeds: FeedConfig[] = [];
  for (const key of Object.keys(process.env)) {
    const match = key.match(/^FEED_(.+)_SLUG$/);
    if (!match) continue;
    const id = match[1];
    const slug = process.env[key]!;
    const url = process.env[`FEED_${id}_URL`] ?? '';
    const title = process.env[`FEED_${id}_TITLE`] ?? slug;
    if (slug && url) feeds.push({ slug, url, title });
  }
  return feeds;
}
