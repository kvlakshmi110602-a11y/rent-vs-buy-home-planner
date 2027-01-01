# Rent vs Buy Home Decision Planner

A full-stack sample project by **Venkata Lakshmi Kothapalli** (United States) — Full Stack Developer.
Contact: vlakshmik1106@gmail.com

> **Sample data only.** Illustrative home, rent, tax and return assumptions —
> not a mortgage offer, tax advice, or financial advice, and no real customer
> or company data.

## What it does

"Rent is throwing money away" is only true if the math says so. This planner
compares renting and buying fairly, with **equal cash flow** on both sides:

- **Equal-cash-flow simulation** — month by month, the renter invests the
  buyer's upfront cash (down payment + closing costs), and whichever side
  spends less each month invests the difference. Neither side wins just by
  spending more.
- **Full buyer costs** — principal & interest, property tax, homeowners
  insurance, maintenance, HOA, closing costs, and selling costs at the end.
- **Break-even year** — first year (1–30) buying pulls ahead, or "never".
- **Price-to-rent ratio** — price ÷ annual rent, with a warning above 20.
- **Unrecoverable-cost check** — year-1 interest + tax + maintenance as a
  monthly figure to compare against rent (the "5% rule" idea).
- **Yearly table** — buyer vs renter net worth at 1/3/5/7/10/15/20/30 years.
- **Sensitivity** — appreciation (0/2/3/5%), mortgage rate (±1%), rent
  (±20%), horizon (3/5/7/10/15 years). Saved scenarios via the REST API
  (in-memory).
- **Warnings** — down payment under 20% (PMI not modeled), short horizon,
  high price-to-rent, buyer monthly cost over 1.5× rent, no appreciation.

### Sample default result

$450,000 home, 20% down ($90,000) + 2% closing ($9,000), 6.5% 30-year
mortgage ($2,275/mo), 3% appreciation, vs $2,200/mo rent growing 3%/yr,
6% investment return, 7-year horizon:

| At year 7 | Buyer | Renter |
|---|---:|---:|
| Net worth | $194,738 | **$236,194** |

Renting wins by **$41,457** at year 7. First-month buyer cost is $3,213 vs
$2,225 renting, so the renter invests about $988/mo plus the $99,000 upfront
cash. The home grows to $553,443, but after 6% selling costs and the
$325,499 remaining loan, sale proceeds are $194,738. Break-even year is
**24**; by year 30 buying leads by about $69,559. Price-to-rent is 17.05 and
year-1 unrecoverable cost is about $2,738/mo — above the rent, which is why
renting wins here. At 5% appreciation, or rent of $2,640, the verdict flips
to buy.

## Tech stack

React.js + TypeScript (`src/`, source), Node.js REST API (`server/`, no
framework dependency), shared calculation engine (`lib/rentVsBuy.js`,
integer-cents money), Jest-style tests run with the Node test runner
(`tests/`), WCAG-conscious demo page (labels, focus outline, `aria-live`
results).

## Architecture

![Architecture](docs/architecture.svg)

```mermaid
flowchart LR
  A[Demo page<br/>public/index.html] -->|POST /api/analyze| B[Node.js REST API<br/>server/server.js :3045]
  C[React + TypeScript UI<br/>src/ source] --> B
  B --> D[Rent vs buy engine<br/>lib/rentVsBuy.js]
  D --> E[Equal cash flow + break-even<br/>price-to-rent + sensitivity]
  E --> A
```

## How to run

No install step is needed — the server uses only Node.js built-ins.

```bash
npm test    # run the test suite (14 tests)
npm start   # serve the demo page
```

Then open <http://localhost:3045> on the same computer. Try appreciation of
5%/yr, or rent of 2640: the verdict flips from rent to buy. Stop the server
with Ctrl+C.

**Which interface runs?** `npm start` serves the **demo page** in
`public/index.html`. The React/TypeScript UI in `src/` mirrors it as source
only — it is not wired to a build tool, so it is not what runs.

## API

| Method | Route | Purpose |
|---|---|---|
| GET | `/` | Demo page |
| GET | `/api/defaults` | Default sample assumptions |
| POST | `/api/analyze` | Analysis + sensitivity for a plan body |
| GET | `/api/scenarios` | List saved scenarios (in-memory) |
| POST | `/api/scenarios` | Save `{ name, plan }` |
| DELETE | `/api/scenarios/:id` | Delete a saved scenario |
