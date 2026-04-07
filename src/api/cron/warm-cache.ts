import { VercelRequest, VercelResponse } from '@vercel/node';
import { getFeeds } from '../../lib/feeds';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // 1. Verify this is a legitimate Vercel Cron request
  // Vercel automatically sends this header with Cron Jobs
  const authHeader = req.headers['authorization'];
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).end('Unauthorized');
  }

  // 2. Discover slugs from structured feed env vars
  const slugs = getFeeds().map((f) => f.slug);

  try {
    // 3. Ping each slug to trigger the 'stale-while-revalidate' logic
    const baseUrl = process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'http://localhost:3000';

    const promises = slugs.map((slug) =>
      fetch(`${baseUrl}/api/calendar/${slug}`, { method: 'HEAD' }),
    );

    await Promise.all(promises);

    return res.status(200).json({ success: true, processed: slugs.length });
  } catch (error) {
    return res.status(500).json({ error: 'Warm-up failed' });
  }
}
