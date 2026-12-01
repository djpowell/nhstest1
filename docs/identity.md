# ASP.NET Core Identity foundation

The server registers Identity Core, roles and Entity Framework stores using a separate `IdentityDbContext`. Its standard Identity tables are in the SQL Server `identity` schema. The integer Identity user IDs are independent of the existing `ef.Users` IDs; no legacy accounts or request ownership are migrated or linked.

## Runtime configuration

Both `IdentityDbContext` and the scaffolded business `AppDbContext` use `ConnectionStrings:DefaultConnection` for the existing SQL Server database. Configure it through the application's normal ASP.NET Core configuration, such as user secrets in development or a secure configuration provider in deployment. The server project already has a user secrets ID. The environment variable name for this setting is `ConnectionStrings__DefaultConnection`. Do not commit connection strings containing credentials or local environment files.

The design-time factory in `Server\Data\IdentityDbContextFactory.cs` uses a non-secret placeholder connection string for generating the model script; it is not the runtime configuration and script generation does not connect to that database. Keep design-time model settings consistent with runtime settings if Identity configuration changes.

## Initial database script

`database\identity.sql` is the initial SQL Server script for the database owner to review and apply manually. It conditionally creates the `identity` schema if it does not exist, then creates the seven standard Identity tables, indexes and constraints. It does not create business tables or EF migration history. The application does not apply the script or create or update the database at startup.

The schema may already exist, but the script assumes the Identity tables do not. It is not an idempotent upgrade script: do not rerun it against a database where the tables already exist. Review the target database and script before applying it; a failure can leave some objects already created.

To regenerate the initial model script for review, run the following from the repository root in PowerShell. The separate output file avoids overwriting the reviewed script:

```powershell
dotnet tool restore --tool-manifest 'dotnet-tools.json'
dotnet ef dbcontext script --project 'Server\Server.csproj' --startup-project 'Server\Server.csproj' --context 'IdentityDbContext' --output 'database\identity.generated.sql'
```

Review the generated SQL for the conditional schema creation and the seven Identity tables and related objects under `[identity]`. It should not contain business tables or EF migration history. If schema creation is missing, add the following before the table statements:

```sql
IF SCHEMA_ID(N'identity') IS NULL
    EXEC(N'CREATE SCHEMA [identity]');
GO
```

The database owner can apply the reviewed initial script using SQL Server tooling that supports `GO` batches. For example, from the repository root, using `sqlcmd` with Windows authentication and replacing the placeholders:

```powershell
sqlcmd -S '<server>' -d '<database>' -E -b -i 'database\identity.sql'
```

Use an account with the necessary permissions to create the schema and objects. Apply the script only to the intended database; the example does not run automatically.

## Future changes and limitations

Manage subsequent Identity schema changes as separately reviewed SQL change scripts for the existing database; do not rerun the initial script as an upgrade. Apply those scripts manually and keep the Identity model and database schema aligned. Do not use `EnsureCreated`, `Migrate` or `dotnet ef database update` to deploy this foundation.

Identity registration alone does not provide sign-in or secure the application. The session endpoint is still a fake implementation, request creation still uses a hard-coded owner, and the APIs are not protected by Identity authentication or authorization. No Identity accounts are seeded. When account provisioning is implemented, create users through Identity's `UserManager`, rather than copying legacy passwords or inserting plaintext passwords.