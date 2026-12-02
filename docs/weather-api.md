# Weather beside the Vietnamese almanac

The calendar page has an optional location selector and an independent forecast.
It never changes an almanac assessment. No weather is fetched at build/render
time. After hydration, use a valid saved place on the same device, otherwise
default to Hanoi. Restore the preference before fetching to avoid requesting
Hanoi when another place was saved. No GPS access, account, API key or paid subscription
is required. Only the fixed place ID is stored in browser localStorage.

## Provider and interpretation

Use MET Norway's global Locationforecast 2.0 compact API:
[HOWTO](https://api.met.no/doc/locationforecast/HowTO),
[data model](https://api.met.no/doc/locationforecast/datamodel),
[service terms](https://api.met.no/doc/TermsOfService),
[CC BY 4.0 attribution](https://api.met.no/doc/License).
The upstream was verified with a real request for Hanoi before integration.
Orbit discovery returned UK-specific / intermediary endpoints rather than the
direct global endpoint; the implementation follows MET Norway's primary docs.

Global coverage uses an automatic ECMWF model. Near-term data generally has
hourly steps, becoming six-hourly later. There is no guarantee of complete
coverage or local accuracy. The widget shows dates actually present in the
response, not a promised horizon. Dates older than today or later than today+9
(UTC+7) skip upstream requests and show an availability message.

Keep source `updated_at` separate from retrieval time. Temperatures are Celsius;
wind is converted from m/s to km/h. Temperature ranges are the min/max of the
available sample points, **not** whole-day extremes. Each precipitation amount
belongs to its original next-1-hour or next-6-hour interval; do not sum overlapping
intervals or label amounts as whole-day totals. Missing amounts stay null,
distinct from 0 mm. Do not invent precipitation probabilities: the global
compact source does not provide them. All displayed dates/times use UTC+7,
including intervals ending after midnight.

The 12 fixed representative points are maintained in `lib/weather-locations.ts`,
verified against Wikidata P625 (CC0) on 2026-12-01. Entity IDs are recorded there.
They are places, not a list of current provinces or exact visitor addresses.
No geocoding service is contacted at runtime.

## Public endpoint

GET `/api/weather?location=ha-noi&date=2026-12-02`.
Only `location` and `date` are accepted, each exactly once. A location must match
the fixed allowlist, and date must be real in 1900–2100. Invalid input is 400.
No login or cookies; responses have no-store and noindex headers.

200 ready: `{status:'ready',date,location:{id,name},updatedAt,fetchedAt,
availableFrom,availableUntil,temperatureMinC,temperatureMaxC,slots}`.
Each slot is `{at,temperatureC,windKmh,until,precipitationMm,symbol}`;
at/until are UTC instants; missing until/precipitationMm/symbol are null.

200 unavailable: `{status:'unavailable',date,location,reason,
availableFrom,availableUntil}`, reason `past|future|missing`.
503: `{error}` with a generic Vietnamese message and `Retry-After: 60`.
No upstream headers, credentials, diagnostic body or raw provider JSON is exposed.

The server contacts only the fixed HTTPS MET endpoint, sending representative
coordinates and an identifying User-Agent linked to this site's contact page.
It forwards no visitor IP, cookies, selected calendar date, birth information or
private notes. Cache is per location across all requested dates, bounded by the
12-location allowlist. Coalesce concurrent requests, respect `Expires`, and use
the exact `Last-Modified` in conditional revalidation. A serial queue spaces
upstream requests. Back off 60 seconds after failures, with an application-wide
minimum 15-minute cooldown (or longer Retry-After) on 403/429. No stale fallback
is silently presented as new data. Multiple server instances each have a cache;
share a cache if the deployment is expanded horizontally.

## Checks

`npm run test:weather` tests normalization, units, UTC+7 rollover, unsupported
dates, input validation, request coalescing, expiry/304, throttling, missing
values and privacy. `npm run test:weather:ui` verifies the production widget
with controlled API responses; it does not certify forecast accuracy.
