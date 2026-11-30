# Saved almanac dates

`/api/account/dates` uses the existing `tuvi_customer` session cookie. All responses
are private (`no-store`, `noindex`). No login returns 401. Mutations require an
Origin matching SITE_URL. No external service or payment is involved.

- GET → 200 `{dates: SavedDate[]}`, newest update first, at most 100 entries.
- POST JSON `{date, activity, note}` → 200 `{saved: SavedDate}`. Upserts by the
  signed-in customer + date + activity; repeated saves update the existing note.
- DELETE JSON `{id}` → 200 `{ok:true}`. Only the owner's entry can be deleted;
  missing or another customer's ID returns 404.
- Invalid input / over 100 entries / rate limit / wrong origin → 400 `{error}`.
  Mutations allow 120 requests per customer per hour.

`SavedDate`: `{id,date,activity,note,created,updated}`. Date is a real ISO date in
1900–2100. Activity must be one of the seven ACTIVITY_RULES keys (no `all`). Note
is a string up to 500 characters, stored as plain text. IDs are 24 hex characters.
Notes are private, excluded from analytics and URLs, and erased on account deletion.
Saved entries store the chosen date/work, not a frozen verdict. Reopening uses
the current source/rule version and displays its provenance.

Search is a server-rendered GET page `/xem-ngay/tim-ngay?tu=YYYY-MM-DD&den=YYYY-MM-DD&viec=xuatHanh`.
It allows 1–93 days inclusive, rejects inverted/invalid ranges before calculation,
and orders chronologically without inventing a score. Repeated `ngay` parameters
select up to three distinct comparison dates, even outside the search range.
Search and comparison URLs are shareable; query variants are noindex.


Range shortcuts submit `khoang=7|30|90|nextMonth`. The server resolves today's
Vietnamese date, preserves valid work/comparison selections and redirects to
explicit `tu`/`den` dates so a shared link stays fixed. Lengths include today.
The Vietnamese calendar picker accepts the same real-date and 93-day limits.

Day pages suggest up to three strictly later, wholly recommended dates per
activity in the following 90 days, capped at 2100-12-31. Mixed and unknown dates
are not promoted; the original source reasons remain visible.

Calendar downloads are generated locally in the browser, without a provider API
or upload of account notes. RFC 5545 files use all-day DATE values, stable UIDs,
private classification, transparent availability and CRLF/UTF-8 folding. The
optional display alarm uses an absolute UTC trigger for 09:00 Vietnam time,
1/3/7 days before each chosen date. Notes are excluded unless explicitly selected.
Import and notification behavior depend on the receiving calendar application.
Specification: https://www.rfc-editor.org/rfc/rfc5545
