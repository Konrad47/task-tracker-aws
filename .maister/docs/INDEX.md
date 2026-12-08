<!-- Maintained by maister — edit the source documents, not this file. -->
# Documentation Index

A map of this project's documentation: one entry per file, saying what it is for and when to open it. Open the files themselves; an entry never holds their content.

## Project documentation

### System Architecture (`project/architecture.md`)
How the web app, API, shared contracts, MongoDB and the AWS event pipeline fit together, including auth by mode, configuration and deployment. Open when a change crosses modules, touches the event path or adds configuration.

### Development Roadmap (`project/roadmap.md`)
What the MVP and the AWS integration phases delivered and what remains, such as a CDK-managed activity consumer and CI for the infra. Open when planning work or checking whether something is in scope.

### Technology Stack (`project/tech-stack.md`)
Which frameworks, libraries, AWS services and tools the project uses (Next.js, NestJS, MongoDB, AWS SDK, CDK, Cognito) and their versions. Open when adding a dependency or choosing a tool.

### Project Vision (`project/vision.md`)
What the practice tracker is for and who uses it: task tracking with dev-stub or Cognito login, activity history, and hands-on AWS practice. Open when judging whether a feature fits the project.

## Standards: backend

### Backend conventions (`standards/backend/conventions.md`)
How the NestJS API is structured, secured, configured and tested. Read in full before: feature modules, authentication and public routes, user scoping, environment configuration, AWS SDK clients, event publishing, persistence, API tests, logging and request ids.

## Standards: frontend

### Frontend conventions (`standards/frontend/conventions.md`)
How the Next.js web app is organised and talks to the API. Read in full before: feature folders, authentication and OIDC login, request credentials, NEXT_PUBLIC variables and the web image, query keys and invalidation, forms, web tests.

## Standards: global

### Global conventions (`standards/global/conventions.md`)
Repo-wide rules for every package and project. Read in full before: naming, formatting and line endings, workspace and separate npm projects, shared contracts, API error codes, environment documentation, auth modes and secrets.
