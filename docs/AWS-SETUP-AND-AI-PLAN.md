# Slabwise on AWS: setup, security, pipeline and AI plan

Status as of 24 Dec 2026: AWS account created (Paid plan, $100 signup
credits, AutoPay on, $20/month spend limit), $0.50 budget with alerts set.
Remaining: bootstrap stack, GitHub variables, first deploys.

Ground rules:

- No AI assistant gets access to the AWS account. The account owner runs
  every AWS step personally.
- The only automation inside AWS is GitHub Actions, authenticating with
  short-lived OIDC tokens. No AWS access keys exist anywhere.
- Minimise cost in every decision; flag any recurring charge first.

## 1. What remains to go live (one sitting, ~20 minutes)

### Step 1: Bootstrap stack (one-time, Rs 0)

This creates the OIDC provider and the infra-deploy role that GitHub
Actions assumes. It is the unavoidable first step: Actions cannot create
its own first key to the account.

1. Download `infra/bootstrap.yaml` from this repo.
2. AWS Console -> region Asia Pacific (Mumbai) ap-south-1.
3. CloudFormation -> Create stack -> With new resources ->
   Upload a template file -> `bootstrap.yaml`.
4. Stack name: `slabwise-bootstrap`. Acknowledge IAM resource creation.
5. Wait for CREATE_COMPLETE, open Outputs, copy `InfraDeployRoleArn`.

### Step 2: One GitHub variable

Repo -> Settings -> Secrets and variables -> Actions -> Variables ->
New repository variable: `AWS_INFRA_ROLE_ARN` = the ARN from Step 1.
(These are variables, not secrets: an ARN is an identifier, not a
credential. The credential is the short-lived OIDC token GitHub mints
per run, which only this repo's main branch / production environment
can obtain.)

### Step 3: Deploy infrastructure from GitHub

Repo -> Actions -> "Deploy infrastructure (CDK)" -> Run workflow.
It bootstraps CDK (idempotent) and deploys the stack: private S3
bucket, CloudFront distribution, site deploy role. The run prints
outputs; copy three into repo variables:

| Variable | Output |
| --- | --- |
| `AWS_S3_BUCKET` | BucketName |
| `AWS_ROLE_ARN` | DeployRoleArn |
| `CLOUDFRONT_DISTRIBUTION_ID` | DistributionId |

Optional but recommended: Settings -> Environments -> production ->
Required reviewers = yourself. Then every infra deploy waits for your
approval click. Site deploys stay fully automatic.

### Step 4: Deploy the site

Actions -> "Deploy to S3 + CloudFront" -> Run workflow (or push any
change to main). Tests run, Vite builds, dist/ syncs to S3, CloudFront
cache clears. The site is live at the DistributionDomain output
(a `*.cloudfront.net` address) over HTTPS.

### Step 5 (later, optional): custom domain

Buy a domain (Rs 900-1,400/year, the only real recurring cost), use
registrar or Cloudflare free DNS (avoid Route 53 hosted zone at
$0.50/month), request a free ACM certificate in us-east-1, add the
domain as a CloudFront alternate name via CDK. Do this before serious
SEO/ads; the cloudfront.net address is fine for testing.

## 2. Security hardening checklist

Account level:

- [x] Paid plan with $20/month spend limit (hard ceiling)
- [x] $0.50 budget with email alerts
- [ ] MFA on the root / Builder ID login; root used only for billing
      and account recovery
- [ ] Earn remaining signup credits (up to $100 more): Bedrock
      playground, Lambda function URL, RDS, EC2, budget (done) -
      each activity is $20
- [ ] IAM Identity Center user for console work with MFA, instead of
      root, for anything beyond setup
- [ ] No IAM users, no long-lived access keys - ever. If a tool asks
      for keys, the answer is OIDC or Identity Center sessions.
- [ ] CloudTrail (management events are on by default, free) - check
      it exists; do not pay for extra trails/log storage yet
- [ ] S3 account-level Block Public Access: on

Pipeline level:

- OIDC trust is pinned to `repo:cabhi745/tax-calculator` main branch
  (site role) and main/production environment (infra role). Forks and
  pull requests cannot assume either role.
- Site deploy role: write to one bucket + invalidate one distribution.
  Nothing else.
- Infra deploy role: CloudFormation/S3/CloudFront plus IAM only on
  `slabwise-*` / `cdk-*` roles. Broader than the site role because CDK
  creates resources; contained by branch + environment approval.
- GitHub: enable branch protection on main (require pull request or at
  least block force-push), enable Dependabot alerts (free), secret
  scanning (free on public repos).
- Workflow permissions are `contents: read` + `id-token: write` only.

Site level:

- Bucket is private; only CloudFront (Origin Access Control) reads it.
- HTTPS enforced (redirect), compression on, security headers can be
  added via a CloudFront response-headers policy in CDK (free).
- WAF is deliberately skipped for now: it costs ~$5/month minimum,
  which breaks the cost rule for a static calculator. Revisit if the
  AI endpoints arrive and abuse appears; Lambda-level rate limiting
  and per-user caps come first because they are free.

## 3. Is the workflow repeatable without re-authorising?

Yes. Authorisation happens exactly once (the bootstrap stack). After
that:

- Every push to main: site deploys automatically. No approvals, no
  logins, no keys to rotate - GitHub mints a fresh OIDC token per run
  and AWS exchanges it for credentials that live for minutes.
- Every push touching `infra/**`: infra deploys (plus your approval
  click if you enable the production environment reviewer).
- Rollback: revert the commit, push, previous version redeploys.
- New project later: copy `infra/bootstrap.yaml` pattern + two
  workflow files, change the repo name in the trust policy, done.
  The OIDC provider is per-account, so subsequent projects only need
  their own role.
- What could break it: renaming the GitHub repo or moving it to an
  org (update the trust policy sub claim), deleting the bootstrap
  stack, or AWS/GitHub changing OIDC thumbprints (rare; update
  bootstrap.yaml and redeploy the stack).

## 4. Cost of every piece

| Piece | Cost |
| --- | --- |
| Bootstrap CloudFormation stack (IAM + OIDC) | Rs 0, always |
| GitHub Actions (public repo) | Rs 0 |
| CDK bootstrap bucket + ECR repo (empty) | a few paise/month |
| Site S3 bucket (~260 KB) | effectively Rs 0 |
| CloudFront | Rs 0 within 1 TB + 10M requests/month free tier |
| IAM roles, OIDC, CloudFormation, budgets, ACM cert | Rs 0 |
| Lambda (phase 2 backend) | Rs 0 within 1M requests + 400K GB-seconds/month, always-free |
| DynamoDB (phase 2 data) | Rs 0 within 25 GB always-free |
| Custom domain (optional) | Rs 900-1,400/year |
| Bedrock AI calls | per-token, see section 5; $200 credits first |

Realistic monthly bill at launch: Rs 0-5, absorbed by credits.
First real money only appears with serious traffic or AI usage beyond
credits - both are success problems, and the $20 spend limit plus
$0.50 budget alert bound the surprise.

## 5. AI features at near-zero cost (detailed)

Pricing basis (Bedrock on-demand, Dec 2026): Nova Micro $0.035 input /
$0.14 output per 1M tokens; Nova Lite $0.06 / $0.24 (also reads
images); Nova Pro $0.80 / $3.20. Batch mode halves prices. Lambda and
DynamoDB always-free tiers host the backend. $1 = ~Rs 89 assumed.

### Idea A: "Explain my result" (start here)

After a calculation, one tap produces a plain-language explanation:
why the tax is what it is, which slab/rebate applied, what would
change it. The calculator numbers are computed deterministically in
the browser; the model only narrates verified figures passed to it,
with the config's rates in the prompt. It never computes tax itself -
that keeps answers correct and auditable.

- Model: Nova Micro. Typical call ~800 input + 300 output tokens.
- Cost per explanation: ~$0.00007 = ~0.6 paise.
- 10,000 explanations/month: ~$0.70 (~Rs 62). 100,000/month: ~$7.
- Controls: cache explanations by (year, regime, salary band) in
  DynamoDB - most users share bands, so real calls drop 80-90%.
  Cap output tokens, cap calls per IP/user per day.

### Idea B: Payslip / Form 16 reader

User uploads a payslip image or PDF; Nova Lite (multimodal) extracts
gross salary, deductions, TDS already deducted, and pre-fills the
calculator. This is the feature competitors charge for, and it feeds
directly into the existing inputs.

- Model: Nova Lite. Typical call ~2,000 input (image) + 500 output.
- Cost per document: ~$0.00024 = ~2 paise.
- 10,000 documents/month: ~$2.40 (~Rs 214).
- Controls: login required (phase 2 auth), file size/type limits,
  process in memory, do not store uploads, show extracted values for
  user confirmation before calculating.

### Idea C: Natural-language calculator

"I earn 18 lakh, rent 25k in Mumbai, 80C full - what's my monthly
TDS?" Nova Micro parses intent into structured inputs (JSON), the
existing engine computes, the UI shows the filled form + result.
Parsing only, no tax maths by the model.

- Cost per query: ~1,000 in + 200 out on Micro = ~$0.00006, ~0.5 paise.
- Doubles as the YouTube demo feature: type a sentence, get an answer.

### Idea D: Regime advisor with scenarios

Compares new vs old regime across deduction scenarios and explains
the break-even point ("old regime wins only if your deductions cross
Rs X"). Scenario maths is deterministic code; Nova Lite writes the
advice. ~1,500 in + 600 out = ~$0.00023, ~2 paise per report.
Gate behind login/email capture to build the audience asset.

### Idea E: Content engine for SEO + YouTube (batch, offline)

Generate article drafts, FAQ pages per TDS section, video scripts and
descriptions from the tax config, in Bedrock batch mode at half price,
reviewed by the owner before publishing. 100 articles x ~3,000 tokens
on Nova Lite batch: under $0.10 total. This is where AI pays for
itself: content is the traffic, traffic is the ad revenue.

### Idea F: FAQ assistant grounded in the config

Chat widget answering TDS questions strictly from the config file and
curated FAQ text (retrieval over a small document set in DynamoDB/S3,
no vector database needed at this size). Nova Micro, ~1,200 in + 400
out = ~1 paisa per answer, cached aggressively. Hard rule in the
prompt: answer only from provided rates; otherwise say so and link
the calculator.

### Architecture for all of the above (phase 2)

Browser -> Lambda Function URL (free, no API Gateway cost) -> Bedrock
+ DynamoDB (cache, rate limits, saved calculations). Google sign-in
via Cognito or a lightweight JWT check in Lambda. Every AI endpoint
gets: per-user daily cap, max output tokens, response cache, and a
monthly Bedrock spend alarm. Worst-case abuse is bounded by caps,
not by hope.

### What $200 credits buy

At Nova Micro explanation prices, $200 is roughly 2.8 million
explanations. Even mixing in payslip reading and advisor reports,
credits fund the entire first year of AI features at early traffic.
After credits, AI cost stays under ~Rs 500/month until ~50,000+
AI interactions/month - by which point ad/affiliate revenue should
be covering it many times over.

## 6. Recommended order

1. Tomorrow: bootstrap stack -> variable -> infra deploy -> site
   deploy. Site live on cloudfront.net.
2. Earn remaining $20-credit activities; enable branch protection and
   production environment approval.
3. Domain + ACM + CloudFront alias when ready to promote.
4. Phase 2 backend: Lambda + DynamoDB + Google sign-in, saved
   calculations.
5. Idea A (explain my result), then C (natural language), then B
   (payslip reader) as the differentiator.
6. Content engine (E) in parallel from day one - it is nearly free
   and compounds.
