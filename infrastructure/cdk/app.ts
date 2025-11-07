#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { BeatMachineStack } from './beat-machine-stack';

const app = new cdk.App();

new BeatMachineStack(app, 'BeatMachineStack', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION || 'us-east-1',
  },
  description: 'Beat Machine - AI-powered drum machine with AWS Bedrock',
});

app.synth();