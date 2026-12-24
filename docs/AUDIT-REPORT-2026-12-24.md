# Slabwise audit report — 24 December 2026

Full audit and QA round over the site code, infrastructure, deployment
pipeline and documentation. Fixes below are committed; items needing an
owner decision are listed at the end and were deliberately not changed.

## QA results

- Tests: **23/23 passing** (was 10; 13 added — see below).
- Production build: succeeds. JS 250.5 kB (78.1 kB gzip, mostly React),
  CSS 16.4 kB (4.6 kB gzip). No dependency changes needed: runtime deps
  are only `react` + `react-dom`; dev deps `vite` + `@vitejs/plugin-react`.
- CDK synth: succeeds with the updated stack.
- Single-file preview and source zip regenerated from the new build.
- Consistency sweep: brand is "Slabwise" everywhere, tagline
  "TDS, clearly calculated.", tax years 2026-27 / FY 2025-26, no green
  anywhere, no licence file (still an open owner decision).

## Bugs fixed

1. **Wrong OIDC thumbprints in `infra/bootstrap.yaml`.** Both values
   were incorrect. AWS currently ignores the thumbprint for the GitHub
   provider, so this would likely still have worked, but the template
   now carries the two correct published values.
2. **Form submit reload.** Pressing Enter inside a money field submitted
   the form and reloaded the page, losing state. Both forms now
   prevent default submission.
3. **Negative input parsed as positive.** `num("-5000")` returned 5000
   because the minus sign was stripped. The parser now accepts only
   plain or comma-grouped non-negative numbers and rejects junk such
   as `1.2.3`.
4. **Invalid category in a shared URL** (`?type=nonsense`) left the
   dropdown pointing at a non-existent option. It now falls back to
   the first category.
5. **Contractor "crossed this payment" flag** never fired when the
   aggregate ₹1,00,000 threshold was crossed by cumulative payments
   (it compared against the single-payment threshold). Fixed; the
   mid-year-crossing warning now appears when it should.
6. **"No TDS — below the ₹0 threshold"** verdict for nil payments on
   no-threshold categories (director fees). Now reads sensibly.
7. **Amount hint said "a year" for monthly rent** and one-off
   transactions. The hint is now period-aware ("a month" / no suffix).
8. **Marginal relief row showed "capped"** with no figure. It now
   shows the relief amount. The rate row also no longer claims a rate
   was "applied" when no TDS applies.
9. **Animated headline number ignored `prefers-reduced-motion`.**
   It now jumps straight to the value for reduced-motion users (CSS
   animations already honoured the setting).
10. **Rate-chart rows were clickable table rows with `role="button"`** —
    poor semantics for screen readers. The payment name is now a real
    button; row click still works for mouse/touch.

## Removed / refined

- **CSS consolidated.** The glassmorphism theme had been appended as an
  override layer on top of the earlier flat design, so ~55 lines of
  declarations were duplicated or dead. The glass values are now the
  base rules, the override layer is gone, and the money backdrop has
  its own clearly-labelled section. Stylesheet: 440 → ~383 lines, same
  look. Unused design tokens (`--paper`, `--danger`, `--lilac`,
  `--amber-soft`) removed.
- **Print stylesheet improved.** Printing now produces just the result
  breakdown in dark-on-white: hero, footer, backdrop, toast and
  navigation are hidden (previously the hero printed and the dark
  result panel printed as-is).
- Unused default export removed from `tax.config.js`.
  `features.googleAuth` stays — it is the documented phase-2
  placeholder.
- `.gitignore` now also covers `cdk.out/` and `outputs.json` so CDK
  artefacts cannot be committed by accident.
- Test coverage expanded 10 → 23: number parsing, exact-threshold
  boundaries (above-only vs inclusive), no-threshold categories,
  contractor aggregate crossing, monthly-rent threshold, excess-only
  base across payments, no-PAN floor, zero income, rounding,
  already-deducted spreading, senior/super-senior old-regime slabs,
  surcharge, and FY 2025-26 legacy references.

## Deployment

Checked and consistent: variable names
(`AWS_INFRA_ROLE_ARN`, `AWS_S3_BUCKET`, `AWS_ROLE_ARN`,
`CLOUDFRONT_DISTRIBUTION_ID`, optional `AWS_REGION`) match across both
workflows, both READMEs and the setup document; region is `ap-south-1`
everywhere; OIDC trust conditions pin the site role to `main` and the
infra role to `main`/`production` environment; both workflows are
inert until their variables exist.

Changed:

- **CloudFront security headers policy added** to the CDK stack
  (free managed policy: HSTS, content-type options, frame options,
  referrer policy). Applies on the next infra deploy.
- Thumbprint correction above.

### Workflow changes needed (cannot be pushed by the repo connection)

The connection lacks the Workflows permission, so these two edits need
the browser route or the owner. Neither blocks going live.

1. **Cache strategy in `deploy-to-s3.yml`.** Everything currently gets
   `max-age=300` plus a full invalidation. Better: hashed Vite assets
   are immutable, `index.html` must stay fresh. Replace the sync step
   with two syncs:
   - `aws s3 sync dist/assets/ "s3://$BUCKET/assets/" --delete --cache-control "public,max-age=31536000,immutable"`
   - `aws s3 sync dist/ "s3://$BUCKET" --delete --exclude "assets/*" --cache-control "public,max-age=300"`
   The invalidation step can then target only `/index.html` (or stay
   `/*`; invalidation cost is negligible at this scale).
2. **Skip site deploys for docs/infra-only pushes.** Add to the
   `push` trigger in `deploy-to-s3.yml`:
   `paths-ignore: ["docs/**", "infra/**", "**/*.md"]`.
   Saves a couple of free Actions minutes per docs commit; purely
   cosmetic.

## Documentation

- **Root README restructured**: what Slabwise does, the single-config
  rule, local run/test/build, deployment flow diagram, costs, project
  layout, roadmap, disclaimer. The old "Option A/B" deploy section
  (manual bucket creation, other static hosts) was stale next to the
  CDK + Actions pipeline and has been replaced with the real flow,
  linking to the setup document instead of repeating it.
- **infra/README rewritten**: it previously described laptop deploys
  (`aws configure`, `cdk deploy`) as the path. It now describes the
  actual bootstrap → variable → Actions flow, notes that
  `bootstrap.yaml` changes do not auto-apply, and keeps local use as
  synth-only.
- `docs/AWS-SETUP-AND-AI-PLAN.md` checked against current state
  (Paid plan, $0.50 budget, remaining steps) — accurate, no changes
  needed beyond what the READMEs now link to.

## Deliberately not changed (owner decisions)

1. **Licence** — still none, as deferred. Public repo with no licence
   means all rights reserved by default; add one only on purpose.
2. **Custom domain** — pending; cloudfront.net address first.
3. **Infra role breadth.** `bootstrap.yaml` grants
   `cloudformation:*`, `s3:*`, `cloudfront:*` on `*`, with IAM scoped
   to `slabwise-*`/`cdk-*` roles. It works, but two things to verify
   on first run: CDK bootstrap also creates its own roles/policies
   (`cdk-*` covered) and may need `iam:CreatePolicy`-family actions
   and `sts:AssumeRole` on the CDK bootstrap roles, which are not in
   the policy. If the first infra run fails on permissions, that is
   the likely cause — widen narrowly based on the error rather than
   granting administrator access. Any change here is an owner call.
4. **Site deploy role** uses CDK `grantReadWrite` (broader than the
   Put/Delete/List that `s3 sync --delete` needs). Scoping it down is
   a small, safe follow-up once the pipeline is proven live.
5. **Surcharge marginal relief** is not modelled (disclosed in the
   footer disclaimer). It only matters just above ₹50 lakh / ₹1 crore
   taxable; add it if high-income users become a real segment.
6. **Bundle size** — React is ~78 kB gzip of the download. Fine for
   this product; no framework change recommended.
7. **WAF** — still skipped on cost grounds (~$5/month minimum), as
   recorded in the setup document.

## Remaining to go live (unchanged)

1. Create the `slabwise-bootstrap` CloudFormation stack (console,
   Mumbai region) from `infra/bootstrap.yaml`.
2. Add `AWS_INFRA_ROLE_ARN` repo variable; run the infra workflow.
3. Copy the three outputs into repo variables; run the site workflow.
4. Optional: production-environment required reviewer, branch
   protection, domain.
