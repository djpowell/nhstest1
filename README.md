# README

## MPFT Clinic Space exercise
 - David Powell dave@djpowell.net

## Description

This project is an implementation of the MPFT Clinic Space exercise.  A web service for allowing users to book clinic facilities, and for administrators to approve or reject requests.

## Installation

Run the following PowerShell commands from the repository root unless stated otherwise.

### Prerequisites

- .NET 10 SDK.
- Node.js compatible with Vite 8 (Node.js 20.19+ or 22.12+) and pnpm.
- SQL Server and a SQL client supporting `GO` batches, such as `sqlcmd` or SQL Server Management Studio (SSMS).
- An account permitted to create a database and its schema, and a separate application account permitted to access its tables.

### Building the application

```powershell
dotnet restore 'Server\Server.csproj'
pnpm --dir 'Client' install --frozen-lockfile
pnpm --dir 'Client' build
dotnet build 'Server\Server.csproj' -c Release
```

The client build replaces the contents of `Server\wwwroot`; do not store manually maintained files there. Build the client before publishing the server so that the generated assets are included:

```powershell
dotnet publish 'Server\Server.csproj' -c Release -o 'artifacts\publish'
```

### Setting up the database

The scripts create a new `SpaceRequestsDB` database and populate it with sample locations, roles, statuses and users. They are initial setup scripts, not idempotent migrations: do not rerun them on an existing database or use them as an upgrade. Review the scripts and back up any existing data before deployment. The application does not apply them automatically.

For example, with Windows authentication, replace `<server>` with your SQL Server instance and run:

```powershell
sqlcmd -S '<server>' -d 'master' -E -b -i 'database\01-create-database.sql'
```

Then run these scripts against the new database, in the order shown. Stop and investigate if any command fails; partial changes may already have been applied.

```powershell
$scripts = @(
    '02-schema.sql',
    '04a-insert-regions.sql',
    '04b-insert-sites.sql',
    '04c-insert-buildings.sql',
    '04d-insert-roles.sql',
    '04e-insert-statuses.sql',
    '05-insert-users.sql'
)
foreach ($script in $scripts) {
    sqlcmd -S '<server>' -d 'SpaceRequestsDB' -E -b -i "database\$script"
    if ($LASTEXITCODE -ne 0) { throw "SQL script failed: $script" }
}
```

Alternatively, execute the files in the same order in SSMS, selecting `master` for the first script and `SpaceRequestsDB` for the remainder. The sample users contain password hashes; provision appropriate credentials before use rather than relying on sample accounts in production. See [authentication notes](docs/notes/authentication.md).

### Configuring the application

The database context uses `ConnectionStrings:DefaultConnection`. For local development, set it using .NET user secrets; replace the server name and connection options for your environment:

```powershell
dotnet user-secrets set 'ConnectionStrings:DefaultConnection' 'Server=<server>;Database=SpaceRequestsDB;Integrated Security=True;TrustServerCertificate=True' --project 'Server\Server.csproj'
```

The example uses Windows authentication and trusts the server certificate for local development. For deployment, use an appropriately secured SQL connection and provide `ConnectionStrings__DefaultConnection` through a secure configuration provider or environment variable. Do not commit credentials or local configuration files.

The server also requires `EmailFolder:Folder`, `EmailFolder:FromName` and `EmailFolder:FromAddress`. Development settings use `Server\Emails` and example sender details. For deployment, set `EmailFolder__Folder`, `EmailFolder__FromName` and `EmailFolder__FromAddress`; the folder must be writable by the server process. Relative paths are resolved against the server content root. Emails are written as files, not sent by SMTP.

### Running the application

For development, start the API in one terminal:

```powershell
dotnet run --project 'Server\Server.csproj' --launch-profile 'http'
```

In a second terminal, start the client:

```powershell
pnpm --dir 'Client' dev
```

Open `http://127.0.0.1:5173`. Vite proxies `/api` requests to `http://127.0.0.1:5090`; keep both processes running. Stop each with Ctrl+C.

For a deployed build, configure the connection and email settings above, then change to the publish directory and run `dotnet 'Server.dll'`, or configure it as a service with the publish directory as its working directory. This ensures static assets and the relative email folder resolve correctly. Configure HTTPS and the listening endpoint for the hosting environment; outside development the session cookie requires HTTPS. For persistent sessions across restarts or multiple instances, configure shared, protected ASP.NET Core Data Protection keys as described in the [authentication notes](docs/notes/authentication.md).

## Testing

### Automated testing

From the repository root, install the client dependencies and run both test suites:

```powershell
pnpm --dir 'Client' install --frozen-lockfile
pnpm --dir 'Client' test
dotnet test 'Server\Tests\Server.Tests.csproj'
```

The client tests use Vitest. The server tests use an in-memory database and do not require SQL Server. Run the server test project directly: it is not included in the solution file.

### Manual testing

TODO

- TODO describe how email can be tested manually


## Links

### Design discussion

[DESIGN.md](docs/design/DESIGN.md)

### Screenshots

[SCREENSHOTS.md](docs/screenshots/SCREENSHOTS.md)
