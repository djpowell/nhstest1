SET XACT_ABORT ON;

BEGIN TRANSACTION;

IF SCHEMA_ID(N'ef') IS NULL
    THROW 50000, 'Required schema ef does not exist.', 1;

IF OBJECT_ID(N'ef.AspNetUsers', N'U') IS NOT NULL
    THROW 50001, 'Identity tables already exist; this initial deployment script is not repeatable.', 1;

CREATE TABLE [ef].[AspNetRoles]
(
    [Id] int IDENTITY(1,1) NOT NULL CONSTRAINT [PK_AspNetRoles] PRIMARY KEY,
    [Name] nvarchar(256) NULL,
    [NormalizedName] nvarchar(256) NULL,
    [ConcurrencyStamp] nvarchar(max) NULL
);

CREATE UNIQUE INDEX [RoleNameIndex] ON [ef].[AspNetRoles] ([NormalizedName]) WHERE [NormalizedName] IS NOT NULL;

CREATE TABLE [ef].[AspNetUsers]
(
    [Id] int IDENTITY(1,1) NOT NULL CONSTRAINT [PK_AspNetUsers] PRIMARY KEY,
    [UserName] nvarchar(256) NULL,
    [NormalizedUserName] nvarchar(256) NULL,
    [Email] nvarchar(256) NULL,
    [NormalizedEmail] nvarchar(256) NULL,
    [EmailConfirmed] bit NOT NULL,
    [PasswordHash] nvarchar(max) NULL,
    [SecurityStamp] nvarchar(max) NULL,
    [ConcurrencyStamp] nvarchar(max) NULL,
    [PhoneNumber] nvarchar(max) NULL,
    [PhoneNumberConfirmed] bit NOT NULL,
    [TwoFactorEnabled] bit NOT NULL,
    [LockoutEnd] datetimeoffset(7) NULL,
    [LockoutEnabled] bit NOT NULL,
    [AccessFailedCount] int NOT NULL,
    [DisplayName] nvarchar(100) NULL
);

CREATE UNIQUE INDEX [UserNameIndex] ON [ef].[AspNetUsers] ([NormalizedUserName]) WHERE [NormalizedUserName] IS NOT NULL;
CREATE INDEX [EmailIndex] ON [ef].[AspNetUsers] ([NormalizedEmail]);

CREATE TABLE [ef].[AspNetRoleClaims]
(
    [Id] int IDENTITY(1,1) NOT NULL CONSTRAINT [PK_AspNetRoleClaims] PRIMARY KEY,
    [RoleId] int NOT NULL,
    [ClaimType] nvarchar(max) NULL,
    [ClaimValue] nvarchar(max) NULL,
    CONSTRAINT [FK_AspNetRoleClaims_AspNetRoles_RoleId] FOREIGN KEY ([RoleId]) REFERENCES [ef].[AspNetRoles] ([Id]) ON DELETE CASCADE
);

CREATE INDEX [IX_AspNetRoleClaims_RoleId] ON [ef].[AspNetRoleClaims] ([RoleId]);

CREATE TABLE [ef].[AspNetUserClaims]
(
    [Id] int IDENTITY(1,1) NOT NULL CONSTRAINT [PK_AspNetUserClaims] PRIMARY KEY,
    [UserId] int NOT NULL,
    [ClaimType] nvarchar(max) NULL,
    [ClaimValue] nvarchar(max) NULL,
    CONSTRAINT [FK_AspNetUserClaims_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [ef].[AspNetUsers] ([Id]) ON DELETE CASCADE
);

CREATE INDEX [IX_AspNetUserClaims_UserId] ON [ef].[AspNetUserClaims] ([UserId]);

CREATE TABLE [ef].[AspNetUserLogins]
(
    [LoginProvider] nvarchar(128) NOT NULL,
    [ProviderKey] nvarchar(128) NOT NULL,
    [ProviderDisplayName] nvarchar(max) NULL,
    [UserId] int NOT NULL,
    CONSTRAINT [PK_AspNetUserLogins] PRIMARY KEY ([LoginProvider], [ProviderKey]),
    CONSTRAINT [FK_AspNetUserLogins_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [ef].[AspNetUsers] ([Id]) ON DELETE CASCADE
);

CREATE INDEX [IX_AspNetUserLogins_UserId] ON [ef].[AspNetUserLogins] ([UserId]);

CREATE TABLE [ef].[AspNetUserRoles]
(
    [UserId] int NOT NULL,
    [RoleId] int NOT NULL,
    CONSTRAINT [PK_AspNetUserRoles] PRIMARY KEY ([UserId], [RoleId]),
    CONSTRAINT [FK_AspNetUserRoles_AspNetRoles_RoleId] FOREIGN KEY ([RoleId]) REFERENCES [ef].[AspNetRoles] ([Id]) ON DELETE CASCADE,
    CONSTRAINT [FK_AspNetUserRoles_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [ef].[AspNetUsers] ([Id]) ON DELETE CASCADE
);

CREATE INDEX [IX_AspNetUserRoles_RoleId] ON [ef].[AspNetUserRoles] ([RoleId]);

CREATE TABLE [ef].[AspNetUserTokens]
(
    [UserId] int NOT NULL,
    [LoginProvider] nvarchar(128) NOT NULL,
    [Name] nvarchar(128) NOT NULL,
    [Value] nvarchar(max) NULL,
    CONSTRAINT [PK_AspNetUserTokens] PRIMARY KEY ([UserId], [LoginProvider], [Name]),
    CONSTRAINT [FK_AspNetUserTokens_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [ef].[AspNetUsers] ([Id]) ON DELETE CASCADE
);

IF OBJECT_ID(N'ef.SpaceRequests', N'U') IS NULL
    THROW 50002, 'Required table ef.SpaceRequests does not exist.', 1;

DELETE FROM [ef].[SpaceRequests];
DELETE FROM [ef].[Users];

IF EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = N'SpaceRequests_Users_UserId_fk')
    ALTER TABLE [ef].[SpaceRequests] DROP CONSTRAINT [SpaceRequests_Users_UserId_fk];

ALTER TABLE [ef].[SpaceRequests] WITH CHECK
    ADD CONSTRAINT [SpaceRequests_AspNetUsers_Id_fk]
    FOREIGN KEY ([RequesterUserId]) REFERENCES [ef].[AspNetUsers] ([Id]);

ALTER TABLE [ef].[SpaceRequests] CHECK CONSTRAINT [SpaceRequests_AspNetUsers_Id_fk];

COMMIT TRANSACTION;