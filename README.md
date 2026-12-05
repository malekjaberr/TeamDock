# TeamDock

![CI](https://github.com/malekjaberr/TeamDock/actions/workflows/ci.yml/badge.svg)

A team collaboration and project management backend. Users organize work in
shared **workspaces**: they manage members, projects, tasks and task comments,
with per-workspace roles and strict tenant isolation.

> Built as a portfolio project for a Junior .NET Backend Developer role,
> with a focus on correct, secure and maintainable engineering over feature count.

## Features

- **Identity:** registration, login, JWT access tokens, account lockout, rate limiting on auth endpoints
- **Profile:** read and update the current user's display name
- **Workspaces:** create, list, update, archive (no hard delete)
- **Memberships:** owners add members by email and remove them; roles are per workspace (`Owner`, `Member`)
- **Projects:** CRUD-style management with status, deadline, filtering and pagination; archive instead of delete
- **Tasks:** create, update, delete, assign/reassign, filter, sort and paginate
- **Comments:** per-task discussion; authors edit and delete their own comments, owners can moderate (delete)
- **Operations:** health checks, structured JSON logging, explicit CORS, Dockerized

## Tech stack

| Area | Technology |
|---|---|
| Runtime | .NET 10, ASP.NET Core Web API (controllers) |
| Database | PostgreSQL 17, EF Core 10, Npgsql, code-first migrations |
| Auth | ASP.NET Core Identity, JWT Bearer |
| Application | MediatR (v12), FluentValidation, pipeline behaviors |
| API docs | OpenAPI + Scalar (Development only) |
| Infrastructure | Docker, Docker Compose, GitHub Actions |

## Architecture

**Modular monolith** deployed as one app with one database, organized as
**vertical slices** (one folder per use case: command, validator, handler).

```
TeamDock.Api            -> controllers, middleware, startup
TeamDock.Application    -> use cases (CQRS-lite with MediatR), abstractions
TeamDock.Domain         -> entities and business rules (no framework dependencies)
TeamDock.Infrastructure -> EF Core, Identity, JWT generation
```

Dependency direction: `Api -> Application, Infrastructure`;
`Infrastructure -> Application, Domain`; `Application -> Domain`.
The compiler enforces it through project references.

### Request flow

`HTTP -> Controller -> MediatR -> ValidationBehavior -> WorkspaceAuthorizationBehavior -> Handler -> EF Core`

### Multi-tenancy and authorization

- Every request that touches workspace data is **marked** with an interface
  (`IRequireWorkspaceMember`, `IRequireWorkspaceOwner`, `IRequireProjectMember`,
  `IRequireTaskMember`, `IRequireCommentMember`, ...).
- A pipeline behavior resolves the workspace **from the database** (never from
  client input) and checks membership and role before the handler runs.
- Non-members receive `404` (the resource's existence is not revealed);
  members with an insufficient role receive `403`.
- User identity always comes from the signed JWT through `ICurrentUser`,
  never from the request body.

## Quick start (Docker)

Requirements: Docker Desktop.

1. Copy the example environment file and fill in values:

   ```bash
   cp .env.example .env
   ```

   Set `POSTGRES_PASSWORD`, `JWT_SECRET_KEY` (at least 32 characters) and
   `CORS_ORIGINS`.

2. Start everything:

   ```bash
   docker compose up -d --build
   ```

   Migrations are applied automatically on startup (`Database__MigrateOnStartup=true`
   in Compose only).

3. Check it:

   ```bash
   curl http://localhost:8080/health/ready
   ```

The API listens on `http://localhost:8080`. API documentation (Scalar) is
available only when running in the `Development` environment.