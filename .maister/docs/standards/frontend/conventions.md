# Frontend conventions

## Framework

- **Established**: Next.js App Router with `src/app` for routes only.
- **Established**: feature modules under `src/features/` (`tasks`, `auth`).
- **Established**: UI primitives under `src/components/ui/` (shadcn-style: Button, Input, Select, Card, Badge, Label).

## Authentication

- **Required**: decide the auth mode once, in `src/lib/auth.ts`, from `NEXT_PUBLIC_AUTH_MODE` (`cognito`, anything else is `dev`). Other code imports the mode rather than reading the variable.
- **Required**: attach credentials only in `src/lib/api-client.ts` (`x-user-id` in dev mode, `Authorization: Bearer <access token>` in cognito mode), never in feature code. This keeps one place that knows how requests are authenticated.
- **Required**: use `oidc-client-ts` through the lazily created `UserManager` in `src/lib/auth.ts`, and only from client code: it touches `window`, so it must not run during server rendering.
- **Required**: render protected UI inside `AuthGate` (`src/features/auth/auth-gate.tsx`). In dev mode it renders its children immediately; in cognito mode it handles loading, login and logout.

## Environment

- **Established**: `next.config.ts` loads the repo-root `.env` with `@next/env`, builds `output: 'standalone'` with the repo root as tracing root, and transpiles `@task-tracker/shared`.
- **Required**: `NEXT_PUBLIC_*` values are inlined at build time, so add every new one as an `ARG`/`ENV` in `apps/web/Dockerfile`, as a `build.args` entry in `docker-compose.yml`, and to the CI build env when the build needs it. Changing one requires rebuilding the web image.

## State and data

- **Established**: TanStack Query for server state (`src/components/providers.tsx` is a client component).
- **Established**: Nest API is the only persistence boundary (`src/lib/api-client.ts` for HTTP; `src/features/tasks/api.ts` for task CRUD and activity).
- **Established**: query keys are `['tasks']` for the list and `['task-activity', id]` for a task's activity. Invalidate the task's activity query after a status change.
- **Established**: forms use React Hook Form + Zod schemas from `@task-tracker/shared`.

## Styling

- **Established**: Tailwind CSS v4 plus local UI primitives.

## Testing

- **Established**: Vitest unit tests colocated as `*.spec.ts` / `*.spec.tsx` under `apps/web/src`. Run with `pnpm --filter @task-tracker/web test`.
- **Required**: assert observable behavior (fetch URLs/methods, form and filter outcomes, loading/empty/error copy). Query by accessible name. Mock `fetch` / `@/features/tasks/api`. Fresh QueryClient per test (`retry: false`). Do not assert CSS classes or shadcn internals.
- **Established**: ESLint uses Next core-web-vitals plus Prettier; specs also use Testing Library, jest-dom, and Vitest plugins.
- **Out of scope**: Playwright/e2e; page/layout/providers wiring; UI primitives.

## Accessibility

- **Recommended**: labeled form fields, filter buttons, loading/empty/error copy.
