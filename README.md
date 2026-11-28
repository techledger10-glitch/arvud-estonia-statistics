# Arvud — Estonia in figures

Arvud is a static national statistics site for Estonia. It presents 56 World Bank World Development
Indicators series for Estonia — population, economy, work, living standards and environment — plus
peer series for Latvia, Lithuania, Finland, Sweden and the European Union, across nine pages and a
detail page for every indicator.

[![make.fun bounty](https://make.fun/badge/best-national-statistics-site-20261126-0539.svg)](https://make.fun/bounties/best-national-statistics-site-20261126-0539)
[![make.fun rank](https://make.fun/badge/best-national-statistics-site-20261126-0539/techledger10-glitch/arvud-estonia-statistics/rank.svg)](https://make.fun/bounties/best-national-statistics-site-20261126-0539)
[![make.fun reward](https://make.fun/badge/best-national-statistics-site-20261126-0539/techledger10-glitch/arvud-estonia-statistics/reward.svg)](https://make.fun/bounties/best-national-statistics-site-20261126-0539)

## What the site shows

- **Overview** — the six headline numbers, a population story with ageing and migration cards, and GDP per person against the EU average.
- **Population, Economy, Work, Living, Environment** — tiles and hand-drawn SVG charts for every series in each topic, each with range chips and a table view.
- **Compare** — Estonia against Latvia, Lithuania, Finland, Sweden and the European Union on ten shared indicators, with a multi-line chart, a latest-year ranking and Estonia's gap to the EU.
- **All indicators** — searchable, filterable, sortable catalogue of all 56 series with CSV download.
- **Sources** — retrieval date, compiler and definition for every series, and the honest limits of the data.
- **Indicator pages** — every series as a line or bar chart, changes over 5, 10 and 20 years, the last fifteen readings, a CSV download and related indicators.

Every number is computed in the browser from `app/js/data.js`; nothing is typed into the prose.
The site is plain HTML, CSS and ES modules with no build step and no run-time network request.

## Where the data comes from

All figures were fetched once from the World Bank's World Development Indicators API for country
`EST` and peers `LVA`, `LTU`, `FIN`, `SWE`, `EUU`, for 1995–2025, then rounded and stored
compactly in `app/js/data.js`. The retrieval date is recorded in that file and shown on the site.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

`serve.ts` is a small static server for `app/` on port 8080 (`--port <n>` for another port). It
serves MIME types, confines paths to `app/`, and has no dependencies.

## Fetch the data again

```sh
node scripts/fetch-wdi.mjs
```

The script uses Node's standard-library `fetch`, runs a small pool of requests, prints one line per
series plus a final count, and rewrites `app/js/data.js` with the retrieval date, definitions,
compilers and peer series.

## Verify it

```sh
node scripts/smoke.mjs   # starts serve.ts, drives Chromium through every route and interaction
node scripts/shoot.mjs    # writes the four screenshots listed in shots.json
node main.ts              # writes out/ with app/, screenshots/ and dossier.json
```

## Hand in

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `app/` and `screenshots/` to the output directory and writes `dossier.json` with
the vendored `buildDossier` from `vendor/makefun-frontend.ts`.
