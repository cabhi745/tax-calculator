# Slabwise infrastructure (AWS CDK)

Everything the site needs on AWS, defined as code and deployed by
GitHub Actions. The account owner runs the one-time bootstrap step
personally; after that, no laptop and no stored AWS keys are involved.

## What it creates

- A **private S3 bucket** for the built site — only CloudFront can
  read it (Origin Access Control, public access blocked, SSL enforced).
- A **CloudFront distribution** — HTTPS redirect, compression,
  security headers, `index.html` as the default root object.
- A **site deploy role** (`slabwise-github-deploy`) that GitHub Actions
  assumes via OIDC, only from this repo's `main` branch. It can write
  to the one bucket and invalidate the one distribution. Nothing else.

Region is `ap-south-1` (Mumbai) throughout.

## One-time setup

Full click-by-click version, with costs and the security checklist:
[../docs/AWS-SETUP-AND-AI-PLAN.md](../docs/AWS-SETUP-AND-AI-PLAN.md).
The short version:

1. In the AWS console (Mumbai region), create a CloudFormation stack
   named `slabwise-bootstrap` from [`bootstrap.yaml`](bootstrap.yaml).
   This creates the GitHub OIDC provider and the infra-deploy role —
   the one step Actions cannot do for itself. Cost: ₹0.
2. Add the stack output `InfraDeployRoleArn` as the GitHub repository
   variable `AWS_INFRA_ROLE_ARN`
   (Settings → Secrets and variables → Actions → Variables).
3. Run the **Deploy infrastructure (CDK)** workflow. It bootstraps CDK
   (idempotent) and deploys this stack, printing four outputs.
4. Add three outputs as repo variables, then run the site workflow:

   | GitHub variable | CDK output |
   | --- | --- |
   | `AWS_S3_BUCKET` | `BucketName` |
   | `AWS_ROLE_ARN` | `DeployRoleArn` |
   | `CLOUDFRONT_DISTRIBUTION_ID` | `DistributionId` |

   The fourth output, `DistributionDomain`, is the live site address.

After that: pushes to `main` deploy the site; pushes touching
`infra/**` redeploy infrastructure. Authorisation is never repeated —
each run mints a fresh short-lived OIDC token.

Note: changes to `bootstrap.yaml` itself do **not** auto-apply; update
the `slabwise-bootstrap` stack in the console if it ever changes.

## Local use (optional, owner only)

```bash
cd infra
npm install
npx cdk synth    # render the CloudFormation template, no AWS calls
```

Deploying from a laptop is possible with AWS CLI credentials, but the
GitHub Actions route above is the intended path.

## Cost notes

- S3 storage for this site: effectively zero (a few hundred KB).
- CloudFront: free tier covers 1 TB/month and 10M requests/month.
- IAM, OIDC, CloudFormation: free.
- CDK bootstrap creates one small S3 bucket for deployment assets:
  a few paise per month.
- A custom domain is optional and is the only real recurring cost if
  chosen. Avoid Route 53 hosted zones (USD 0.50/month) by using the
  registrar's or Cloudflare's free DNS.
