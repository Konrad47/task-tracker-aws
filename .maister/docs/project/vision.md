# Project Vision

## Pitch

Task Tracker is a small fullstack web application that helps a single developer (or a local team in later phases) capture and move work items by status, using a modern Next.js and NestJS stack, with an AWS event-driven side path for task activity.

## Problem Statement

The repository is a practice project. Its first goal was a provisioned, containerized, end-to-end working tracker rather than a feature-rich product: without a thin but complete vertical slice (UI, API, MongoDB, Docker), later architecture and tooling work has nothing to attach to. Its current goal is practising AWS on top of that slice: infrastructure as code with CDK, Cognito authentication and an event-driven consumer.

## Target Users

- The project owner, using the app locally via Docker Compose or `pnpm dev`, optionally signed in through Cognito.
- Cursor agents implementing later features against documented standards.

## Key Features

- Create, list, update, and delete tasks.
- Task status: `todo`, `in_progress`, `done`, with list filters.
- Identity by `AUTH_MODE`: a dev stub (`DEV_USER_ID` / `x-user-id`) for local use, or Cognito login (OIDC, verified access tokens).
- Status-change activity history: each status change is published as an event, recorded by a Lambda in DynamoDB, and the latest transition is shown on the task card.
- Shared Zod contracts between web and API.
- Run the stack with Docker Compose; AWS resources defined with AWS CDK, or emulated with LocalStack.

## Success Criteria

- `docker compose up --build` starts MongoDB, the NestJS API, and the Next.js web app.
- Health endpoint reports API and MongoDB as reachable.
- A user can create a task, filter by status, update it, and delete it in the UI.
- With Cognito configured, a user signs in through the hosted UI and sees only their own tasks.
- With SNS and DynamoDB reachable, a status change appears as the task's latest transition.
- TypeScript strict checking and ESLint succeed for both apps.

## Differentiators

Practice-oriented: modern tools, feature-based layout and hands-on AWS (CDK, Cognito, SNS/SQS, Lambda, DynamoDB) over product uniqueness. The API has Jest unit tests, the web app Vitest unit tests and the CDK app template tests. Deferred: e2e tests, extra task fields, multi-user permissions, CDK-managed activity consumer, and deploying the apps to AWS.

---

*Last Updated*: 2026-12-08
*Source*: user-provided (planning conversation) and implemented source
