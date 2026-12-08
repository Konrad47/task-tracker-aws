# Technology Stack

## Overview

Task Tracker is a pnpm monorepo with two separate npm projects beside it: the AWS CDK app in `infra/` and the task activity Lambda in `services/task-activity/`. Versions below are from the manifests.

## Languages

### TypeScript (^5.9 in root / shared; apps use workspace TypeScript 5.9; `infra/` uses TypeScript ~7.0)

- **Usage**: web, API, shared contracts, CDK infrastructure.
- **Rationale**: user-provided.
- **Key Features Used**: strict typing; Zod-inferred DTO types.

### JavaScript (CommonJS)

- **Usage**: the task activity Lambda (`services/task-activity/index.js`).

## Runtime

- Node.js 22 in the Dockerfiles and CI; `engines` allows Node >=20.

## Frameworks

### Frontend

- Next.js 16.3.5 (App Router; no Vite), `output: 'standalone'`.
- React 19.2.8.
- Tailwind CSS 4 (via `@tailwindcss/postcss`).
- shadcn-style primitives in `apps/web/src/components/ui/`.
- TanStack Query ^5.102.
- React Hook Form ^7.88 with `@hookform/resolvers` and Zod.
- `oidc-client-ts` ^3.5 for Cognito login (authorization code flow with PKCE).
- `@next/env` 16.3.5 (devDependency) so `next.config.ts` loads the repo-root `.env`.

### Backend

- NestJS ^11 (`@nestjs/cli` for build).
- `@nestjs/config` ^12 for environment loading, validated with Zod.
- `@nestjs/mongoose` ^12 and mongoose ^9.
- Zod validation via `ZodValidationPipe` and `@task-tracker/shared`.
- `aws-jwt-verify` ^5 for Cognito access-token verification.
- AWS SDK v3 (^3): `@aws-sdk/client-sns`, `@aws-sdk/client-dynamodb`, `@aws-sdk/lib-dynamodb`.
- Logging: `nestjs-pino` ~4.5, `pino` ^10, `pino-http` ^11; `pino-pretty` as a devDependency. Root `.npmrc` hoists `@nestjs/*` so pnpm does not install duplicate `@nestjs/core`.

### Testing

- Jest 30 + ts-jest + `@nestjs/testing` in `apps/api` for colocated unit specs (`*.spec.ts`).
- Jest `transformIgnorePatterns` allows compiling ESM `@nestjs/*` and `nestjs-pino` under pnpm.
- Vitest 5 + Testing Library + jsdom in `apps/web` for colocated unit specs. Vitest is the test runner only; Next.js still compiles the app (no Vite app bundler).
- Jest 30 with `@swc/jest` in `infra/` for CDK template assertions.
- Root `pnpm lint`, `pnpm test`, `pnpm typecheck`, and `pnpm build` compile `@task-tracker/shared` first. `packages/shared/dist` is gitignored; a clean CI checkout must build it before apps can type-check, lint, or test against the package.

## Database

### MongoDB 7 (Compose image `mongo:7`)

- **Type**: document store for tasks.
- **Client**: Mongoose.
- **Rationale**: user-provided.

### Amazon DynamoDB

- **Type**: key-value store for task activity history (table `TaskActivity`).
- **Client**: AWS SDK v3 DocumentClient (`@aws-sdk/lib-dynamodb`) in the API and the Lambda.

## Build Tools & Package Management

- pnpm 10.34.5 workspaces (`apps/*`, `packages/*`).
- `next build` / `next dev` for web.
- `nest build` / `nest start --watch` for API.
- npm with its own `package-lock.json` in `infra/` and in `services/task-activity/`; neither is part of the pnpm workspace. `infra/` uses `tsx` and the `aws-cdk` CLI (2.1146); the Lambda is packaged with `npm run zip`.

## Infrastructure

### AWS (CDK)

- AWS CDK v2 (`aws-cdk-lib` ^2.273) TypeScript app in `infra/`, stacks `TaskTrackerInfra` and `TaskTrackerAuth`.
- **Amazon Cognito** — user pool, web client, hosted domain.
- **Amazon SNS / SQS** — topic `task-events`, queue `task-events` with dead-letter queue.
- **AWS Lambda** — task activity consumer (created outside CDK for now).
- **Amazon DynamoDB** — activity table (created outside CDK for now).
- **Amazon S3 and SSM Parameter Store** — attachments bucket and MongoDB URI parameter, provisioned but not yet used by the apps.
- **LocalStack** — local emulation of the AWS services through `AWS_ENDPOINT_URL`.

### Containerization

Docker Compose services `web`, `api`, `mongo` with healthchecks. Multi-stage Dockerfiles under `apps/web` and `apps/api`; the web image takes `NEXT_PUBLIC_*` values as build args.

### CI/CD

GitHub Actions (`.github/workflows/ci.yml`): lint + typecheck, test, then build on `push`/`pull_request` to `main`. Standard `ubuntu-latest` runners. CI does not build or test `infra/` or `services/`.

### Hosting

Local Docker / local Node for the apps; AWS resources in a dev AWS account deployed with CDK, or LocalStack locally.

## Development Tools

- ESLint 9 and Prettier 3 (root `.prettierrc.json`, LF). API: type-checked `typescript-eslint`. Web: Next core-web-vitals plus Testing Library / jest-dom / Vitest on specs.
- TypeScript strict mode (`apps/web` tsconfig `strict`; `apps/api` `strict` with `strictPropertyInitialization` false for Nest decorators). API compiler options include `rootDir: src` and `types: ["node", "jest"]`.

## Key Dependencies

- `@task-tracker/shared` — Zod 3.25 schemas.
- Web: Next 16, TanStack Query, RHF, Zod, oidc-client-ts.
- API: Nest 11, @nestjs/config, Mongoose 9, Zod, nestjs-pino, aws-jwt-verify, AWS SDK v3 (SNS, DynamoDB).
- Infra: aws-cdk-lib 2, aws-cdk CLI.

## Version Management

Root `pnpm-lock.yaml`. `packageManager` field: `pnpm@10.34.5`. `infra/` and `services/task-activity/` keep their own `package-lock.json`.

---

*Last Updated*: 2026-12-08
*Auto-detected*: versions from `package.json` files
*User-provided*: stack choices
