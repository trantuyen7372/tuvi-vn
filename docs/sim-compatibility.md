# Sim hợp tuổi

Public tool: `/sim-hop-tuoi`. The browser-only form uses `lib/sim-compatibility.ts`.
No API, AI call, saved record, phone lookup, authentication or paid service is
involved. The server renders only the page, date bounds and explanatory material.
Do not move input values into search parameters, server actions, analytics,
localStorage or sessionStorage. Keep the form disabled until hydration so a
native submission cannot leak input when JavaScript is absent.

## Input and year boundary

Accept domestic mobile-shaped numbers `0[35789]` plus eight digits (ten total).
Accept +84/0084/84 followed by nine digits, with common spaces, dots, hyphens
and parentheses. Normalize all to domestic form before counting digits.
Reject letters, landlines, obsolete eleven-digit numbers and foreign formats;
after normalization, validate country VN, isValid() and MOBILE using pinned
libphonenumber-js/mobile metadata. This checks metadata patterns, not actual
allocation, subscriber identity, current carrier or service status. Metadata may
be permissive or lag changes; update the pinned package deliberately and review
the reference fixtures. Never infer a live subscriber from a successful check.

The user enters a lunar birth year, or a civil birth date in day/month/year.
For civil dates, lazily load the existing UTC+7 Vietnamese calendar **in the
browser**, then use its lunar year. Year changes at Tet, not January 1 or
Li Chun. Do not infer year from Gregorian year alone. Birth dates are 1900
through today; lunar-year input is 1899 through the current lunar year.

The 60-pillar Vietnamese table was moved unchanged from `lib/almanac.ts` to
`lib/nap-am.ts`. Almanac keeps its old export so existing consumers continue
working. The SIM form imports the lightweight table, not the full almanac engine.

## Explicit interpretation, not a luck score

Ha Do grouping: 1/6 Water, 2/7 Fire, 3/8 Wood, 4/9 Metal, 5 Earth.
The classical figure has 10, not the modern digit 0. This tool leaves 0
unassigned. Zero still counts as even and contributes zero to digit totals.
The domestic leading zero is a dialing prefix. Only the nine following digits enter the score.

Count occurrences per element. Only if one group has the unique greatest
count, describe its relationship to the birth-year element. In a tie, retain
all tied groups without choosing an arbitrary representative. This use of
counts is a disclosed modern display convention of the site, not a formula
claimed to come from classical texts. Never label the count a scientific
compatibility percentage, whole-SIM destiny or a reason to buy/replace a SIM.

Keep all five directional cases: same element, digit element generates birth,
digit element controls birth, birth generates digit element, birth controls
digit element. Do not collapse the latter two into positive support. Show
the full distribution and explain each relationship, including minority groups.

The dominant-element comment remains descriptive and separate from the score.
`sum(digits) % 10` is still only a descriptive statistic; it adds no score.
A remainder of zero remains zero, not ten points.
This version does not calculate Ba Zi, favorable elements, palace numbers or
I Ching hexagrams. No predictive accuracy is established.

## Disclosed 100-point comparison rubric

The site rubric ha-do-90-10-v2 evaluates the nine digits after the domestic dialing prefix. The relationship to the birth element is the main criterion. Each digit receives 10 points for support, 8 for the same element, 4 for outgoing generation, 2 for controlled, 0 for opposing and 5 for an unassigned zero. These add up to at most 90.

Balance adds at most 10 because it is a property of the number alone. Take the smaller of the even and odd counts. Counts of 0, 1, 2, 3 and 4 earn 0, 3, 5, 8 and 10 points respectively. All weights and thresholds are site conventions.

The main result heading and closing conclusion both follow the total score:
>=80 “Mức phù hợp cao”, 60–79 “Mức phù hợp khá”, 40–59 “Mức phù hợp trung bình”,
below 40 “Mức phù hợp thấp”. These are explicitly site-defined reference labels.
The old dominant-element verdict remains a separate observation and never
overrides the total-score conclusion. Show actual favorable contributions and
cautions together, including opposing digits in a high-scoring result and
neutral-heavy numbers. Do not hide mixed evidence to fit the label.

For lunar year 1989, 0916161616 earns 80 + 10 = 90, 0999999999 earns 0, and 0912345678 earns 46 + 10 = 56.

SIM_METHOD_SOURCES records each source with its scope and limits. The page
explicitly attributes the zero policy, dominant counts, weights and score bands
to the website, not to classical texts or the calendar library.

Primary cultural references are linked on the page: *Tam Mệnh Thông Hội*,
volume 1 (Ha Do/nạp âm), and *Ngũ Hành Đại Nghĩa*, volume 2 (element cycles).
These texts do not specify modern phone-number scoring. Calendar source and
limits are the same as `/doi-ngay-am-duong`.

## Checks

`buildSimReading` creates a local, deterministic explanation of the existing
analysis. It does not change the versioned score. Show the birth-year/nạp-âm
basis, favorable and opposing counts, every non-empty element group with its
actual digit frequencies and contribution, dominant/tied-group caveat, parity
imbalance, neutral zeros and the separate digit sum. Zero-heavy numbers must not
be described as mostly favorable merely because they earn neutral points.
Do not infer a missing element, personality, future events or a need to buy a SIM.

`npm run test:sim`: phone-format equivalence/rejection, directional relationships,
year-cycle/Tet fixtures, ties, zero policy, counters, masking and personalized
explanations across all five relationships, zero-heavy numbers and birth changes.
`npm run test:sim:ui`: browser calculation, local Tet conversion, validation,
clearing, no private data in requests/URL/storage, and responsive navigation.
`npm run test:almanac` verifies the shared-table extraction did not change calendar
behavior. `npm run test:seo` checks page metadata, sitemap and reachability.

## Reproducible reference set

`scripts/fixtures/sim-reference.json` contains synthetic inputs and manually
worked score expectations: 25 directional element relationships, 7 birth years,
13 score examples across all five birth elements, 5 calendar boundary cases,
4 NASA new-moon instants, 9 accepted representations and 4 rejected prefixes.
The score examples validate only our disclosed rubric, not the effect of SIMs.

`npm run test:sim` runs both unit checks and the reference set. Run just the
references with `npm run test:sim:reference`; the report is written under
`outputs/sim/reference-report.json` with installed library versions and sources.
Neither this report nor the fixtures use real submitted data or live HTTP calls.

The 2030-02-02 case guards against replacing UTC+7 with the library's default
Chinese lunar year. The 2026-02-10 case guards against taking a Bát Tự year
at Lập Xuân when the selected method needs the lunar year at Tết. NASA instants
check new-moon dates, not the whole calendar or the phone score.

Bát Tự remains a separate future feature. Require birth date/time and an explicit
timezone/location policy, audit solar-term and late-Zi-hour boundaries, and
review the chosen interpretive rules before exposing its conclusions. Unknown
birth hours must not be silently filled. Counting missing elements alone does
not establish dụng thần. Do not add Bát Tự points to this score without a
separately documented method and version.
