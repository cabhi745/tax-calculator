#!/usr/bin/env node
const cdk = require("aws-cdk-lib");
const { SlabwiseStack } = require("../lib/slabwise-stack");

const app = new cdk.App();
new SlabwiseStack(app, "SlabwiseStack", {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: "ap-south-1",
  },
  description: "Slabwise static site: private S3 bucket, CloudFront, GitHub Actions OIDC deploy role",
});
