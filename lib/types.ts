import { VEvent } from 'node-ical';

export type FilterFn = (event: VEvent) => boolean;
export type UpdateFn = (event: VEvent) => VEvent;
