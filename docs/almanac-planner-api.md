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
