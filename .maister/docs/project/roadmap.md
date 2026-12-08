# Development Roadmap

This roadmap outlines planned work for Task Tracker. It does not invent calendar dates.

## Phase 1: MVP (this provision)

- [x] **Monorepo scaffold** — pnpm workspaces, shared Zod package, ESLint, Prettier, strict TypeScript
- [x] **Docker Compose** — web, api, mongo, healthchecks, `.env.example`
- [x] **API** — Health, stub auth guard (since replaced by the Phase 2 auth strategies), Tasks CRUD with Mongoose
- [x] **Web** — Next.js tracker UI with filters, TanStack Query, React Hook Form
- [x] **Verification** — compose up, health, CRUD in the UI, typecheck and lint
- [x] **API unit tests** — colocated Jest specs; no live Mongo
- [x] **Web unit tests** — colocated Vitest specs; mocked fetch
- [x] **GitHub Actions CI** — lint, typecheck, test, build; shared package built first

## Phase 2: AWS integration

- [x] **Cognito authentication** — global API guard with `dev` and `cognito` strategies selected by `AUTH_MODE`; web OIDC login (`oidc-client-ts`, hosted UI, PKCE) behind `AuthGate`
- [x] **Task status events** — status changes published to SNS `task-events`, delivered to SQS `task-events` with a dead-letter queue
- [x] **Activity consumer** — `services/task-activity` Lambda writes idempotent activity items to DynamoDB
- [x] **Activity endpoint and UI** — `GET /api/tasks/:id/activity`; `TaskCard` shows the latest status transition
- [x] **CDK stacks** — `TaskTrackerInfra` (S3, SSM, SNS, SQS + DLQ) and `TaskTrackerAuth` (Cognito) with template tests
- [x] **Request id propagation** — `x-request-id` reused or generated, echoed, logged and carried in events
- [x] **Environment validation** — Zod schema checked at API startup

### Remaining

- DynamoDB table, Lambda and SQS event source mapping defined in CDK, with partial batch failure reporting, the default AWS credential chain instead of fallback test credentials, and a zip built during deployment instead of a committed `function.zip` (planned in the 2026-11-30 aws-consumer-infra task, not yet in the committed code)
- CI for `infra/` and `services/`
- Use the provisioned S3 attachments bucket and SSM MongoDB URI parameter
- Deploy the API and web app to AWS

## Deferred (explicit non-goals so far)

- API/web e2e, OpenAPI
- Extra task fields (tags, due dates, comments)
- Multi-user permissions

## Future Enhancements

- Playwright when e2e quality gates are requested
- Expand beyond unit tests (e2e)

---

*Last Updated*: 2026-12-08
*Source*: user-provided planning decisions and implemented source
