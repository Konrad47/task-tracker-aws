# Task Tracker

pnpm monorepo: Next.js web app, NestJS API, MongoDB. Shared Zod contracts live in `packages/shared`. Task status changes feed an AWS event pipeline that records a per-task activity history.

## Architecture

- `apps/web` — Next.js UI (TanStack Query); talks only to the API.
- `apps/api` — NestJS REST API under `/api`; tasks in MongoDB; authentication by `AUTH_MODE`.
- `packages/shared` — Zod schemas, types and `API_ROUTES` used by both apps.
- `infra/` — AWS CDK app (Cognito, SNS, SQS, S3, SSM).
- `services/task-activity` — Lambda that records status changes in DynamoDB.

Event pipeline for a status change:

```
PATCH /api/tasks/:id (status changed)
  -> SNS topic task-events
  -> SQS queue task-events (DLQ task-queue-dlq)
  -> Lambda services/task-activity
  -> DynamoDB table TaskActivity
  -> GET /api/tasks/:id/activity
  -> TaskCard shows the latest "from -> to"
```

Publishing is best effort: if SNS is unreachable the task update still succeeds and the error is logged.

## Prerequisites

- Node.js 20+ (Docker images and CI use Node 22)
- pnpm 10 (`corepack enable` or `npm install -g pnpm`)
- Docker (for Compose)
- Optional: AWS CLI and an AWS account, or LocalStack, for the AWS parts

## Quick start (Docker)

```bash
cp .env.example .env
docker compose up --build
```

- Web: http://localhost:3000
- API health: http://localhost:3001/api/health; ALB and Compose health checks target port 3001, path `/api/health`.

## Local development

```bash
cp .env.example .env
pnpm install
pnpm dev
```

`pnpm dev` starts Mongo via Compose, builds `packages/shared`, then runs web (port 3000) and API (port 3001) in watch mode.

## API routes

All routes except health require authentication.

- `GET /api/health` (public)
- `GET/POST /api/tasks`
- `GET/PATCH/DELETE /api/tasks/:id`
- `GET /api/tasks/:id/activity`

## Authentication

`AUTH_MODE` selects how the API identifies the user; `NEXT_PUBLIC_AUTH_MODE` must match it for the web app.

- `dev` (default) — the web app sends `x-user-id` (`NEXT_PUBLIC_DEV_USER_ID`); the API falls back to `DEV_USER_ID`. For local use only.
- `cognito` — the web app signs in through the Cognito hosted UI and sends a bearer access token; the API verifies it.

For `cognito`, deploy the `TaskTrackerAuth` stack (see Infrastructure) and set from its outputs:

- API: `AUTH_MODE=cognito`, `COGNITO_USER_POOL_ID` = `UserPoolId`, `COGNITO_CLIENT_ID` = `UserPoolClientId`.
- Web: `NEXT_PUBLIC_AUTH_MODE=cognito`, `NEXT_PUBLIC_COGNITO_CLIENT_ID` = `UserPoolClientId`, `NEXT_PUBLIC_COGNITO_AUTHORITY` = `https://cognito-idp.<region>.amazonaws.com/<UserPoolId>`, `NEXT_PUBLIC_COGNITO_DOMAIN` = `CognitoDomain`.

The API refuses to start in `cognito` mode without the pool and client ids. `NEXT_PUBLIC_*` values are inlined at build time, so rebuild the web image (`docker compose up --build`) after changing them. Self sign-up is disabled; create users in the user pool.

## AWS / LocalStack

The API reaches AWS through:

- `AWS_ENDPOINT_URL` — LocalStack endpoint (`http://127.0.0.1:4566` in `.env.example`); leave empty for real AWS.
- `AWS_REGION`
- `TASK_EVENTS_TOPIC_ARN` — SNS topic for status events.
- `TASK_ACTIVITY_TABLE` — DynamoDB activity table (`TaskActivity`).

Status events need SNS reachable and the activity endpoint needs DynamoDB reachable. The `TaskActivity` table (partition key `userId` (S), sort key `occurredAt` (S)), the Lambda and its SQS trigger are not defined in CDK and must be created separately. Compose does not pass `AWS_*` variables to the api container; run the API with `pnpm dev` or add them to the compose service to use the pipeline.

## Infrastructure (`infra/`)

AWS CDK v2 app with its own npm project (not part of the pnpm workspace):

```bash
cd infra
npm install
npm test
npx cdk synth
npx cdk deploy --all
```

- `TaskTrackerInfra` — S3 attachments bucket, SSM parameter `/task-tracker/dev/mongodb-uri`, SNS topic `task-events`, SQS queue `task-events` with DLQ `task-queue-dlq`.
- `TaskTrackerAuth` — Cognito user pool, web client, hosted domain; outputs `UserPoolId`, `UserPoolClientId`, `UserPoolProviderName`, `CognitoDomain`.

## Task activity consumer (`services/task-activity`)

Node Lambda with its own npm project:

```bash
cd services/task-activity
npm install
npm run zip
```

- Handler: `index.handler`; deploy `function.zip` and attach the `task-events` SQS queue as its trigger.
- Env: `TABLE_NAME` (default `TaskActivity`), `AWS_ENDPOINT_URL` (for LocalStack), `AWS_REGION`.
- Writes are conditional, so a redelivered message does not create a duplicate item.

## Workspace scripts

Root `lint`, `test`, `typecheck`, and `build` compile `@task-tracker/shared` first (`packages/shared/dist` is gitignored).

- `pnpm dev` — Mongo, shared build, web + API in watch mode
- `pnpm build` — production builds
- `pnpm test` — API Jest + web Vitest
- `pnpm typecheck` — TypeScript across packages
- `pnpm lint` — ESLint for apps (includes Prettier)
- `pnpm format` — Prettier write for the repo

## CI

GitHub Actions (`.github/workflows/ci.yml`) runs lint, typecheck, test, then build on pushes and pull requests to `main`. It does not cover `infra/` or `services/`; run their npm commands locally.

Identity depends on `AUTH_MODE`: `dev` trusts the `x-user-id` header and is for local use only; use `cognito` for any shared or deployed environment.
