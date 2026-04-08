export interface FeedConfig {
  feed: string;
  url: string;
}

/**
 * Returns an array of feed configs based on environment variables
 */
export function getFeeds(): FeedConfig[] {
  const feeds: FeedConfig[] = [];

  // loop through all environment variables
  for (const key of Object.keys(process.env)) {
    // identify only those defining feeds
    const match = key.match(/^OPTICS_FEED_(.+)$/);
    if (!match) continue;

    // capture if slug and url are detected
    const feed = match[1];
    const url = process.env[key]!;
    if (feed && url) {
      feeds.push({ feed, url });
    }
  }

  return feeds;
}
