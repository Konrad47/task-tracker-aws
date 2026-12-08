import type { NextConfig } from 'next';
import { loadEnvConfig } from '@next/env';
import path from 'node:path';

const repoRoot = path.join(__dirname, '../..');

loadEnvConfig(repoRoot, process.env.NODE_ENV !== 'production', console, true);

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: repoRoot,
  transpilePackages: ['@task-tracker/shared'],
};

export default nextConfig;
