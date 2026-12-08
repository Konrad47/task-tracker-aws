# Global conventions

## Naming

- **Established**: pnpm workspace names `apps/web`, `apps/api`, `packages/shared`; package names `@task-tracker/web`, `@task-tracker/api`, `@task-tracker/shared`.
- **Established**: Nest files kebab-case (`tasks.service.ts`); Nest feature modules under `apps/api/src/modules/`; Next feature folders under `src/features/`.

## Formatting and types

- **Required**: Prettier at the repo root (`.prettierrc.json`, `endOfLine: auto`). Both apps run Prettier through ESLint. ESLint in both apps; TypeScript strict in web and API (API `strictPropertyInitialization` is false).
- **Established**: Git stores line endings as LF (`.gitattributes` `eol=lf`). Prettier keeps the endings already in the file.
- **Recommended**: do not format files you are not changing.

## Dependencies and workspace

- **Established**: shared Zod and types in `@task-tracker/shared` (`workspace:*`). Consume `packages/shared/dist` (gitignored); root `lint` / `test` / `typecheck` / `build` compile it first.
- **Established**: no Vite; Next.js compiles the web app; Nest CLI builds the API.
- **Required**: treat `infra/` (AWS CDK) and `services/*` (Lambda) as separate npm projects: they are outside the pnpm workspace, root scripts and CI. Run their own `npm` commands (`npm install`, `npm test`, `npm run ...`) inside each folder, and do not add them to `pnpm-workspace.yaml` without updating CI.

## Errors and API

- **Established**: JSON REST under `/api`; Zod failures HTTP 400; missing tasks HTTP 404; unauthenticated requests HTTP 401.

## Documentation

- **Recommended**: keep `.maister/docs` in sync when architecture or stack changes.
- **Required**: `.env.example` lists every variable the apps read; `.env` is gitignored.

## Security

- **Required**: identity comes from `AUTH_MODE`. `dev` trusts the `x-user-id` header and is for local use only, never for a deployed environment; `cognito` requires verified access tokens.
- **Required**: never commit real Cognito IDs, secrets or account-specific values to `.env.example`; leave them empty there.
- **Established**: CORS allowlist from `CORS_ORIGIN`.
