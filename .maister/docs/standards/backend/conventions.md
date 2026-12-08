# Backend conventions

## API

- **Established**: Nest feature modules live under `apps/api/src/modules/` (`auth`, `health`, `tasks`, `events`, `activity`). Shared infrastructure stays in `src/common/`, environment validation in `src/config/`. `app.module.ts` and `main.ts` stay at `src/` root.
- **Established**: global prefix `api` in `main.ts`.

## Auth

- **Required**: every route is protected by default by the global `AuthGuard` (registered as `APP_GUARD` in `auth.module.ts`). Do not add per-controller guards for authentication.
- **Required**: add a new identity source as a new `AuthStrategy` implementation registered in the `AUTH_MODE` map in `auth.module.ts`, never as a new guard. This keeps one guard and one way to resolve the user across modes.
- **Required**: mark endpoints that must work without authentication with `@Public()` (the health controller is the existing case). Anything else is authenticated.
- **Required**: read the user with `@CurrentUserParam()` (`CurrentUser { id }`) and scope every task and activity query and write by `user.id`. Never take the user id from the body, query or path.
- **Established**: `dev` mode trusts the `x-user-id` header, else `DEV_USER_ID`, and returns 401 when neither is set. `cognito` mode verifies the bearer access token with `aws-jwt-verify` (token use `access`) and uses the token `sub` as the user id.

## Configuration

- **Required**: read environment values through `ConfigService`, not `process.env`, so they pass the startup validation. The bootstrap in `main.ts` is the existing exception.
- **Required**: add every new required variable to the Zod schema in `src/config/env.validation.ts` and to `.env.example`. Invalid configuration must fail startup rather than surface at request time.
- **Established**: `ConfigModule` is global and reads the repo-root `.env`, then `apps/api/.env`. The schema is a discriminated union on `AUTH_MODE`; `cognito` requires `COGNITO_USER_POOL_ID` and `COGNITO_CLIENT_ID`.
- **Established**: CORS origins come from comma-separated `CORS_ORIGIN`; allowed headers are `Content-Type`, `x-user-id` and `Authorization`, with credentials.

## AWS integration

- **Required**: build AWS SDK clients in the service constructor from `ConfigService` with `region` from `AWS_REGION` and `endpoint` from `AWS_ENDPOINT_URL` (undefined when empty). The same code then runs against LocalStack and real AWS.
- **Required**: side-effect publishing after a successful database write is best effort: catch the error, log it at `error` with `userId` and `taskId`, and never fail the request. There is no outbox, so do not rely on delivery for correctness.
- **Required**: events carry an `eventId` (uuid) and the request's `requestId`. Publish a status event only when the update actually changes `status`.
- **Established**: activity is read from DynamoDB with the DocumentClient: key condition on `userId`, filter on `taskId`, newest first; items map to the shared `TaskActivity` contract.

## Persistence

- **Established**: Mongoose `Task` schema with timestamps; index on `userId` and `status`.
- **Established**: MongoDB URI from `MONGODB_URI`.
- **Established**: pnpm hoists `@nestjs/*` (root `.npmrc` and `pnpm.overrides`) so Nest and `@nestjs/mongoose` share one `@nestjs/core`. Duplicate copies break `ModuleRef` injection.

## Validation

- **Established**: Zod schemas from `@task-tracker/shared` via `ZodValidationPipe`. Invalid list `status` query is 400.

## Testing

- **Established**: Jest unit tests colocated as `*.spec.ts` under `apps/api/src`. Run with `pnpm --filter @task-tracker/api test` or root `pnpm test`. API `tsconfig.json` sets `rootDir` to `src` and `types` to `node` and `jest` so the editor resolves Jest globals; it does not use `baseUrl`.
- **Required**: assert observable behavior (DTOs, HTTP exceptions, user scoping, validation outcomes, log events, published payloads). Do not spy on private methods or depend on live Mongo, real clocks, or shared fixtures across tests.
- **Required**: mock the AWS SDK clients' `send` (and the JWT verifier) in unit tests; never call live AWS or LocalStack from them.
- **Established**: ESLint uses `typescript-eslint` type-checked recommended plus Prettier. Lint specs with the app (`eslint .`).
- **Out of scope**: e2e/supertest against a running API; web tests.

## Observability

- **Established**: `GET /api/health` pings MongoDB. Compose healthcheck uses this endpoint.
- **Established**: API logs with `nestjs-pino` 4.x (Pino). Stay on 4.x with Nest 11. JSON to stdout when `NODE_ENV=production`; `pino-pretty` otherwise. `LOG_LEVEL` defaults to `info`. HTTP auto-logging skips `/api/health`. Redact `authorization` and `cookie` request headers. Task create/update/delete and not-found are logged in `TasksService`; list is not logged at info.
- **Required**: keep request-id propagation: reuse an incoming `x-request-id` or generate a uuid, echo it in the `x-request-id` response header, and include `requestId` on every log line. Take it from the logger bindings when passing it on (events).
- **Established**: write operations (task create and update) log `durationMs`.
