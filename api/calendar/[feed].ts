import { VercelRequest, VercelResponse } from '@vercel/node';
import ical, { VCalendar, VEvent } from 'node-ical';
import createCalendar, {
  ICalEventClass,
  ICalEventStatus,
  ICalEventTransparency,
} from 'ical-generator';
import { getFeeds } from '../../lib/feeds';
import { FilterFn, UpdateFn } from '../../lib/types';
import { FILTERS, UPDATERS } from '../../lib/modifiers';

/**
 * Get the modifier functions for a feed based on its slug
 *
 * @param feed
 */
export function getModifiers(feed: string): { filter: FilterFn; update: UpdateFn } {
  // extract slug
  const slug = feed.replace(/_[^_]+$/, '');

  // defined filter or the default to include
  const filter = FILTERS[slug] ?? (() => true);

  // defined update or the default identity
  const update = UPDATERS[slug] ?? ((item) => item);

  return { filter, update };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // get feed from request
  const { feed } = req.query as { feed: string };

  // locate config for the feed
  const config = getFeeds().find((f) => f.feed === feed);
  if (!config || !config.url) {
    return res.status(404).send('Feed configuration not found.');
  }

  // get filter and update functions
  const { filter, update } = getModifiers(feed);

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
          // make changes
          const updated = update(component);

          // add to calendar
          custom.createEvent({
            id: updated.uid,
            sequence: updated.sequence ? Number(updated.sequence) : undefined,
            start: updated.start,
            end: updated.end,
            recurrenceId: updated.recurrenceid,
            stamp: updated.dtstamp,
            allDay: updated.datetype === 'date',
            summary: updated.summary,
            location: updated.location,
            description: updated.description,
            status: updated.status as ICalEventStatus,
            url: updated.url,
            transparency: updated.transparency as ICalEventTransparency,
            created: updated.created,
            lastModified: updated.lastmodified,
            class: updated.class as ICalEventClass,
            repeating: updated.rrule,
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
