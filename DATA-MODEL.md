# Opportunity Engine — Data Model

Canonical schema. The app code (`app.js`) and the architecture document both follow
this file. The model is **category-agnostic at the core** and **vehicles-first** in
practice: `used vehicles` is the first registered category, and every category-specific
detail lives in a declarative field registry so a new category (watches, electronics,
real estate, …) is added by *data*, not by rewriting the engine.

---

## 1. Design principles

1. **Deterministic finance.** Every money number is computed by a pure function of
   user-supplied inputs. No random values, no hidden estimates.
2. **Provenance over certainty.** Market values are never invented. Every benchmark
   carries a `source`, a `verified` flag, and (when known) a `retrievedAt` timestamp.
3. **Transparency as data.** Assumptions, missing fields and per-line explanations are
   computed and stored — not drawn as free text.
4. **Category plug-in.** Category-specific fields are described in a registry, and the
   engine keys `listing` attributes by field `key` so it never needs to know "mileage".

---

## 2. Categories and fields

### 2.1 Category registry

```js
Category {
  id: "vehicle",
  name: "Used Vehicles",
  icon: "🚗",
  // field definitions used to render forms, validate and explain
  fields: FieldDef[]
}
```

### 2.2 FieldDef

```js
FieldDef {
  key: "mileage",            // stable machine key (also the listing key)
  label: "Mileage",          // UI label
  type: "number",            // text | number | currency | select | date | boolean | url
  unit: "miles",             // optional display unit
  required: true,            // core field; missing → confidence penalty
  kind: "fact",              // fact | cost | benchmark  (how the UI groups it)
  options: [],               // for type=select
  help: "Odometer reading"   // plain-language help
}
```

### 2.3 Vehicle field registry (first category)

| key | type | required | notes |
| --- | --- | --- | --- |
| `year` | number | yes | model year |
| `make` | text | yes | |
| `model` | text | yes | |
| `trim` | text | no | |
| `mileage` | number | yes | unit: miles |
| `vin` | text | no | 17-char VIN |
| `exteriorColor` | text | no | |
| `transmission` | select | no | Automatic / Manual / CVT |
| `fuelType` | select | no | Gasoline / Diesel / Hybrid / Electric |
| `drivetrain` | select | no | FWD / RWD / AWD / 4WD |
| `bodyType` | select | no | Sedan / SUV / Truck / Coupe / Hatchback / Van |
| `titleStatus` | select | yes | Clean / Salvage / Rebuilt / Lien |
| `condition` | select | yes | Excellent / Good / Fair / Poor |
| `sellerType` | select | no | Dealer / Private |
| `listingPrice` | currency | yes | asking price |
| `locationZip` | text | no | |
| `locationCity` | text | no | |
| `locationState` | text | no | |
| `locationRegion` | text | no | derived: e.g. "Northeast" — user-editable |
| `listingUrl` | url | no | source URL |
| `listingDate` | date | no | |

Required fields (`year`, `make`, `model`, `mileage`, `titleStatus`, `condition`,
`listingPrice`) are the minimum a used-vehicle deal needs to be scored.

---

## 3. Core entities

### 3.1 Opportunity (a listing under evaluation)

```js
Opportunity {
  id: string,               // generated
  categoryId: "vehicle",
  title: string,            // display: "2018 Toyota Camry SE"
  createdAt: ISO8601,
  updatedAt: ISO8601,
  status: "new" | "watch" | "buy" | "pass" | "archived",
  source: {
    type: "manual" | "paste" | "url" | "sample",
    url: string | null,         // when type = url
    pastedText: string | null,  // when type = paste
  },
  listing: { [fieldKey]: value },   // category-specific facts (prices live here too)
  notes: string
}
```

`listing.listingPrice` is the **asking price** — an input, never a computed value.

### 3.2 Acquisition cost (deterministic)

```js
CostBreakdown {
  purchasePrice: number,          // = listing.listingPrice (entered)
  salesTax:        { rate: number, amount: number, assumption: string },
  registrationFee: number,
  documentationFee: number,
  transportation: number,
  inspection: number,
  repairs: number,
  financing: {
    used: boolean,
    downPayment: number,
    apr: number,                 // annual percent, e.g. 6.5
    termMonths: number,
    amountFinanced: number,      // purchasePrice - downPayment
    monthlyPayment: number,
    totalInterest: number
  } | null,
  totalAcquisitionCost: number   // derived (see §4)
}
```

### 3.3 Benchmark (independently supplied — never invented)

```js
Benchmark {
  id: string,
  opportunityId: string,
  kind: "market_retail" | "trade_in" | "comparable_sale" | "asking_average",
  value: number,
  source: string,               // "User-entered" | "Sample data" | "External retrieval (not yet wired)"
  suppliedBy: "user" | "sample" | "external",
  verified: boolean,            // false unless a trusted retrieval actually ran
  note: string,
  retrievedAt: ISO8601 | null
}
```

> The app **never** generates a benchmark. In the MVP the only benchmarks are
> user-entered values and clearly-labelled sample rows. The "Market Intelligence"
> module surfaces this provenance on every number.

### 3.4 Analysis (transparent verdict)

```js
Analysis {
  opportunityId: string,
  cost: CostBreakdown,
  benchmark: Benchmark | null,
  delta: number,                // benchmark.value − totalAcquisitionCost
  deltaPct: number,             // delta / totalAcquisitionCost × 100
  verdict: "positive_margin" | "thin_margin" | "negative_margin" | "insufficient_data",
  confidence: "low" | "medium" | "high",
  confidenceScore: number,      // 0–100
  assumptions: string[],        // human-readable, one per derived value
  missingData: string[],        // human-readable missing-field flags
  explanations: { label: string, detail: string }[]   // line-by-line
}
```

---

## 4. Deterministic calculations (the only formulas the app uses)

All inputs are user-entered or sample; none are estimated by the app.

1. **Sales tax** — `amount = purchasePrice × rate`. Default rate `6.5%`, editable
   per opportunity and globally. Assumption string records the exact rate used.
2. **Amount financed** (if financing used) — `purchasePrice − downPayment`.
3. **Monthly payment** (standard amortization, deterministic):
   - `r = apr / 100 / 12`, `n = termMonths`
   - if `r == 0`: `monthly = amountFinanced / n`
   - else: `monthly = amountFinanced × r × (1+r)^n / ((1+r)^n − 1)`
   - `totalInterest = monthly × n − amountFinanced`
4. **Total acquisition cost** —
   `purchasePrice + salesTax.amount + registrationFee + documentationFee
    + transportation + inspection + repairs + (financing.totalInterest || 0)`
   (Interest counts because it is a real cost of acquisition when financed.)
5. **Benchmark delta** — `delta = benchmark.value − totalAcquisitionCost`
   (positive = the market benchmark exceeds what it costs you to acquire it).
6. **Delta %** — `deltaPct = delta / totalAcquisitionCost × 100`.
7. **Verdict** (documented thresholds):
   - no benchmark → `insufficient_data`
   - `delta > 0 && deltaPct ≥ 8` → `positive_margin`
   - `delta > 0 && deltaPct < 8` → `thin_margin`
   - `delta ≤ 0` → `negative_margin`
8. **Confidence score** (deterministic, 0–100):
   - start at `100`
   - `−6` per missing *required* field
   - `−3` per missing *optional* fact field
   - `−40` if benchmark is absent, else `−30` if benchmark is present but `verified == false`
   - clamp to `[0, 100]`
   - map: `≥ 80` high, `≥ 55` medium, else low

---

## 5. Geographic arbitrage model

A view over the **same model** (`make` + `model`) across regions. It uses only the
opportunities the user has stored plus sample rows:

```js
RegionStat {
  region: string,
  listingCount: number,
  minPrice: number,
  maxPrice: number,
  avgPrice: number   // arithmetic mean of listingPrice
}
Spread {
  modelKey: "toyota-camry",
  regions: RegionStat[],
  spread: number,        // max avg − min avg
  bestRegion: string     // region with lowest avgPrice
}
```

The UI labels this "based on your stored listings + sample data — not a market claim".

---

## 6. Data-provenance rules (enforced everywhere)

1. A benchmark without a `source` is invalid; the UI blocks it.
2. `verified` can only be `true` if a real retrieval wrote it. The MVP never sets it true.
3. Sample rows are flagged `suppliedBy: "sample"` and rendered with a
   "Sample — not verified" badge.
4. Empty market data renders a "No verified market data" state — never a fabricated number.

---

## 7. Persistence

- One `opportunities` collection and one `benchmarks` collection, persisted to
  `localStorage` under `oe_v1` in the MVP. Same shape the eventual server would store.
- Every `Opportunity` and `Benchmark` is a plain JSON object so a later sync layer can
  ship it unchanged.

---

## 8. Adding a new category (future)

1. Add a `Category` entry + its `FieldDef[]` to the registry.
2. Add a "required fields" set (drives confidence scoring).
3. Done — the Scanner, Autopsy, Tracker and compare screens are driven by the registry
   and the generic `listing: {}` map, so they render the new fields automatically.
