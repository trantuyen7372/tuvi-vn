# cnlunar: reference for offline audits

Unmodified upstream snapshot from <https://github.com/OPN48/cnlunar>.
The exact commit, retrieval date and SHA-256 of every upstream file are in
`provenance.json`. The MIT license is included in `LICENSE`.

Used only by `scripts/cnlunar-reference.py`, through an isolated Python 3
process. No Python package installation or network access is required to run an
audit. The website never imports or executes this code. The wrapper checks file
hashes before executing the reference; do not silently update this snapshot.

Its calendar is Chinese/Hong Kong. A matching civil date does not establish
matching lunar dates or solar-month context in Vietnam. See
`docs/almanac-source-audit.md` for comparison policy and the adoption decision.
