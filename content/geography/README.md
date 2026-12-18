# Nationwide resource directory

Release: 2026-12-08. All 50 states and D.C.; 850 city/town entries.

## Coverage definition

The registry includes incorporated places with 50,000 or more residents in Census Vintage 2025 estimates, New England minor civil divisions above that threshold, all state capitals, and the selected smaller population centers already in the first editorial list. Consolidated-government aliases are merged with their familiar city names. This is not a list of every U.S. municipality or census-designated place.

Population source: https://www.census.gov/data/tables/time-series/demo/popest/2020s-total-cities-and-towns.html

Place identity/coordinates: https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.html

Municipal domain identities: https://get.gov/about/data/ (CISA's municipal-domain registry); existing manually identified official portals were retained. Domains are matched by city, state and government organization; a registered domain is not proof of clinical availability or service quality.

State agencies: https://www.usa.gov/state-governments

## Authored local content

All 850 city records are local-resource guides with an original introduction, at least two locally specific sections, a sourced FAQ and primary-source references reviewed December 8, 2026. All 51 state/D.C. overviews compare actual local service distinctions. The city inventory follows the coverage definition above; it does not include every municipality.

Author city copy in `editorial/<STATE>.json` or a supplementary `<STATE>.<suffix>.json`, keyed by exact registry city name. Supplementary files merge deterministically; duplicate city keys fail the build. Each record requires `intro`, `sections` with heading/text/source URLs, `faqs` with question/answer/source URLs, a labeled `sources` list and `reviewedAt`. The registry retains route, identity and resource provenance; article copy lives in editorial files. State introductions and focus-city references live in `state-editorial.json`.

Run `node scripts/check-editorial.js --complete` before publishing. It compares authored local prose with city/state names masked, checks exact article and paragraph repetition, and measures five-word-shingle Jaccard similarity at 0.70. Shared navigation, disclosures, citations, map controls and directory previews are outside that original-prose comparison. This is an internal duplication check, not a web-wide plagiarism scan or a professional clinical review. Primary service boundaries can change; recheck dated contracts and intake notices before making a time-sensitive trip.

Do not invent shelter endorsements, prices, best-provider rankings, opening hours, addresses or medical coverage rules. Review visible answers and structured data together. General topical and publisher pages are authored in `content/editorial/`; the functional tool interfaces remain in their existing HTML documents.

## Build and validation

`npm run build:site` generates the public `dist/` tree and validates all pages. `npm run build` also checks source syntax and runs the existing tests. Netlify publishes `dist/`; research, implementation documents, tests and server sources are not copied into the public artifact. Netlify Functions remain configured in `netlify/functions`.

Six existing city URLs remain canonical: Austin, Chicago, Denver, Houston, Phoenix and Seattle. Other routes are `/cities/<state>/<city>/` to prevent same-name city collisions. The six legacy source documents mirror their generated resource pages and keep the existing contact form pathway.

The contact form component preserves the existing unchecked consent and confirmed Loop CRM receipt behavior. Its browser client is extracted at build time from the existing form implementation in `assets/script.js`; generated guides do not load the unrelated global promotional banners or welcome overlay. Lucy remains available through the existing widget and dedicated page. No live form submission or paid AI request is part of build testing.

Source data is committed for deterministic offline builds. Update the reviewed date and release/sitemap date only when content changes are actually reviewed. Re-run build, source/route/metadata checks and relevant tests before publishing.
