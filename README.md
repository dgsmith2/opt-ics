# opt-ics 🛰️

**opt-ics** (Optimized ICS) is a high-performance calendar middleware service. It solves the "noise" problem in public
calendar subscriptions by providing a programmable proxy layer between raw source data and consumer-facing display
devices.

## Features

- **Deterministic Filtering:** Logic-based exclusion of events (e.g., keyword-based stripping).
- **Edge-Cached:** Uses `stale-while-revalidate` headers via Vercel for instant load times.
- **Privacy-First:** Source URLs are managed via environment variables; endpoints are obfuscated via randomized slugs.
- **Type-Safe:** Built with TypeScript, `node-ical`, and `ical-generator`.

## Architecture

Requests to `/api/calendar/[feed]` are routed to dynamic serverless functions. The service fetches the source feed,
executes the filter map defined for that specific slug, and re-serializes the data into a compliant RFC 5545 stream.

## Configure

For each feed to be modified, define a environment variable in accordance with the format of
`OPTICS_FEED_{slug}_{random}={url}`. The `[feed]` of the request is used to locate the appropriate URL based on it
matching the `{slug}-{random}` portion of the variable name. Further, the `{slug}` value is used to determine which
modification logic to apply to the feed at the URL.
