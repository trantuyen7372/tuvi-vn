# Lunar reminders contract

All JSON responses are private/no-store. Mutation and preview requests require the same Origin as the site. No email or calendar-provider calls are made.

`POST /api/almanac/lunar-reminders/preview` accepts `{rule,from,years}`. `from` is an ISO civil date in 1900–2100; `years` is 1, 3 or 5. Returns `{occurrences:[{date,lunarDay,lunarMonth,lunarYear,leap,adjusted}],until}`. Maximum span is five years, clamped at 2100-12-31. Anonymous access is rate limited. Inputs are not stored.

Rule: `{title,kind,day,month,leapPolicy,missingDay}`. Title is 1–100 characters. Kind is `annual`, `first` (monthly day 1), or `full` (monthly day 15). Annual day is 1–30, month 1–12. `leapPolicy` is `regular`, `leap`, or `both`; applies to annual rules only. `missingDay` is `skip` or `last` (use day 29 when day 30 is absent). Monthly rules include leap months. Rules never use Gregorian yearly RRULE.

Authenticated `GET /api/account/lunar-reminders` returns `{customerId,reminders}` scoped to the session customer. `POST` accepts a rule, returns `{reminder}`; optional existing `id` updates that customer's rule only. Maximum 50 rules per customer. `DELETE` accepts `{id}`, returns `{ok:true}` or 404 for missing/other-owner IDs. Writes are rate limited. Guest access returns 401; malformed input 400; foreign Origin 400. Account erasure deletes rules. No analytics payload contains titles, rules or occurrences.

ICS is generated locally from the preview. Events are private all-day Gregorian dates calculated in UTC+7, with stable per-rule/date UIDs. Optional DISPLAY alarms fire at 09:00 Vietnam 1/3/7 days before. Calendar import is required; exporting a file does not activate website or email notifications. Files contain only the selected bounded period and must be regenerated to extend it. Existing imported events are managed in the calendar app, independently of saved website rules.
