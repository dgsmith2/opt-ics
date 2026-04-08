import { VercelRequest, VercelResponse } from '@vercel/node';
import ical, { VCalendar, VEvent } from 'node-ical';
import createCalendar from 'ical-generator';
import { getFeeds } from '../../lib/feeds';
import { FILTERS } from './filters';

/**
 * Get the filter function for a feed based on the slug
 *
 * @param feed
 */
export function getFilter(feed: string): FilterFn {
  // extract slug
  const slug = feed.replace(/_[^_]+$/, '');

  // return defined filter or the default 'no-op'
  return FILTERS[slug] ?? (() => true);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // get feed from request
  const { feed } = req.query as { feed: string };

  // locate config for the feed
  const config = getFeeds().find((f) => f.feed === feed);
  if (!config || !config.url) {
    return res.status(404).send('Feed configuration not found.');
  }

  // get filter function
  const filter = getFilter(feed);

  try {
    // load original feed
    const response = await ical.async.fromURL(config.url);

    // find calendar
    const original = Object.values(response).find((component) => isVCalendar(component))!;

    // create custom
    const custom = createCalendar({
      timezone: original['WR-TIMEZONE'],
    });

    // add events from original to custom
    Object.values(response).forEach((component) => {
      if (isVEvent(component)) {
        // determine whether to keep it
        if (filter(component)) {
          custom.createEvent({
            start: component.start,
            end: component.end,
            summary: component.summary,
            description: component.description,
            location: component.location,
            id: component.uid,
          });
        }
      }
    });

    // respond with modified feed
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate');
    return res.status(200).send(custom.toString());
  } catch (error) {
    console.error(`Error processing ${feed}:`, error);
    return res.status(500).send('Error processing calendar feed.');
  }
}

function isVCalendar(value: any): value is VCalendar {
  return !!value && value.type === 'VCALENDAR';
}

function isVEvent(value: any): value is VEvent {
  return !!value && value.type === 'VEVENT';
}
