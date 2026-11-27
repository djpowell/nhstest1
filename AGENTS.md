# Repository Guidelines

## Project layout
- `Server/` is a .NET 10 minimal API using EF Core with SQL Server.
- `Client/` is a React/TypeScript application built with Vite.
- `docs/` contains documentation and development notes.
- `database/` contains database schemas and SQL.

## Change practices
- Follow existing patterns and keep changes focused.
- Do not commit secrets, credentials, or local environment files.
- The EF Core model is database-first and scaffolded. Avoid unintentionally overwriting scaffolded files; prefer partial types for customizations when practical.

## Verification
- For server changes, run `dotnet build Server/Server.csproj`.
- For client changes, run `pnpm --dir Client lint` and `pnpm --dir Client build` as applicable.
- The Vite build clears and replaces generated assets in `Server/wwwroot`; `.gitignore` excludes this directory.