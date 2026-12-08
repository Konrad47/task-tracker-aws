# System Architecture

## Overview

pnpm monorepo: Next.js client, NestJS REST API, MongoDB. Shared Zod schemas in `packages/shared`. Task status changes feed an AWS event pipeline (SNS, SQS, Lambda, DynamoDB) that records a per-task activity history. AWS resources are defined with AWS CDK in `infra/`; locally the AWS services can run on LocalStack.

## Architecture Pattern

**Pattern**: Modular monorepo with a REST JSON API, plus an asynchronous event-driven side path for task activity.

## System Structure

### Web (`apps/web`)

- **Location**: `apps/web/`
- **Purpose**: Task CRUD, status filters, latest status transition per task, login (dev stub or Cognito OIDC).
- **Key files**: `src/app/page.tsx`, `src/features/tasks/` (including `api.ts`, `task-card.tsx`), `src/features/auth/auth-gate.tsx`, `src/lib/auth.ts`, `src/lib/api-client.ts`, `src/components/ui/`, `next.config.ts`.

### API (`apps/api`)

- **Location**: `apps/api/`
- **Purpose**: REST API, MongoDB persistence, authentication, status-change events, activity reads.
- **Key files**:
  - `src/config/env.validation.ts` — Zod validation of the environment at startup.
  - `src/modules/auth/` — global `AuthGuard`, `AuthStrategy` with `DevAuthStrategy` and `CognitoAuthStrategy`, `@Public()`, `@CurrentUserParam()`.
  - `src/modules/health/` — public health check.
  - `src/modules/tasks/` — task CRUD (Mongoose).
  - `src/modules/events/` — `TaskEventsPublisher` (SNS).
  - `src/modules/activity/` — `GET /api/tasks/:id/activity` (DynamoDB reads).
  - `src/common/` — shared infrastructure (validation pipe).

### Shared contracts (`packages/shared`)

- **Location**: `packages/shared/src/`
- **Purpose**: Zod schemas and types (`taskSchema`, `taskActivitySchema`), `API_ROUTES`.

### Infrastructure (`infra/`)

- **Location**: `infra/` — AWS CDK v2 TypeScript app, a separate npm project outside the pnpm workspace.
- **Stacks**: `TaskTrackerInfra` (S3 attachments bucket, SSM parameter for the MongoDB URI, SNS topic `task-events`, SQS queue `task-events` with DLQ `task-queue-dlq`) and `TaskTrackerAuth` (Cognito user pool, web client without secret, hosted domain).
- **Tests**: `infra/test/` — CDK template assertions.

### Task activity consumer (`services/task-activity`)

- **Location**: `services/task-activity/` — standalone CommonJS Node Lambda, a separate npm project outside the pnpm workspace.
- **Purpose**: Reads SQS records (unwrapping an SNS envelope when present) and writes one item per status change to the DynamoDB activity table. Writes are conditional, so a redelivered message is idempotent.

### MongoDB

Compose service `mongo`. Accessed only by the API, never from Next.js.

## Data Flow

**Requests**: Browser TanStack Query → `features/tasks/api.ts` (`api-client` fetch) → Nest `/api/*` → global `AuthGuard` → `TasksService` / `ActivityService`, scoped to the authenticated user's id → JSON matching the shared schemas.

**Authentication by `AUTH_MODE`**:

- `dev` — the web client sends `x-user-id` (`NEXT_PUBLIC_DEV_USER_ID`); `DevAuthStrategy` takes that header, else `DEV_USER_ID`, else 401. Local use only.
- `cognito` — the web client signs in through the Cognito hosted UI (authorization code flow with PKCE, `oidc-client-ts`) and sends `Authorization: Bearer <access token>`; `CognitoAuthStrategy` verifies the access token with `aws-jwt-verify`, and the user id is the token `sub`.

Routes marked `@Public()` (health) skip the guard; all other routes require authentication.

**Status-change event path**:

1. `PATCH /api/tasks/:id` changes `status` and the update is saved in MongoDB.
2. `TaskEventsPublisher` publishes a `TaskStatusChangedEvent` (eventId, userId, taskId, from, to, at, requestId) to SNS topic `task-events`. Publishing is best effort: a failure is logged and the request still succeeds.
3. SNS delivers to SQS queue `task-events` (raw message delivery); messages that fail repeatedly move to DLQ `task-queue-dlq`.
4. The `services/task-activity` Lambda consumes the queue and writes items to the DynamoDB `TaskActivity` table.
5. `GET /api/tasks/:id/activity` queries the table for the user, filtered to the task, newest first.
6. The web `TaskCard` shows the latest transition ("from → to") and refetches it after a status change.

**Request ids**: the API reuses an incoming `x-request-id` or generates one, returns it in the `x-request-id` response header, adds it to every log line and carries it in status-change events.

## External Integrations

- **MongoDB** — task storage.
- **Amazon Cognito** — user pool and hosted UI for `cognito` auth mode.
- **Amazon SNS / SQS** — status-change event fan-out and queueing, with a dead-letter queue.
- **AWS Lambda** — task activity consumer.
- **Amazon DynamoDB** — task activity history.
- **Amazon S3 and SSM Parameter Store** — provisioned by CDK (attachments bucket, MongoDB URI parameter) but not yet used by the application.
- **LocalStack** — local stand-in for the AWS services, reached through `AWS_ENDPOINT_URL`.

## Data Schema

**Task (MongoDB)**: `title`, `description`, `status` (`todo` | `in_progress` | `done`), `userId`, timestamps.

**TaskActivity item (DynamoDB)**: partition key `userId`, sort key `occurredAt`; attributes `eventId`, `taskId`, `from`, `to`. The API maps it to the shared `TaskActivity` contract (`eventId`, `taskId`, `from`, `to`, `at`).

## Configuration

`.env.example` at the repo root; the API loads it through `@nestjs/config` and validates it with Zod at startup (invalid configuration stops the API), and `apps/web/next.config.ts` loads the same file for Next.js.

- **API**: `MONGODB_URI`, `PORT`, `DEV_USER_ID`, `AUTH_MODE` (`dev` | `cognito`), `COGNITO_USER_POOL_ID` and `COGNITO_CLIENT_ID` (required when `AUTH_MODE=cognito`), `CORS_ORIGIN` (comma-separated), `LOG_LEVEL` (optional `NODE_ENV` for JSON logs).
- **AWS**: `AWS_ENDPOINT_URL` (LocalStack endpoint; empty for real AWS), `AWS_REGION`, `TASK_EVENTS_TOPIC_ARN`, `TASK_ACTIVITY_TABLE`.
- **Web (inlined at build time)**: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_DEV_USER_ID`, `NEXT_PUBLIC_AUTH_MODE`, `NEXT_PUBLIC_COGNITO_AUTHORITY`, `NEXT_PUBLIC_COGNITO_CLIENT_ID`, `NEXT_PUBLIC_COGNITO_DOMAIN`.
- **Lambda**: `TABLE_NAME` (default `TaskActivity`), `AWS_ENDPOINT_URL`, `AWS_REGION`.

## Deployment Architecture

- **Docker Compose** (`docker-compose.yml`): mongo, api (3001), web (3000). The browser calls `NEXT_PUBLIC_API_URL` (host-mapped API). The web image takes the `NEXT_PUBLIC_*` values as build args and runs the Next.js standalone server. Compose passes `AUTH_MODE` and `COGNITO_*` to the api container, but no `AWS_*` variables.
- **AWS CDK** (`infra/`): deploys the `TaskTrackerInfra` and `TaskTrackerAuth` stacks to an AWS account.
- **Outside CDK**: the DynamoDB `TaskActivity` table, the task activity Lambda and its SQS event source mapping are created separately (for example by hand in LocalStack). The API and web apps are not deployed to AWS.

REST (all routes except health require authentication):

- `GET /api/health` (public)
- `GET/POST /api/tasks`
- `GET/PATCH/DELETE /api/tasks/:id`
- `GET /api/tasks/:id/activity`

---

*Based on implemented source, 2026-12-08.*
