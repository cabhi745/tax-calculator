# Slabwise — TDS Calculator

A React + Vite, no-backend TDS calculator for India: salary TDS (new and old regime)
and TDS on common payments (professional fees, rent, contractors, interest,
commission, property and goods purchases, and more).

Everything runs in the visitor's browser. There is no server, no database and
no sign-up, which is why hosting it costs effectively nothing.

## The one file that matters

**All tax rules live in [`src/config/tax.config.js`](src/config/tax.config.js)** —
slabs, standard deduction, rebate, surcharge, cess, every payment category's
rate and threshold, and the section references.

When a Budget changes the rules:

1. Copy the latest year block under `years`, rename the key (e.g. `"2027-28"`),
   and point `defaultYear` at it.
2. Change the numbers in that block.
3. Update `lastUpdated` and `sourceNote`.

No other file contains a tax rate. `src/lib/calculator.js` is a pure engine
that reads the config; the React components in `src/components/` are only UI.

## Run it locally

Requires Node 20.19+ or 22.12+.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static output in dist/
npm run preview  # preview the production build
```

## Tests

```bash
npm test
```

The tests cover the rebate boundary, marginal relief, old-regime deductions,
threshold behaviour, the no-PAN rate, senior-citizen interest threshold and
the excess-only base for goods purchases. Add a test whenever a rate changes.

## Deploy

### Option A — GitHub (code) + S3 / CloudFront (hosting), recommended

1. Push this folder to a GitHub repository.
2. Create a private S3 bucket and a CloudFront distribution in front of it
   (Origin Access Control, redirect HTTP to HTTPS, default root object
   `index.html`). Attach your domain with a free ACM certificate.
3. In the repo, add these **Actions variables** (Settings → Secrets and
   variables → Actions → Variables):
   - `AWS_S3_BUCKET` — bucket name
   - `AWS_REGION` — e.g. `ap-south-1`
   - `AWS_ROLE_ARN` — IAM role GitHub Actions assumes via OIDC, with
     permission to `s3:Sync` this bucket (and invalidate CloudFront)
   - `CLOUDFRONT_DISTRIBUTION_ID` — optional, for cache invalidation
4. Every push to `main` then deploys via
   [`.github/workflows/deploy-to-s3.yml`](.github/workflows/deploy-to-s3.yml).
   Until the variables exist, the workflow safely does nothing.

Expected cost at early traffic: a few rupees a month for S3, CloudFront inside
its free allowance, plus the domain renewal.

### Option B — any static host

The build output in `dist/` is plain static files. Netlify, Cloudflare Pages, Vercel or an S3
website endpoint can serve the folder as-is. (GitHub Pages works technically,
but its terms don't allow using it as free hosting for a commercial site, so
it isn't the plan for a monetised product.)

## Roadmap

- **Phase 2 — Google sign-in** (deliberately not wired up yet;
  `features.googleAuth` in the config is the placeholder). Intended for saved
  calculations and a personal TDS history, which needs a small backend —
  that changes the "static and free" maths, so it comes after traffic exists.
- More calculators sharing the same config pattern (income tax, HRA, gratuity,
  capital gains), each with its own SEO landing page.
- Hindi interface.
- AdSense / affiliate placements once there's a custom domain and traffic.

## Disclaimer

Estimates for planning only, not tax advice. Verify rates against the Income
Tax Department before deducting or filing.
