# Opportunity Engine — MVP

A mobile-first, dark-interface tool for personal market arbitrage and purchasing
intelligence. First category: **used vehicles**. Built to be **deterministic**, **transparent**,
and **honest** — it never invents a market price.

## Run it
Open `index.html` in any browser (or the desktop icon). No build step, no server, no network.
Data persists locally in your browser. Sample data is seeded on first launch and is clearly
flagged as "Sample — not verified".

## The five modules
| Module | What it does |
| --- | --- |
| **Opportunity Scanner** | Add a listing by hand or paste a URL/ad text; on-device extraction with per-field confidence. |
| **Deal Autopsy** | Transparent acquisition-cost math (price, tax, fees, transport, inspection, repairs, financing) vs an independently supplied benchmark — with verdict, confidence, missing-data flags, assumptions, and line-by-line explanations. |
| **Geographic Arbitrage** | Same model across regions: min/avg/max, spread, and the cheapest region. |
| **Market Intelligence** | Every benchmark you supplied, with source and verified status — nothing invented. |
| **Opportunity Tracker** | Persist, filter by status, and compare listings side by side. |

## Project structure
```
opportunity-engine/
├── index.html          # app shell + 5-tab nav + overlay/toast containers
├── styles.css          # dark professional theme (design tokens at the top)
├── app.js              # ALL logic — organized in clearly commented sections:
│                       #   registry → sample data → store → engines → AI layer → renderers
├── icon.svg            # app icon
├── README.md           # this file
├── ARCHITECTURE.md     # module map, layers, determinism + honesty rules, AI interface
└── DATA-MODEL.md       # canonical schema + the exact deterministic formulas
```

`app.js` section map (grep these banners):
- **registry** — category + field definitions (add a new product category here).
- **sample data** — seeded once; flagged `suppliedBy: "sample"`.
- **store** — `localStorage` persistence (`oe_v1`).
- **CostEngine / AnalysisEngine / SpreadEngine** — pure, deterministic math.
- **LocalExtractor / classify** — the swappable AI layer (see `ARCHITECTURE.md §7`).
- **renderers** — one function per module + navigation.

## Guarantees
- **Deterministic finance** — every money number is a pure function of your inputs (formulas in `DATA-MODEL.md §4`).
- **Transparency** — assumptions, missing data, confidence (with reasons), and a line-by-line explanation on every verdict.
- **Honesty** — benchmarks are always user-supplied or sample; the word "verified" only appears when `verified === true`, which the MVP never sets on its own.

## To extend later
- **New category** — add a `Category` + `FieldDef[]` to the registry; the modules render it automatically (`DATA-MODEL.md §8`).
- **Real AI** — implement `extractListing` / `classify` with a real model; nothing else changes (`ARCHITECTURE.md §7`).
- **Real market data** — a user-triggered retrieval step is where `verified: true` would originate; not implemented, on purpose.
