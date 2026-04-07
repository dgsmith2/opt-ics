import { VercelRequest, VercelResponse } from '@vercel/node';
import ical, { VEvent } from 'node-ical';
import createCalendar from 'ical-generator';
import { getFeeds } from '../../lib/feeds';
import { FILTERS } from './filters';

export function getFilter(slug: string): FilterFn {
  const kind = slug.replace(/-[^-]+$/, '');
  return FILTERS[kind] ?? (() => true);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { slug } = req.query;
  const config = getFeeds().find((f) => f.slug === (slug as string));

  if (!config || !config.url) {
    return res.status(404).send('Feed configuration not found.');
  }

  const filter = getFilter(slug as string);

  try {
    const webEvents = await ical.async.fromURL(config.url);
    const calendar = createCalendar({
      name: config.title,
      timezone: 'America/New_York',
    });

    Object.values(webEvents).forEach((event) => {
      if (event.type === 'VEVENT') {
        const vEvent = event as VEvent;

        if (filter(vEvent)) {
          calendar.createEvent({
            start: vEvent.start,
            end: vEvent.end,
            summary: vEvent.summary,
            description: vEvent.description,
            location: vEvent.location,
            id: vEvent.uid,
          });
        }
      }
    });

    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate');
    return res.status(200).send(calendar.toString());
  } catch (error) {
    console.error(error);
    return res.status(500).send('Error processing calendar feed.');
  }
}
