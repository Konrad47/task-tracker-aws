#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib/core';
import { InfraStack } from '../lib/infra-stack';
import { AuthStack } from '../lib/auth-stack';

const app = new cdk.App();
new InfraStack(app, 'TaskTrackerInfra', {
  tags: { Project: 'task-tracker' },
});
new AuthStack(app, 'TaskTrackerAuth', {
  tags: { Project: 'task-tracker' },
});
