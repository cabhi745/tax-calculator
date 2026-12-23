# Slabwise infrastructure (AWS CDK)

Creates everything the site needs, and nothing else:

- A private S3 bucket for the built site (only CloudFront can read it)
- A CloudFront distribution for HTTPS and caching
- An IAM role that GitHub Actions assumes via OIDC to deploy
  (no AWS keys stored in GitHub; role can only write to this bucket
  and clear this distribution's cache, and only from `main`)

## Deploy (run by the account owner)

Prerequisites: AWS account with MFA and a budget alert, AWS CLI
configured locally (`aws configure`), Node.js 20+.

```bash
cd infra
npm install
npx cdk bootstrap aws://<your-account-id>/ap-south-1   # one-time per account/region
npx cdk deploy
```

The deploy prints four outputs. Add three of them as GitHub repository
variables (Settings -> Secrets and variables -> Actions -> Variables):

| GitHub variable | CDK output |
| --- | --- |
| `AWS_S3_BUCKET` | `BucketName` |
| `AWS_ROLE_ARN` | `DeployRoleArn` |
| `CLOUDFRONT_DISTRIBUTION_ID` | `DistributionId` |

Then push to `main` (or run the workflow manually) and the site deploys
to the `DistributionDomain` address.

## Cost notes

- S3 storage for this site: effectively zero (a few hundred KB).
- CloudFront: free tier covers 1 TB/month and 10M requests/month.
- IAM, OIDC, CloudFormation: free.
- CDK bootstrap creates one small S3 bucket for deployment assets:
  a few paise per month.
- A custom domain is optional and is the only real recurring cost
  if you choose one. Avoid Route 53 hosted zones (USD 0.50/month)
  by using your registrar's or Cloudflare's free DNS.
