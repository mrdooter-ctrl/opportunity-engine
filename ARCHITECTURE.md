# Opportunity Engine — Architecture

A mobile-first, single-page application for personal market arbitrage and purchasing
intelligence. First category: **used vehicles**. Core promise: **deterministic finance,
transparent reasoning, and no invented market data.**

---

## 1. Goals and non-goals

**Goals**
- Manual + paste/URL entry of listings (price, mileage, location, …).
- Transparent acquisition-cost math with a line-by-line explanation.
- Compare acquisition cost against an **independently supplied** benchmark.
- Show assumptions, confidence, and missing data on every verdict.
- Persist opportunities and compare listings side by side.
- Work offline with sample data and manual input.

**Non-goals (deliberately excluded for the MVP)**
- Paid APIs. ❌
- Autonomous scraping / crawling. ❌
- Inventing or implying verified market prices. ❌
- A server. The MVP is a static app; data persists locally.

---

## 2. Module map (5 modules)

| Module | Job | Key output |
| --- | --- | --- |
| **Opportunity Scanner** | Capture a listing from manual form or pasted text/URL | a new `Opportunity` with extracted `listing` fields + per-field confidence |
| **Deal Autopsy** | Run the deterministic cost + benchmark analysis | `Analysis` (delta, verdict, confidence, assumptions, missing data, explanations) |
| **Geographic Arbitrage** | Compare the same model across regions | `Spread` (region stats, best region) — clearly labelled as sample/local data |
| **Market Intelligence** | Show every supplied benchmark/market data point with provenance | honest market table, no fabrication |
| **Opportunity Tracker** | Persist, filter, status, and compare opportunities | side-by-side comparison |

Flow: **Scanner → Autopsy → Tracker**; **Arbitrage** and **Intelligence** are read-only
views over stored data.

---

## 3. Layered structure

```
┌────────────────────────────── UI (renderers) ──────────────────────────────┐
│  Scanner │ Autopsy │ Arbitrage │ Intelligence │ Tracker │ Compare          │
└─────────────────────────────────────────────────────────────────────────────┘
                        │ reads state / dispatches actions
┌────────────────────────────── Domain / engine ─────────────────────────────┐
│  Store (state + persistence)                                               │
│  CostEngine        (pure, deterministic — §6)                              │
│  AnalysisEngine    (verdict, confidence, assumptions, missing, explain)    │
│  SpreadEngine      (geographic aggregation)                                │
└─────────────────────────────────────────────────────────────────────────────┘
                        │
┌────────────────────────────── Intelligence (swappable) ────────────────────┐
│  LocalExtractor   (regex heuristics — MVP, offline)                        │
│  Classifier       (category detection)                                     │
│  Explainer        (template explanations from Analysis)                    │
│        └── same interface a real model can implement later (§7)            │
└─────────────────────────────────────────────────────────────────────────────┘
                        │
┌────────────────────────────── Data ────────────────────────────────────────┐
│  Category registry (vehicles first)  ·  opportunities  ·  benchmarks       │
│  persisted to localStorage (key `oe_v1`) as plain JSON                     │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 4. State & persistence

- Single store object persisted to `localStorage` (`oe_v1`).
- Collections: `opportunities[]`, `benchmarks[]`, plus UI prefs (default tax rate).
- Every write is a full serialization of plain JSON — safe to later sync to a server
  without schema migration.
- **Sample data** is seeded once on first launch and is clearly flagged
  `suppliedBy: "sample"` so it can never be mistaken for verified market data.

---

## 5. Determinism guarantee

- All money math is in **pure functions** (`CostEngine`, `AnalysisEngine`) with **no
  `Date.now()`/randomness** in the financial path (timestamps only affect record metadata).
- Same inputs ⇒ same `Analysis`, byte for byte. This is testable and is why the formulas
  are frozen in `DATA-MODEL.md §4`.
- Rounding is fixed: currency rounds to 2 decimals at display time; percentages to 1
  decimal; internal math stays unrounded until the final step.

---

## 6. Transparency guarantees

Every `Analysis` carries three structured things, rendered — never hidden:
1. **assumptions[]** — e.g. "Sales tax used 6.5% (changeable)".
2. **missingData[]** — e.g. "Mileage not provided".
3. **explanations[]** — one entry per cost line, e.g.
   `Purchase price — $12,000 — you entered this` ·
   `Sales tax — $780 — 12,000 × 6.5%`.

Confidence is a **computed score** (see `DATA-MODEL.md §4.8`), not an adjective pulled
from nowhere. The score's inputs (missing fields, benchmark presence/verification) are
listed next to it.

---

## 7. AI interface (simulated now, real model later)

The intelligence layer is deliberately narrow and swappable. Three contracts:

```js
// 1. Extraction — text/URL → structured listing with per-field confidence
extractListing(rawText) → {
  categoryId: "vehicle",
  title: string,
  fields: { [key]: { value: any, confidence: 0..1 } },
  rawText
}

// 2. Classification — which category does this belong to?
classify(text) → { categoryId, confidence }

// 3. Explanation — Analysis → human sentences
explain(analysis) → { label, detail }[]
```

**MVP implementation:** `LocalExtractor` uses deterministic regex/keyword heuristics
(year `20\d\d`, `$` amounts, `\d{1,3}(,?\d{3})? mi|miles`, 17-char VIN, state names).
It reports low per-field confidence and a clear note: *"Parsed on-device — connect an AI
model for richer extraction."*

**Future:** implement the same three functions with a hosted model or on-device model;
no other code changes. Extraction confidence then becomes the model's own score.

> No paid API, no autonomous scraping. A future retrieval step (optional, user-triggered)
> is where `verified: true` would ever originate.

---

## 8. Tech choices (MVP)

- **Vanilla HTML/CSS/JS** — zero build step, fully editable source, runs from `file://`.
- **Mobile-first dark UI**, bottom 5-tab navigation, ≥44 px touch targets.
- **localStorage** persistence.
- No frameworks, no bundler, no network calls. The only dependency is the browser.

This keeps the "preserve editable source files" requirement trivial: every file is
plain text under `opportunity-engine/`.

---

## 9. File layout

```
opportunity-engine/
├── index.html          # app shell + 5-tab nav + overlay containers
├── styles.css          # dark professional theme (design tokens)
├── app.js              # store, engines, AI layer, renderers
├── icon.svg            # app icon
├── README.md           # how to run + structure
├── ARCHITECTURE.md     # this file
└── DATA-MODEL.md       # canonical schema + formulas
```

`app.js` is organized in clearly commented sections: **registry → sample data → store →
engines (cost/analysis/spread) → AI layer → renderers (one per module) → bootstrap**.

---

## 10. Honesty policy (enforced in code)

1. The word "verified" only appears when `verified === true`; the MVP never sets it.
2. Every market number is rendered with a source tag and a "Sample / not verified" badge
   when appropriate.
3. Missing benchmarks render an explicit "No independently supplied benchmark" state.
4. Aggregates (Arbitrage, Intelligence) always state the count and the fact they are
   based on stored/sample data — never framed as a market claim.
