import { FilterFn, UpdateFn } from '../../lib/types';
import { RRule } from 'rrule';

export const FILTERS: Record<string, FilterFn> = {
  anchor: (event) => {
    return !!event.rrule || new Date(event.start).getDay() === 3;
  },
  lax: (event) => {
    return !event.summary.startsWith('JV');
  },
};

export const UPDATERS: Record<string, UpdateFn> = {
  anchor: (event) => {
    event.summary = 'Recycling';

    const options = event.rrule?.options;

    if (options) {
      event.rrule = new RRule({
        ...options,
        byweekday: [RRule.WE],
      });
    }

    return event;
  },
};
