# Slabwise — TDS Calculator

Salary and payment TDS for India, with the maths shown. A React + Vite
static site: everything runs in the visitor's browser, there is no
server, no database and no sign-up, which is why hosting costs
effectively nothing.

- **Salary TDS** — new and old regime, standard deduction, rebate and
  marginal relief, surcharge, cess, TDS already deducted spread over
  the remaining months, slab-by-slab breakdown.
- **Payment TDS** — 16 categories (professional fees, rent, contractors,
  commission, interest, dividend, property and goods purchases, and
  more) with thresholds, senior-citizen limits and the no-PAN rate.
- **Tax years** — 2026-27 (Income-tax Act, 2025, sections 392/393) and
  FY 2025-26 (1961 Act section numbers) from the year picker.
- Copy/print a summary; the URL carries the inputs, so a calculation
  can be shared as a link.

## The one file that matters

**All tax rules live in [`src/config/tax.config.js`](src/config/tax.config.js)** —
slabs, standard deduction, rebate, surcharge, cess, every payment
category's rate, threshold and section reference.

When a Budget changes the rules:

1. Copy the latest year block under `years`, rename the key
   (e.g. `"2027-28"`), and point `defaultYear` at it.
2. Change the numbers in that block.
3. Update `lastUpdated` and `sourceNote`, and add/adjust a test.

No other file contains a tax rate. `src/lib/calculator.js` is a pure
engine that reads the config; `src/components/` is only UI.

## Run it locally

Requires Node 20.19+ or 22.12+.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # calculation tests
npm run build    # static output in dist/
npm run preview  # preview the production build
```

## How deployment works

```
push to main ──► GitHub Actions ──► test ──► build ──► S3 ──► CloudFront ──► visitors
push infra/** ─► GitHub Actions ──► CDK deploy (bucket, distribution, roles)
```

- Hosting is a **private S3 bucket** (Mumbai, `ap-south-1`) behind
  **CloudFront** for HTTPS and caching. Infrastructure is defined as
  code in [`infra/`](infra/README.md) with AWS CDK.
- GitHub Actions authenticates to AWS with **OIDC** — short-lived
  tokens, no stored AWS keys. The site role can only write to the one
  bucket and clear the one distribution's cache, and only from `main`.
- One-time setup (bootstrap stack, repo variables, first deploys) is
  written up step by step in
  [docs/AWS-SETUP-AND-AI-PLAN.md](docs/AWS-SETUP-AND-AI-PLAN.md).
  Until the repo variables exist, both workflows safely do nothing.
- Rollback is a revert commit and a push.

Expected cost at early traffic: effectively ₹0 (S3 storage is a few
hundred KB; CloudFront's free tier covers 1 TB and 10M requests a
month). A custom domain, when added, is the only real recurring cost
at roughly ₹900–1,400/year.

## Project layout

```
src/config/tax.config.js   every tax rule (edit this when rates change)
src/lib/calculator.js      pure calculation engine, no tax numbers
src/lib/format.js          Indian number formatting, rate/threshold text
src/components/            forms, result panel, rate chart, FAQ
src/App.jsx                page shell, shareable URL state, backdrop
tests/calculator.test.js   engine tests (npm test)
infra/                     AWS CDK stack + one-time bootstrap template
docs/                      setup, security, pipeline and cost notes
```

## Roadmap

- **Phase 2 — Google sign-in** (deliberately not wired up yet;
  `features.googleAuth` in the config is the placeholder) for saved
  calculations, on a small Lambda + DynamoDB backend.
- More calculators sharing the same config pattern (income tax, HRA,
  gratuity, capital gains), each with its own landing page.
- Hindi interface.
- AdSense / affiliate placements once there's a custom domain and
  traffic.

## Disclaimer

Estimates for planning only, not tax advice. Special-rate income,
surcharge marginal relief, exemptions and lower-deduction certificates
can change the actual figure. Verify rates against the Income Tax
Department before deducting or filing.
