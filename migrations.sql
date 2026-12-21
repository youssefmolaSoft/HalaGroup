IF OBJECT_ID(N'[__EFMigrationsHistory]') IS NULL
BEGIN
    CREATE TABLE [__EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );
END;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129143855_InitialExhibitionSchema'
)
BEGIN
    CREATE TABLE [Sectors] (
        [Id] uniqueidentifier NOT NULL,
        [IconUrl] nvarchar(500) NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [LastModifiedAtUtc] datetime2 NULL,
        [LastModifiedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_Sectors] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129143855_InitialExhibitionSchema'
)
BEGIN
    CREATE TABLE [Venues] (
        [Id] uniqueidentifier NOT NULL,
        [WebsiteUrl] nvarchar(500) NULL,
        [Latitude] nvarchar(50) NULL,
        [Longitude] nvarchar(50) NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [LastModifiedAtUtc] datetime2 NULL,
        [LastModifiedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_Venues] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129143855_InitialExhibitionSchema'
)
BEGIN
    CREATE TABLE [SectorTranslations] (
        [Id] uniqueidentifier NOT NULL,
        [SectorId] uniqueidentifier NOT NULL,
        [Locale] nvarchar(10) NOT NULL,
        [Name] nvarchar(250) NOT NULL,
        [Slug] nvarchar(250) NOT NULL,
        CONSTRAINT [PK_SectorTranslations] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_SectorTranslations_Sectors_SectorId] FOREIGN KEY ([SectorId]) REFERENCES [Sectors] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129143855_InitialExhibitionSchema'
)
BEGIN
    CREATE TABLE [Exhibitions] (
        [Id] uniqueidentifier NOT NULL,
        [StartDate] date NOT NULL,
        [EndDate] date NOT NULL,
        [TimeZoneId] nvarchar(100) NOT NULL DEFAULT N'Europe/Istanbul',
        [OpeningHours] nvarchar(200) NULL,
        [EditionYear] int NOT NULL,
        [EditionNumber] int NULL,
        [Status] int NOT NULL,
        [IsFeatured] bit NOT NULL,
        [VenueId] uniqueidentifier NOT NULL,
        [LogoUrl] nvarchar(500) NULL,
        [CoverImageUrl] nvarchar(500) NULL,
        [Gallery] nvarchar(max) NOT NULL,
        [FloorPlanUrl] nvarchar(500) NULL,
        [OfficialWebsiteUrl] nvarchar(500) NULL,
        [OrganizerName] nvarchar(200) NULL,
        [BoothBookingOpen] bit NOT NULL,
        [VisitorRegistrationOpen] bit NOT NULL,
        [BoothPriceFrom] decimal(18,2) NULL,
        [Currency] nvarchar(3) NULL,
        [ExpectedVisitors] int NULL,
        [ExhibitorsCount] int NULL,
        [CountriesCount] int NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [LastModifiedAtUtc] datetime2 NULL,
        [LastModifiedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_Exhibitions] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Exhibitions_Venues_VenueId] FOREIGN KEY ([VenueId]) REFERENCES [Venues] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129143855_InitialExhibitionSchema'
)
BEGIN
    CREATE TABLE [VenueTranslations] (
        [Id] uniqueidentifier NOT NULL,
        [VenueId] uniqueidentifier NOT NULL,
        [Locale] nvarchar(10) NOT NULL,
        [Name] nvarchar(250) NOT NULL,
        [Address] nvarchar(500) NOT NULL,
        [City] nvarchar(100) NOT NULL,
        [Country] nvarchar(100) NOT NULL,
        CONSTRAINT [PK_VenueTranslations] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_VenueTranslations_Venues_VenueId] FOREIGN KEY ([VenueId]) REFERENCES [Venues] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129143855_InitialExhibitionSchema'
)
BEGIN
    CREATE TABLE [ExhibitionSectors] (
        [ExhibitionId] uniqueidentifier NOT NULL,
        [SectorId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_ExhibitionSectors] PRIMARY KEY ([ExhibitionId], [SectorId]),
        CONSTRAINT [FK_ExhibitionSectors_Exhibitions_ExhibitionId] FOREIGN KEY ([ExhibitionId]) REFERENCES [Exhibitions] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_ExhibitionSectors_Sectors_SectorId] FOREIGN KEY ([SectorId]) REFERENCES [Sectors] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129143855_InitialExhibitionSchema'
)
BEGIN
    CREATE TABLE [ExhibitionTranslations] (
        [Id] uniqueidentifier NOT NULL,
        [ExhibitionId] uniqueidentifier NOT NULL,
        [Locale] nvarchar(10) NOT NULL,
        [Name] nvarchar(250) NOT NULL,
        [Slug] nvarchar(250) NOT NULL,
        [ShortDescription] nvarchar(160) NULL,
        [Description] nvarchar(max) NULL,
        [Highlights] nvarchar(max) NOT NULL,
        [ExhibitorProfile] nvarchar(max) NULL,
        [VisitorProfile] nvarchar(max) NULL,
        [SeoTitle] nvarchar(100) NULL,
        [SeoDescription] nvarchar(200) NULL,
        CONSTRAINT [PK_ExhibitionTranslations] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_ExhibitionTranslations_Exhibitions_ExhibitionId] FOREIGN KEY ([ExhibitionId]) REFERENCES [Exhibitions] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129143855_InitialExhibitionSchema'
)
BEGIN
    CREATE INDEX [IX_Exhibitions_IsFeatured] ON [Exhibitions] ([IsFeatured]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129143855_InitialExhibitionSchema'
)
BEGIN
    CREATE INDEX [IX_Exhibitions_StartDate_EndDate] ON [Exhibitions] ([StartDate], [EndDate]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129143855_InitialExhibitionSchema'
)
BEGIN
    CREATE INDEX [IX_Exhibitions_Status] ON [Exhibitions] ([Status]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129143855_InitialExhibitionSchema'
)
BEGIN
    CREATE INDEX [IX_Exhibitions_VenueId] ON [Exhibitions] ([VenueId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129143855_InitialExhibitionSchema'
)
BEGIN
    CREATE INDEX [IX_ExhibitionSectors_SectorId] ON [ExhibitionSectors] ([SectorId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129143855_InitialExhibitionSchema'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ExhibitionTranslations_ExhibitionId_Locale] ON [ExhibitionTranslations] ([ExhibitionId], [Locale]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129143855_InitialExhibitionSchema'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ExhibitionTranslations_Locale_Slug] ON [ExhibitionTranslations] ([Locale], [Slug]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129143855_InitialExhibitionSchema'
)
BEGIN
    CREATE INDEX [IX_ExhibitionTranslations_Slug] ON [ExhibitionTranslations] ([Slug]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129143855_InitialExhibitionSchema'
)
BEGIN
    CREATE UNIQUE INDEX [IX_SectorTranslations_Locale_Slug] ON [SectorTranslations] ([Locale], [Slug]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129143855_InitialExhibitionSchema'
)
BEGIN
    CREATE UNIQUE INDEX [IX_SectorTranslations_SectorId_Locale] ON [SectorTranslations] ([SectorId], [Locale]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129143855_InitialExhibitionSchema'
)
BEGIN
    CREATE INDEX [IX_VenueTranslations_City] ON [VenueTranslations] ([City]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129143855_InitialExhibitionSchema'
)
BEGIN
    CREATE UNIQUE INDEX [IX_VenueTranslations_VenueId_Locale] ON [VenueTranslations] ([VenueId], [Locale]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129143855_InitialExhibitionSchema'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261129143855_InitialExhibitionSchema', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    CREATE TABLE [Roles] (
        [Id] uniqueidentifier NOT NULL,
        [Description] nvarchar(256) NULL,
        [Name] nvarchar(256) NULL,
        [NormalizedName] nvarchar(256) NULL,
        [ConcurrencyStamp] nvarchar(max) NULL,
        CONSTRAINT [PK_Roles] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    CREATE TABLE [SecurityAuditLogs] (
        [Id] uniqueidentifier NOT NULL,
        [UserId] uniqueidentifier NULL,
        [UserEmail] nvarchar(256) NULL,
        [EventType] nvarchar(64) NOT NULL,
        [IpAddress] nvarchar(64) NOT NULL,
        [UserAgent] nvarchar(512) NOT NULL,
        [Details] nvarchar(2000) NULL,
        [TimestampUtc] datetime2 NOT NULL,
        CONSTRAINT [PK_SecurityAuditLogs] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    CREATE TABLE [Users] (
        [Id] uniqueidentifier NOT NULL,
        [FullName] nvarchar(150) NOT NULL,
        [IsActive] bit NOT NULL,
        [InvitedAtUtc] datetime2 NULL,
        [InviteAcceptedAtUtc] datetime2 NULL,
        [CreatedByAdminId] uniqueidentifier NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        [UserName] nvarchar(256) NULL,
        [NormalizedUserName] nvarchar(256) NULL,
        [Email] nvarchar(256) NOT NULL,
        [NormalizedEmail] nvarchar(256) NULL,
        [EmailConfirmed] bit NOT NULL,
        [PasswordHash] nvarchar(max) NULL,
        [SecurityStamp] nvarchar(max) NULL,
        [ConcurrencyStamp] nvarchar(max) NULL,
        [PhoneNumber] nvarchar(max) NULL,
        [PhoneNumberConfirmed] bit NOT NULL,
        [TwoFactorEnabled] bit NOT NULL,
        [LockoutEnd] datetimeoffset NULL,
        [LockoutEnabled] bit NOT NULL,
        [AccessFailedCount] int NOT NULL,
        CONSTRAINT [PK_Users] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    CREATE TABLE [RoleClaims] (
        [Id] int NOT NULL IDENTITY,
        [RoleId] uniqueidentifier NOT NULL,
        [ClaimType] nvarchar(max) NULL,
        [ClaimValue] nvarchar(max) NULL,
        CONSTRAINT [PK_RoleClaims] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_RoleClaims_Roles_RoleId] FOREIGN KEY ([RoleId]) REFERENCES [Roles] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    CREATE TABLE [RefreshTokens] (
        [Id] uniqueidentifier NOT NULL,
        [UserId] uniqueidentifier NOT NULL,
        [TokenHash] nvarchar(128) NOT NULL,
        [JwtId] nvarchar(128) NOT NULL,
        [FamilyId] uniqueidentifier NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        [ExpiresAtUtc] datetime2 NOT NULL,
        [RevokedAtUtc] datetime2 NULL,
        [ReplacedByTokenId] uniqueidentifier NULL,
        [CreatedByIp] nvarchar(64) NOT NULL,
        [UserAgent] nvarchar(512) NOT NULL,
        [RevocationReason] nvarchar(256) NULL,
        CONSTRAINT [PK_RefreshTokens] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_RefreshTokens_RefreshTokens_ReplacedByTokenId] FOREIGN KEY ([ReplacedByTokenId]) REFERENCES [RefreshTokens] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_RefreshTokens_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    CREATE TABLE [UserClaims] (
        [Id] int NOT NULL IDENTITY,
        [UserId] uniqueidentifier NOT NULL,
        [ClaimType] nvarchar(max) NULL,
        [ClaimValue] nvarchar(max) NULL,
        CONSTRAINT [PK_UserClaims] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_UserClaims_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    CREATE TABLE [UserLogins] (
        [LoginProvider] nvarchar(450) NOT NULL,
        [ProviderKey] nvarchar(450) NOT NULL,
        [ProviderDisplayName] nvarchar(max) NULL,
        [UserId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_UserLogins] PRIMARY KEY ([LoginProvider], [ProviderKey]),
        CONSTRAINT [FK_UserLogins_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    CREATE TABLE [UserRoles] (
        [UserId] uniqueidentifier NOT NULL,
        [RoleId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_UserRoles] PRIMARY KEY ([UserId], [RoleId]),
        CONSTRAINT [FK_UserRoles_Roles_RoleId] FOREIGN KEY ([RoleId]) REFERENCES [Roles] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_UserRoles_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    CREATE TABLE [UserTokens] (
        [UserId] uniqueidentifier NOT NULL,
        [LoginProvider] nvarchar(450) NOT NULL,
        [Name] nvarchar(450) NOT NULL,
        [Value] nvarchar(max) NULL,
        CONSTRAINT [PK_UserTokens] PRIMARY KEY ([UserId], [LoginProvider], [Name]),
        CONSTRAINT [FK_UserTokens_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    CREATE INDEX [IX_RefreshTokens_FamilyId] ON [RefreshTokens] ([FamilyId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    CREATE INDEX [IX_RefreshTokens_ReplacedByTokenId] ON [RefreshTokens] ([ReplacedByTokenId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    CREATE UNIQUE INDEX [IX_RefreshTokens_TokenHash] ON [RefreshTokens] ([TokenHash]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    CREATE INDEX [IX_RefreshTokens_UserId] ON [RefreshTokens] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    CREATE INDEX [IX_RoleClaims_RoleId] ON [RoleClaims] ([RoleId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [RoleNameIndex] ON [Roles] ([NormalizedName]) WHERE [NormalizedName] IS NOT NULL');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    CREATE INDEX [IX_SecurityAuditLogs_EventType] ON [SecurityAuditLogs] ([EventType]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    CREATE INDEX [IX_SecurityAuditLogs_TimestampUtc] ON [SecurityAuditLogs] ([TimestampUtc]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    CREATE INDEX [IX_SecurityAuditLogs_UserId] ON [SecurityAuditLogs] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    CREATE INDEX [IX_UserClaims_UserId] ON [UserClaims] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    CREATE INDEX [IX_UserLogins_UserId] ON [UserLogins] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    CREATE INDEX [IX_UserRoles_RoleId] ON [UserRoles] ([RoleId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    CREATE INDEX [EmailIndex] ON [Users] ([NormalizedEmail]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [UserNameIndex] ON [Users] ([NormalizedUserName]) WHERE [NormalizedUserName] IS NOT NULL');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129223314_AddIdentityAndAuthTables'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261129223314_AddIdentityAndAuthTables', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201010730_AddSiteHeroSettings'
)
BEGIN
    CREATE TABLE [SiteHeroSettings] (
        [Id] uniqueidentifier NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [LastModifiedAtUtc] datetime2 NULL,
        [LastModifiedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_SiteHeroSettings] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201010730_AddSiteHeroSettings'
)
BEGIN
    CREATE TABLE [SiteHeroTranslations] (
        [Id] uniqueidentifier NOT NULL,
        [SiteHeroSettingId] uniqueidentifier NOT NULL,
        [Locale] nvarchar(10) NOT NULL,
        [Badge] nvarchar(200) NOT NULL,
        [TitlePart1] nvarchar(150) NOT NULL,
        [TitleHighlight] nvarchar(150) NOT NULL,
        [TitlePart2] nvarchar(150) NOT NULL,
        [Description] nvarchar(1000) NOT NULL,
        CONSTRAINT [PK_SiteHeroTranslations] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_SiteHeroTranslations_SiteHeroSettings_SiteHeroSettingId] FOREIGN KEY ([SiteHeroSettingId]) REFERENCES [SiteHeroSettings] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201010730_AddSiteHeroSettings'
)
BEGIN
    CREATE UNIQUE INDEX [IX_SiteHeroTranslations_SiteHeroSettingId_Locale] ON [SiteHeroTranslations] ([SiteHeroSettingId], [Locale]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201010730_AddSiteHeroSettings'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261201010730_AddSiteHeroSettings', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201021839_AddVisitorServices'
)
BEGIN
    CREATE TABLE [VisitorServices] (
        [Id] uniqueidentifier NOT NULL,
        [Slug] nvarchar(150) NOT NULL,
        [IconUrl] nvarchar(500) NULL,
        [DisplayOrder] int NOT NULL,
        [IsActive] bit NOT NULL DEFAULT CAST(0 AS bit),
        [CreatedAtUtc] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [LastModifiedAtUtc] datetime2 NULL,
        [LastModifiedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_VisitorServices] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201021839_AddVisitorServices'
)
BEGIN
    CREATE TABLE [ExhibitionVisitorServices] (
        [ExhibitionId] uniqueidentifier NOT NULL,
        [VisitorServiceId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_ExhibitionVisitorServices] PRIMARY KEY ([ExhibitionId], [VisitorServiceId]),
        CONSTRAINT [FK_ExhibitionVisitorServices_Exhibitions_ExhibitionId] FOREIGN KEY ([ExhibitionId]) REFERENCES [Exhibitions] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_ExhibitionVisitorServices_VisitorServices_VisitorServiceId] FOREIGN KEY ([VisitorServiceId]) REFERENCES [VisitorServices] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201021839_AddVisitorServices'
)
BEGIN
    CREATE TABLE [VisitorServiceTranslations] (
        [Id] uniqueidentifier NOT NULL,
        [VisitorServiceId] uniqueidentifier NOT NULL,
        [Locale] nvarchar(10) NOT NULL,
        [Name] nvarchar(250) NOT NULL,
        [Description] nvarchar(500) NULL,
        CONSTRAINT [PK_VisitorServiceTranslations] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_VisitorServiceTranslations_VisitorServices_VisitorServiceId] FOREIGN KEY ([VisitorServiceId]) REFERENCES [VisitorServices] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201021839_AddVisitorServices'
)
BEGIN
    CREATE INDEX [IX_ExhibitionVisitorServices_VisitorServiceId] ON [ExhibitionVisitorServices] ([VisitorServiceId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201021839_AddVisitorServices'
)
BEGIN
    CREATE INDEX [IX_VisitorServices_IsActive_DisplayOrder] ON [VisitorServices] ([IsActive], [DisplayOrder]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201021839_AddVisitorServices'
)
BEGIN
    CREATE UNIQUE INDEX [IX_VisitorServices_Slug] ON [VisitorServices] ([Slug]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201021839_AddVisitorServices'
)
BEGIN
    CREATE UNIQUE INDEX [IX_VisitorServiceTranslations_VisitorServiceId_Locale] ON [VisitorServiceTranslations] ([VisitorServiceId], [Locale]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201021839_AddVisitorServices'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261201021839_AddVisitorServices', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202012731_AddUserProfileAndSessionLastUsed'
)
BEGIN
    DECLARE @var nvarchar(max);
    SELECT @var = QUOTENAME([d].[name])
    FROM [sys].[default_constraints] [d]
    INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
    WHERE ([d].[parent_object_id] = OBJECT_ID(N'[Users]') AND [c].[name] = N'PhoneNumber');
    IF @var IS NOT NULL EXEC(N'ALTER TABLE [Users] DROP CONSTRAINT ' + @var + ';');
    ALTER TABLE [Users] ALTER COLUMN [PhoneNumber] nvarchar(30) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202012731_AddUserProfileAndSessionLastUsed'
)
BEGIN
    ALTER TABLE [Users] ADD [AvatarThumbnailUrl] nvarchar(500) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202012731_AddUserProfileAndSessionLastUsed'
)
BEGIN
    ALTER TABLE [Users] ADD [AvatarUrl] nvarchar(500) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202012731_AddUserProfileAndSessionLastUsed'
)
BEGIN
    ALTER TABLE [Users] ADD [JobTitle] nvarchar(120) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202012731_AddUserProfileAndSessionLastUsed'
)
BEGIN
    ALTER TABLE [Users] ADD [PreferredLocale] nvarchar(10) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202012731_AddUserProfileAndSessionLastUsed'
)
BEGIN
    ALTER TABLE [Users] ADD [PreferredTheme] nvarchar(16) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202012731_AddUserProfileAndSessionLastUsed'
)
BEGIN
    ALTER TABLE [RefreshTokens] ADD [LastUsedAtUtc] datetime2 NOT NULL DEFAULT '0001-01-01T00:00:00.0000000';
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202012731_AddUserProfileAndSessionLastUsed'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261202012731_AddUserProfileAndSessionLastUsed', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202022009_SimplifyExhibitionEntity'
)
BEGIN

    UPDATE et
    SET [Description] =
        CASE
            WHEN NULLIF(LTRIM(RTRIM(ISNULL(et.[Description], N''))), N'') IS NULL
                THEN N'<ul>' + items.ListHtml + N'</ul>'
            ELSE et.[Description] + N'<ul>' + items.ListHtml + N'</ul>'
        END
    FROM [ExhibitionTranslations] AS et
    CROSS APPLY (
        SELECT STRING_AGG(
            N'<li>' + REPLACE(REPLACE(REPLACE(LTRIM(RTRIM(j.[value])), N'&', N'&amp;'), N'<', N'&lt;'), N'>', N'&gt;') + N'</li>',
            N''
        ) AS ListHtml
        FROM OPENJSON(et.[Highlights]) AS j
        WHERE NULLIF(LTRIM(RTRIM(j.[value])), N'') IS NOT NULL
    ) AS items
    WHERE et.[Highlights] IS NOT NULL
      AND ISJSON(et.[Highlights]) = 1
      AND items.ListHtml IS NOT NULL;

END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202022009_SimplifyExhibitionEntity'
)
BEGIN
    DECLARE @var1 nvarchar(max);
    SELECT @var1 = QUOTENAME([d].[name])
    FROM [sys].[default_constraints] [d]
    INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
    WHERE ([d].[parent_object_id] = OBJECT_ID(N'[ExhibitionTranslations]') AND [c].[name] = N'ExhibitorProfile');
    IF @var1 IS NOT NULL EXEC(N'ALTER TABLE [ExhibitionTranslations] DROP CONSTRAINT ' + @var1 + ';');
    ALTER TABLE [ExhibitionTranslations] DROP COLUMN [ExhibitorProfile];
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202022009_SimplifyExhibitionEntity'
)
BEGIN
    DECLARE @var2 nvarchar(max);
    SELECT @var2 = QUOTENAME([d].[name])
    FROM [sys].[default_constraints] [d]
    INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
    WHERE ([d].[parent_object_id] = OBJECT_ID(N'[ExhibitionTranslations]') AND [c].[name] = N'Highlights');
    IF @var2 IS NOT NULL EXEC(N'ALTER TABLE [ExhibitionTranslations] DROP CONSTRAINT ' + @var2 + ';');
    ALTER TABLE [ExhibitionTranslations] DROP COLUMN [Highlights];
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202022009_SimplifyExhibitionEntity'
)
BEGIN
    DECLARE @var3 nvarchar(max);
    SELECT @var3 = QUOTENAME([d].[name])
    FROM [sys].[default_constraints] [d]
    INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
    WHERE ([d].[parent_object_id] = OBJECT_ID(N'[ExhibitionTranslations]') AND [c].[name] = N'VisitorProfile');
    IF @var3 IS NOT NULL EXEC(N'ALTER TABLE [ExhibitionTranslations] DROP CONSTRAINT ' + @var3 + ';');
    ALTER TABLE [ExhibitionTranslations] DROP COLUMN [VisitorProfile];
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202022009_SimplifyExhibitionEntity'
)
BEGIN
    DECLARE @var4 nvarchar(max);
    SELECT @var4 = QUOTENAME([d].[name])
    FROM [sys].[default_constraints] [d]
    INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
    WHERE ([d].[parent_object_id] = OBJECT_ID(N'[Exhibitions]') AND [c].[name] = N'BoothBookingOpen');
    IF @var4 IS NOT NULL EXEC(N'ALTER TABLE [Exhibitions] DROP CONSTRAINT ' + @var4 + ';');
    ALTER TABLE [Exhibitions] DROP COLUMN [BoothBookingOpen];
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202022009_SimplifyExhibitionEntity'
)
BEGIN
    DECLARE @var5 nvarchar(max);
    SELECT @var5 = QUOTENAME([d].[name])
    FROM [sys].[default_constraints] [d]
    INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
    WHERE ([d].[parent_object_id] = OBJECT_ID(N'[Exhibitions]') AND [c].[name] = N'BoothPriceFrom');
    IF @var5 IS NOT NULL EXEC(N'ALTER TABLE [Exhibitions] DROP CONSTRAINT ' + @var5 + ';');
    ALTER TABLE [Exhibitions] DROP COLUMN [BoothPriceFrom];
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202022009_SimplifyExhibitionEntity'
)
BEGIN
    DECLARE @var6 nvarchar(max);
    SELECT @var6 = QUOTENAME([d].[name])
    FROM [sys].[default_constraints] [d]
    INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
    WHERE ([d].[parent_object_id] = OBJECT_ID(N'[Exhibitions]') AND [c].[name] = N'CountriesCount');
    IF @var6 IS NOT NULL EXEC(N'ALTER TABLE [Exhibitions] DROP CONSTRAINT ' + @var6 + ';');
    ALTER TABLE [Exhibitions] DROP COLUMN [CountriesCount];
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202022009_SimplifyExhibitionEntity'
)
BEGIN
    DECLARE @var7 nvarchar(max);
    SELECT @var7 = QUOTENAME([d].[name])
    FROM [sys].[default_constraints] [d]
    INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
    WHERE ([d].[parent_object_id] = OBJECT_ID(N'[Exhibitions]') AND [c].[name] = N'Currency');
    IF @var7 IS NOT NULL EXEC(N'ALTER TABLE [Exhibitions] DROP CONSTRAINT ' + @var7 + ';');
    ALTER TABLE [Exhibitions] DROP COLUMN [Currency];
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202022009_SimplifyExhibitionEntity'
)
BEGIN
    DECLARE @var8 nvarchar(max);
    SELECT @var8 = QUOTENAME([d].[name])
    FROM [sys].[default_constraints] [d]
    INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
    WHERE ([d].[parent_object_id] = OBJECT_ID(N'[Exhibitions]') AND [c].[name] = N'EditionYear');
    IF @var8 IS NOT NULL EXEC(N'ALTER TABLE [Exhibitions] DROP CONSTRAINT ' + @var8 + ';');
    ALTER TABLE [Exhibitions] DROP COLUMN [EditionYear];
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202022009_SimplifyExhibitionEntity'
)
BEGIN
    DECLARE @var9 nvarchar(max);
    SELECT @var9 = QUOTENAME([d].[name])
    FROM [sys].[default_constraints] [d]
    INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
    WHERE ([d].[parent_object_id] = OBJECT_ID(N'[Exhibitions]') AND [c].[name] = N'ExhibitorsCount');
    IF @var9 IS NOT NULL EXEC(N'ALTER TABLE [Exhibitions] DROP CONSTRAINT ' + @var9 + ';');
    ALTER TABLE [Exhibitions] DROP COLUMN [ExhibitorsCount];
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202022009_SimplifyExhibitionEntity'
)
BEGIN
    DECLARE @var10 nvarchar(max);
    SELECT @var10 = QUOTENAME([d].[name])
    FROM [sys].[default_constraints] [d]
    INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
    WHERE ([d].[parent_object_id] = OBJECT_ID(N'[Exhibitions]') AND [c].[name] = N'ExpectedVisitors');
    IF @var10 IS NOT NULL EXEC(N'ALTER TABLE [Exhibitions] DROP CONSTRAINT ' + @var10 + ';');
    ALTER TABLE [Exhibitions] DROP COLUMN [ExpectedVisitors];
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202022009_SimplifyExhibitionEntity'
)
BEGIN
    DECLARE @var11 nvarchar(max);
    SELECT @var11 = QUOTENAME([d].[name])
    FROM [sys].[default_constraints] [d]
    INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
    WHERE ([d].[parent_object_id] = OBJECT_ID(N'[Exhibitions]') AND [c].[name] = N'LogoUrl');
    IF @var11 IS NOT NULL EXEC(N'ALTER TABLE [Exhibitions] DROP CONSTRAINT ' + @var11 + ';');
    ALTER TABLE [Exhibitions] DROP COLUMN [LogoUrl];
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202022009_SimplifyExhibitionEntity'
)
BEGIN
    DECLARE @var12 nvarchar(max);
    SELECT @var12 = QUOTENAME([d].[name])
    FROM [sys].[default_constraints] [d]
    INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
    WHERE ([d].[parent_object_id] = OBJECT_ID(N'[Exhibitions]') AND [c].[name] = N'VisitorRegistrationOpen');
    IF @var12 IS NOT NULL EXEC(N'ALTER TABLE [Exhibitions] DROP CONSTRAINT ' + @var12 + ';');
    ALTER TABLE [Exhibitions] DROP COLUMN [VisitorRegistrationOpen];
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202022009_SimplifyExhibitionEntity'
)
BEGIN
    EXEC sp_rename N'[Exhibitions].[FloorPlanUrl]', N'BrochureUrl', 'COLUMN';
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202022009_SimplifyExhibitionEntity'
)
BEGIN
    ALTER TABLE [Exhibitions] ADD [ContactPersonName] nvarchar(150) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202022009_SimplifyExhibitionEntity'
)
BEGIN
    ALTER TABLE [Exhibitions] ADD [ContactPhone] nvarchar(20) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202022009_SimplifyExhibitionEntity'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261202022009_SimplifyExhibitionEntity', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202053048_AddAboutPageSchema'
)
BEGIN
    CREATE TABLE [AboutPages] (
        [Id] uniqueidentifier NOT NULL,
        [HeroImageUrl] nvarchar(500) NULL,
        [HeroThumbUrl] nvarchar(500) NULL,
        [StoryImageUrl] nvarchar(500) NULL,
        [StoryThumbUrl] nvarchar(500) NULL,
        [IsPublished] bit NOT NULL DEFAULT CAST(0 AS bit),
        [RowVersion] nvarchar(64) NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [LastModifiedAtUtc] datetime2 NULL,
        [LastModifiedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_AboutPages] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202053048_AddAboutPageSchema'
)
BEGIN
    CREATE TABLE [AboutPageImages] (
        [Id] uniqueidentifier NOT NULL,
        [AboutPageId] uniqueidentifier NOT NULL,
        [ImageUrl] nvarchar(500) NOT NULL,
        [ThumbUrl] nvarchar(500) NOT NULL,
        [Width] int NOT NULL,
        [Height] int NOT NULL,
        [DisplayOrder] int NOT NULL,
        CONSTRAINT [PK_AboutPageImages] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AboutPageImages_AboutPages_AboutPageId] FOREIGN KEY ([AboutPageId]) REFERENCES [AboutPages] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202053048_AddAboutPageSchema'
)
BEGIN
    CREATE TABLE [AboutPageTranslations] (
        [Id] uniqueidentifier NOT NULL,
        [AboutPageId] uniqueidentifier NOT NULL,
        [Locale] nvarchar(10) NOT NULL,
        [Title] nvarchar(200) NOT NULL,
        [Subtitle] nvarchar(500) NULL,
        [Story] nvarchar(max) NULL,
        [Vision] nvarchar(1000) NULL,
        [Mission] nvarchar(1000) NULL,
        [SeoTitle] nvarchar(200) NULL,
        [SeoDescription] nvarchar(500) NULL,
        CONSTRAINT [PK_AboutPageTranslations] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AboutPageTranslations_AboutPages_AboutPageId] FOREIGN KEY ([AboutPageId]) REFERENCES [AboutPages] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202053048_AddAboutPageSchema'
)
BEGIN
    CREATE TABLE [AboutValues] (
        [Id] uniqueidentifier NOT NULL,
        [AboutPageId] uniqueidentifier NOT NULL,
        [IconKey] nvarchar(64) NOT NULL,
        [DisplayOrder] int NOT NULL,
        CONSTRAINT [PK_AboutValues] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AboutValues_AboutPages_AboutPageId] FOREIGN KEY ([AboutPageId]) REFERENCES [AboutPages] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202053048_AddAboutPageSchema'
)
BEGIN
    CREATE TABLE [AboutPageImageTranslations] (
        [Id] uniqueidentifier NOT NULL,
        [AboutPageImageId] uniqueidentifier NOT NULL,
        [Locale] nvarchar(10) NOT NULL,
        [Caption] nvarchar(300) NULL,
        [AltText] nvarchar(300) NULL,
        CONSTRAINT [PK_AboutPageImageTranslations] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AboutPageImageTranslations_AboutPageImages_AboutPageImageId] FOREIGN KEY ([AboutPageImageId]) REFERENCES [AboutPageImages] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202053048_AddAboutPageSchema'
)
BEGIN
    CREATE TABLE [AboutValueTranslations] (
        [Id] uniqueidentifier NOT NULL,
        [AboutValueId] uniqueidentifier NOT NULL,
        [Locale] nvarchar(10) NOT NULL,
        [Title] nvarchar(150) NOT NULL,
        [Description] nvarchar(500) NULL,
        CONSTRAINT [PK_AboutValueTranslations] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AboutValueTranslations_AboutValues_AboutValueId] FOREIGN KEY ([AboutValueId]) REFERENCES [AboutValues] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202053048_AddAboutPageSchema'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'CreatedAtUtc', N'CreatedBy', N'HeroImageUrl', N'HeroThumbUrl', N'LastModifiedAtUtc', N'LastModifiedBy', N'RowVersion', N'StoryImageUrl', N'StoryThumbUrl') AND [object_id] = OBJECT_ID(N'[AboutPages]'))
        SET IDENTITY_INSERT [AboutPages] ON;
    EXEC(N'INSERT INTO [AboutPages] ([Id], [CreatedAtUtc], [CreatedBy], [HeroImageUrl], [HeroThumbUrl], [LastModifiedAtUtc], [LastModifiedBy], [RowVersion], [StoryImageUrl], [StoryThumbUrl])
    VALUES (''aaaa0001-0000-0000-0000-000000000001'', ''2026-12-01T00:00:00.0000000Z'', N''system-migration'', NULL, NULL, NULL, NULL, N''about-v1'', NULL, NULL)');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'CreatedAtUtc', N'CreatedBy', N'HeroImageUrl', N'HeroThumbUrl', N'LastModifiedAtUtc', N'LastModifiedBy', N'RowVersion', N'StoryImageUrl', N'StoryThumbUrl') AND [object_id] = OBJECT_ID(N'[AboutPages]'))
        SET IDENTITY_INSERT [AboutPages] OFF;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202053048_AddAboutPageSchema'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'AboutPageId', N'Locale', N'Mission', N'SeoDescription', N'SeoTitle', N'Story', N'Subtitle', N'Title', N'Vision') AND [object_id] = OBJECT_ID(N'[AboutPageTranslations]'))
        SET IDENTITY_INSERT [AboutPageTranslations] ON;
    EXEC(N'INSERT INTO [AboutPageTranslations] ([Id], [AboutPageId], [Locale], [Mission], [SeoDescription], [SeoTitle], [Story], [Subtitle], [Title], [Vision])
    VALUES (''aaaa0001-0000-0000-0000-000000000011'', ''aaaa0001-0000-0000-0000-000000000001'', N''ar'', NULL, NULL, NULL, NULL, NULL, N'''', NULL),
    (''aaaa0001-0000-0000-0000-000000000012'', ''aaaa0001-0000-0000-0000-000000000001'', N''en'', NULL, NULL, NULL, NULL, NULL, N'''', NULL),
    (''aaaa0001-0000-0000-0000-000000000013'', ''aaaa0001-0000-0000-0000-000000000001'', N''tr'', NULL, NULL, NULL, NULL, NULL, N'''', NULL)');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'AboutPageId', N'Locale', N'Mission', N'SeoDescription', N'SeoTitle', N'Story', N'Subtitle', N'Title', N'Vision') AND [object_id] = OBJECT_ID(N'[AboutPageTranslations]'))
        SET IDENTITY_INSERT [AboutPageTranslations] OFF;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202053048_AddAboutPageSchema'
)
BEGIN
    CREATE INDEX [IX_AboutPageImages_AboutPageId_DisplayOrder] ON [AboutPageImages] ([AboutPageId], [DisplayOrder]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202053048_AddAboutPageSchema'
)
BEGIN
    CREATE UNIQUE INDEX [IX_AboutPageImageTranslations_AboutPageImageId_Locale] ON [AboutPageImageTranslations] ([AboutPageImageId], [Locale]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202053048_AddAboutPageSchema'
)
BEGIN
    CREATE UNIQUE INDEX [IX_AboutPageTranslations_AboutPageId_Locale] ON [AboutPageTranslations] ([AboutPageId], [Locale]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202053048_AddAboutPageSchema'
)
BEGIN
    CREATE INDEX [IX_AboutValues_AboutPageId_DisplayOrder] ON [AboutValues] ([AboutPageId], [DisplayOrder]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202053048_AddAboutPageSchema'
)
BEGIN
    CREATE UNIQUE INDEX [IX_AboutValueTranslations_AboutValueId_Locale] ON [AboutValueTranslations] ([AboutValueId], [Locale]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202053048_AddAboutPageSchema'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261202053048_AddAboutPageSchema', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203202310_AddSiteSettingsSchema'
)
BEGIN
    CREATE TABLE [SiteSettings] (
        [Id] uniqueidentifier NOT NULL,
        [Phone] nvarchar(20) NULL,
        [Email] nvarchar(254) NULL,
        [WhatsAppNumber] nvarchar(20) NULL,
        [RowVersion] nvarchar(64) NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [LastModifiedAtUtc] datetime2 NULL,
        [LastModifiedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_SiteSettings] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203202310_AddSiteSettingsSchema'
)
BEGIN
    CREATE TABLE [SiteSettingsTranslations] (
        [Id] uniqueidentifier NOT NULL,
        [SiteSettingsId] uniqueidentifier NOT NULL,
        [Locale] nvarchar(10) NOT NULL,
        [Address] nvarchar(300) NULL,
        CONSTRAINT [PK_SiteSettingsTranslations] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_SiteSettingsTranslations_SiteSettings_SiteSettingsId] FOREIGN KEY ([SiteSettingsId]) REFERENCES [SiteSettings] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203202310_AddSiteSettingsSchema'
)
BEGIN
    CREATE TABLE [SocialLinks] (
        [Id] uniqueidentifier NOT NULL,
        [SiteSettingsId] uniqueidentifier NOT NULL,
        [Platform] nvarchar(32) NOT NULL,
        [Url] nvarchar(500) NOT NULL,
        [DisplayOrder] int NOT NULL,
        [IsActive] bit NOT NULL DEFAULT CAST(1 AS bit),
        CONSTRAINT [PK_SocialLinks] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_SocialLinks_SiteSettings_SiteSettingsId] FOREIGN KEY ([SiteSettingsId]) REFERENCES [SiteSettings] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203202310_AddSiteSettingsSchema'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'CreatedAtUtc', N'CreatedBy', N'Email', N'LastModifiedAtUtc', N'LastModifiedBy', N'Phone', N'RowVersion', N'WhatsAppNumber') AND [object_id] = OBJECT_ID(N'[SiteSettings]'))
        SET IDENTITY_INSERT [SiteSettings] ON;
    EXEC(N'INSERT INTO [SiteSettings] ([Id], [CreatedAtUtc], [CreatedBy], [Email], [LastModifiedAtUtc], [LastModifiedBy], [Phone], [RowVersion], [WhatsAppNumber])
    VALUES (''bbbb0001-0000-0000-0000-000000000001'', ''2026-12-03T00:00:00.0000000Z'', N''system-migration'', NULL, NULL, NULL, NULL, N''settings-v1'', NULL)');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'CreatedAtUtc', N'CreatedBy', N'Email', N'LastModifiedAtUtc', N'LastModifiedBy', N'Phone', N'RowVersion', N'WhatsAppNumber') AND [object_id] = OBJECT_ID(N'[SiteSettings]'))
        SET IDENTITY_INSERT [SiteSettings] OFF;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203202310_AddSiteSettingsSchema'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'Address', N'Locale', N'SiteSettingsId') AND [object_id] = OBJECT_ID(N'[SiteSettingsTranslations]'))
        SET IDENTITY_INSERT [SiteSettingsTranslations] ON;
    EXEC(N'INSERT INTO [SiteSettingsTranslations] ([Id], [Address], [Locale], [SiteSettingsId])
    VALUES (''bbbb0001-0000-0000-0000-000000000011'', NULL, N''ar'', ''bbbb0001-0000-0000-0000-000000000001''),
    (''bbbb0001-0000-0000-0000-000000000012'', NULL, N''en'', ''bbbb0001-0000-0000-0000-000000000001''),
    (''bbbb0001-0000-0000-0000-000000000013'', NULL, N''tr'', ''bbbb0001-0000-0000-0000-000000000001'')');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'Address', N'Locale', N'SiteSettingsId') AND [object_id] = OBJECT_ID(N'[SiteSettingsTranslations]'))
        SET IDENTITY_INSERT [SiteSettingsTranslations] OFF;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203202310_AddSiteSettingsSchema'
)
BEGIN
    CREATE UNIQUE INDEX [IX_SiteSettingsTranslations_SiteSettingsId_Locale] ON [SiteSettingsTranslations] ([SiteSettingsId], [Locale]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203202310_AddSiteSettingsSchema'
)
BEGIN
    CREATE INDEX [IX_SocialLinks_SiteSettingsId_DisplayOrder] ON [SocialLinks] ([SiteSettingsId], [DisplayOrder]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203202310_AddSiteSettingsSchema'
)
BEGIN
    CREATE UNIQUE INDEX [IX_SocialLinks_SiteSettingsId_Platform] ON [SocialLinks] ([SiteSettingsId], [Platform]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203202310_AddSiteSettingsSchema'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261203202310_AddSiteSettingsSchema', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203211825_AddExhibitionRegistrationWhatsAppNumber'
)
BEGIN
    ALTER TABLE [Exhibitions] ADD [RegistrationWhatsAppNumber] nvarchar(20) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261203211825_AddExhibitionRegistrationWhatsAppNumber'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261203211825_AddExhibitionRegistrationWhatsAppNumber', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    ALTER TABLE [SiteSettingsTranslations] ADD [WhatsAppNote] nvarchar(100) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE TABLE [GalleryImages] (
        [Id] uniqueidentifier NOT NULL,
        [ImageUrl] nvarchar(500) NOT NULL,
        [ThumbUrl] nvarchar(500) NULL,
        [Width] int NOT NULL,
        [Height] int NOT NULL,
        [SortOrder] int NOT NULL,
        [IsActive] bit NOT NULL,
        [RowVersion] nvarchar(64) NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [LastModifiedAtUtc] datetime2 NULL,
        [LastModifiedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_GalleryImages] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE TABLE [HomeContactCtas] (
        [Id] uniqueidentifier NOT NULL,
        [IsVisible] bit NOT NULL,
        [RowVersion] nvarchar(64) NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [LastModifiedAtUtc] datetime2 NULL,
        [LastModifiedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_HomeContactCtas] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE TABLE [HomeSectionSettings] (
        [Id] uniqueidentifier NOT NULL,
        [SectionKey] int NOT NULL,
        [IsVisible] bit NOT NULL,
        [RowVersion] nvarchar(64) NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [LastModifiedAtUtc] datetime2 NULL,
        [LastModifiedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_HomeSectionSettings] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE TABLE [ServicePages] (
        [Id] uniqueidentifier NOT NULL,
        [Slug] nvarchar(150) NOT NULL,
        [IconKey] nvarchar(50) NOT NULL,
        [ShowOnHome] bit NOT NULL,
        [HomeSortOrder] int NOT NULL,
        [IsPublished] bit NOT NULL,
        [RowVersion] nvarchar(64) NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [LastModifiedAtUtc] datetime2 NULL,
        [LastModifiedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_ServicePages] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE TABLE [Testimonials] (
        [Id] uniqueidentifier NOT NULL,
        [AuthorName] nvarchar(120) NOT NULL,
        [Rating] int NULL,
        [AvatarUrl] nvarchar(500) NULL,
        [IsActive] bit NOT NULL,
        [IsFeatured] bit NOT NULL,
        [SortOrder] int NOT NULL,
        [RowVersion] nvarchar(64) NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [LastModifiedAtUtc] datetime2 NULL,
        [LastModifiedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_Testimonials] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE TABLE [GalleryImageTranslations] (
        [Id] uniqueidentifier NOT NULL,
        [GalleryImageId] uniqueidentifier NOT NULL,
        [Locale] nvarchar(10) NOT NULL,
        [AltText] nvarchar(200) NOT NULL,
        [Caption] nvarchar(300) NULL,
        CONSTRAINT [PK_GalleryImageTranslations] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_GalleryImageTranslations_GalleryImages_GalleryImageId] FOREIGN KEY ([GalleryImageId]) REFERENCES [GalleryImages] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE TABLE [HomeContactCtaBenefits] (
        [Id] uniqueidentifier NOT NULL,
        [HomeContactCtaId] uniqueidentifier NOT NULL,
        [IconKey] nvarchar(50) NOT NULL,
        [SortOrder] int NOT NULL,
        CONSTRAINT [PK_HomeContactCtaBenefits] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_HomeContactCtaBenefits_HomeContactCtas_HomeContactCtaId] FOREIGN KEY ([HomeContactCtaId]) REFERENCES [HomeContactCtas] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE TABLE [HomeContactCtaTranslations] (
        [Id] uniqueidentifier NOT NULL,
        [HomeContactCtaId] uniqueidentifier NOT NULL,
        [Locale] nvarchar(10) NOT NULL,
        [Title] nvarchar(200) NOT NULL,
        [Intro] nvarchar(400) NULL,
        CONSTRAINT [PK_HomeContactCtaTranslations] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_HomeContactCtaTranslations_HomeContactCtas_HomeContactCtaId] FOREIGN KEY ([HomeContactCtaId]) REFERENCES [HomeContactCtas] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE TABLE [HomeSectionTranslations] (
        [Id] uniqueidentifier NOT NULL,
        [HomeSectionSettingId] uniqueidentifier NOT NULL,
        [Locale] nvarchar(10) NOT NULL,
        [Title] nvarchar(200) NOT NULL,
        [Subtitle] nvarchar(300) NULL,
        CONSTRAINT [PK_HomeSectionTranslations] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_HomeSectionTranslations_HomeSectionSettings_HomeSectionSettingId] FOREIGN KEY ([HomeSectionSettingId]) REFERENCES [HomeSectionSettings] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE TABLE [ServicePageTranslations] (
        [Id] uniqueidentifier NOT NULL,
        [ServicePageId] uniqueidentifier NOT NULL,
        [Locale] nvarchar(10) NOT NULL,
        [Title] nvarchar(150) NOT NULL,
        [ShortDescription] nvarchar(300) NULL,
        [Description] nvarchar(4000) NULL,
        CONSTRAINT [PK_ServicePageTranslations] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_ServicePageTranslations_ServicePages_ServicePageId] FOREIGN KEY ([ServicePageId]) REFERENCES [ServicePages] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE TABLE [TestimonialTranslations] (
        [Id] uniqueidentifier NOT NULL,
        [TestimonialId] uniqueidentifier NOT NULL,
        [Locale] nvarchar(10) NOT NULL,
        [AuthorRole] nvarchar(150) NULL,
        [Quote] nvarchar(400) NOT NULL,
        CONSTRAINT [PK_TestimonialTranslations] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_TestimonialTranslations_Testimonials_TestimonialId] FOREIGN KEY ([TestimonialId]) REFERENCES [Testimonials] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE TABLE [HomeContactCtaBenefitTranslations] (
        [Id] uniqueidentifier NOT NULL,
        [HomeContactCtaBenefitId] uniqueidentifier NOT NULL,
        [Locale] nvarchar(10) NOT NULL,
        [Title] nvarchar(150) NOT NULL,
        [Description] nvarchar(300) NULL,
        CONSTRAINT [PK_HomeContactCtaBenefitTranslations] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_HomeContactCtaBenefitTranslations_HomeContactCtaBenefits_HomeContactCtaBenefitId] FOREIGN KEY ([HomeContactCtaBenefitId]) REFERENCES [HomeContactCtaBenefits] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'CreatedAtUtc', N'CreatedBy', N'IsVisible', N'LastModifiedAtUtc', N'LastModifiedBy', N'RowVersion') AND [object_id] = OBJECT_ID(N'[HomeContactCtas]'))
        SET IDENTITY_INSERT [HomeContactCtas] ON;
    EXEC(N'INSERT INTO [HomeContactCtas] ([Id], [CreatedAtUtc], [CreatedBy], [IsVisible], [LastModifiedAtUtc], [LastModifiedBy], [RowVersion])
    VALUES (''cccc0003-0000-0000-0000-000000000001'', ''2026-12-04T00:00:00.0000000Z'', N''system-migration'', CAST(1 AS bit), NULL, NULL, N''cta-v1'')');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'CreatedAtUtc', N'CreatedBy', N'IsVisible', N'LastModifiedAtUtc', N'LastModifiedBy', N'RowVersion') AND [object_id] = OBJECT_ID(N'[HomeContactCtas]'))
        SET IDENTITY_INSERT [HomeContactCtas] OFF;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'CreatedAtUtc', N'CreatedBy', N'IsVisible', N'LastModifiedAtUtc', N'LastModifiedBy', N'RowVersion', N'SectionKey') AND [object_id] = OBJECT_ID(N'[HomeSectionSettings]'))
        SET IDENTITY_INSERT [HomeSectionSettings] ON;
    EXEC(N'INSERT INTO [HomeSectionSettings] ([Id], [CreatedAtUtc], [CreatedBy], [IsVisible], [LastModifiedAtUtc], [LastModifiedBy], [RowVersion], [SectionKey])
    VALUES (''cccc0001-0000-0000-0000-000000000001'', ''2026-12-04T00:00:00.0000000Z'', N''system-migration'', CAST(1 AS bit), NULL, NULL, N''sec-services-v1'', 1),
    (''cccc0001-0000-0000-0000-000000000002'', ''2026-12-04T00:00:00.0000000Z'', N''system-migration'', CAST(1 AS bit), NULL, NULL, N''sec-testimonials-v1'', 2),
    (''cccc0001-0000-0000-0000-000000000003'', ''2026-12-04T00:00:00.0000000Z'', N''system-migration'', CAST(1 AS bit), NULL, NULL, N''sec-gallery-v1'', 3)');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'CreatedAtUtc', N'CreatedBy', N'IsVisible', N'LastModifiedAtUtc', N'LastModifiedBy', N'RowVersion', N'SectionKey') AND [object_id] = OBJECT_ID(N'[HomeSectionSettings]'))
        SET IDENTITY_INSERT [HomeSectionSettings] OFF;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'CreatedAtUtc', N'CreatedBy', N'HomeSortOrder', N'IconKey', N'IsPublished', N'LastModifiedAtUtc', N'LastModifiedBy', N'RowVersion', N'ShowOnHome', N'Slug') AND [object_id] = OBJECT_ID(N'[ServicePages]'))
        SET IDENTITY_INSERT [ServicePages] ON;
    EXEC(N'INSERT INTO [ServicePages] ([Id], [CreatedAtUtc], [CreatedBy], [HomeSortOrder], [IconKey], [IsPublished], [LastModifiedAtUtc], [LastModifiedBy], [RowVersion], [ShowOnHome], [Slug])
    VALUES (''cccc0002-0000-0000-0000-000000000001'', ''2026-12-04T00:00:00.0000000Z'', N''system-migration'', 0, N''briefcase'', CAST(1 AS bit), NULL, NULL, N''sp-1-v1'', CAST(1 AS bit), N''b2b-exhibitions''),
    (''cccc0002-0000-0000-0000-000000000002'', ''2026-12-04T00:00:00.0000000Z'', N''system-migration'', 1, N''calendar'', CAST(1 AS bit), NULL, NULL, N''sp-2-v1'', CAST(1 AS bit), N''booth-design''),
    (''cccc0002-0000-0000-0000-000000000003'', ''2026-12-04T00:00:00.0000000Z'', N''system-migration'', 2, N''globe'', CAST(1 AS bit), NULL, NULL, N''sp-3-v1'', CAST(1 AS bit), N''trade-delegations''),
    (''cccc0002-0000-0000-0000-000000000004'', ''2026-12-04T00:00:00.0000000Z'', N''system-migration'', 3, N''users'', CAST(1 AS bit), NULL, NULL, N''sp-4-v1'', CAST(1 AS bit), N''travel-hospitality'')');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'CreatedAtUtc', N'CreatedBy', N'HomeSortOrder', N'IconKey', N'IsPublished', N'LastModifiedAtUtc', N'LastModifiedBy', N'RowVersion', N'ShowOnHome', N'Slug') AND [object_id] = OBJECT_ID(N'[ServicePages]'))
        SET IDENTITY_INSERT [ServicePages] OFF;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    EXEC(N'UPDATE [SiteSettingsTranslations] SET [WhatsAppNote] = NULL
    WHERE [Id] = ''bbbb0001-0000-0000-0000-000000000011'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    EXEC(N'UPDATE [SiteSettingsTranslations] SET [WhatsAppNote] = NULL
    WHERE [Id] = ''bbbb0001-0000-0000-0000-000000000012'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    EXEC(N'UPDATE [SiteSettingsTranslations] SET [WhatsAppNote] = NULL
    WHERE [Id] = ''bbbb0001-0000-0000-0000-000000000013'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'HomeContactCtaId', N'IconKey', N'SortOrder') AND [object_id] = OBJECT_ID(N'[HomeContactCtaBenefits]'))
        SET IDENTITY_INSERT [HomeContactCtaBenefits] ON;
    EXEC(N'INSERT INTO [HomeContactCtaBenefits] ([Id], [HomeContactCtaId], [IconKey], [SortOrder])
    VALUES (''cccc0003-0000-0000-0000-000000000011'', ''cccc0003-0000-0000-0000-000000000001'', N''trending-up'', 0),
    (''cccc0003-0000-0000-0000-000000000012'', ''cccc0003-0000-0000-0000-000000000001'', N''share'', 1),
    (''cccc0003-0000-0000-0000-000000000013'', ''cccc0003-0000-0000-0000-000000000001'', N''shield-check'', 2)');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'HomeContactCtaId', N'IconKey', N'SortOrder') AND [object_id] = OBJECT_ID(N'[HomeContactCtaBenefits]'))
        SET IDENTITY_INSERT [HomeContactCtaBenefits] OFF;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'HomeContactCtaId', N'Intro', N'Locale', N'Title') AND [object_id] = OBJECT_ID(N'[HomeContactCtaTranslations]'))
        SET IDENTITY_INSERT [HomeContactCtaTranslations] ON;
    EXEC(N'INSERT INTO [HomeContactCtaTranslations] ([Id], [HomeContactCtaId], [Intro], [Locale], [Title])
    VALUES (''cccc0030-0000-0000-0000-000000000001'', ''cccc0003-0000-0000-0000-000000000001'', N''[TODO: figure to be confirmed by the client]'', N''ar'', N''هل ترغب بتنظيم معرضك القادم معنا؟''),
    (''cccc0030-0000-0000-0000-000000000002'', ''cccc0003-0000-0000-0000-000000000001'', N''[TODO: figure to be confirmed by the client]'', N''en'', N''[TODO: Ready to organize your next exhibition with us?]''),
    (''cccc0030-0000-0000-0000-000000000003'', ''cccc0003-0000-0000-0000-000000000001'', N''[TODO: figure to be confirmed by the client]'', N''tr'', N''[TODO: Bir sonraki fuarınızı bizimle düzenlemek ister misiniz?]'')');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'HomeContactCtaId', N'Intro', N'Locale', N'Title') AND [object_id] = OBJECT_ID(N'[HomeContactCtaTranslations]'))
        SET IDENTITY_INSERT [HomeContactCtaTranslations] OFF;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'HomeSectionSettingId', N'Locale', N'Subtitle', N'Title') AND [object_id] = OBJECT_ID(N'[HomeSectionTranslations]'))
        SET IDENTITY_INSERT [HomeSectionTranslations] ON;
    EXEC(N'INSERT INTO [HomeSectionTranslations] ([Id], [HomeSectionSettingId], [Locale], [Subtitle], [Title])
    VALUES (''cccc0010-0000-0000-0000-000000000001'', ''cccc0001-0000-0000-0000-000000000001'', N''ar'', N''حلول متكاملة لتنظيم المعارض والفعاليات'', N''خدماتنا''),
    (''cccc0010-0000-0000-0000-000000000002'', ''cccc0001-0000-0000-0000-000000000001'', N''en'', N''[TODO: Services Subtitle]'', N''[TODO: Services Title]''),
    (''cccc0010-0000-0000-0000-000000000003'', ''cccc0001-0000-0000-0000-000000000001'', N''tr'', N''[TODO: Alt Başlık]'', N''[TODO: Hizmetler Başlığı]''),
    (''cccc0010-0000-0000-0000-000000000011'', ''cccc0001-0000-0000-0000-000000000002'', N''ar'', N''ماذا يقول شركاؤنا عن تجربتهم معنا'', N''آراء عملائنا''),
    (''cccc0010-0000-0000-0000-000000000012'', ''cccc0001-0000-0000-0000-000000000002'', N''en'', N''[TODO: Testimonials Subtitle]'', N''[TODO: Client Testimonials]''),
    (''cccc0010-0000-0000-0000-000000000013'', ''cccc0001-0000-0000-0000-000000000002'', N''tr'', N''[TODO: Alt Başlık]'', N''[TODO: Müşteri Yorumları]''),
    (''cccc0010-0000-0000-0000-000000000021'', ''cccc0001-0000-0000-0000-000000000003'', N''ar'', N''لقطات من فعاليات سابقة'', N''من معارضنا''),
    (''cccc0010-0000-0000-0000-000000000022'', ''cccc0001-0000-0000-0000-000000000003'', N''en'', N''[TODO: Gallery Subtitle]'', N''[TODO: From Our Exhibitions]''),
    (''cccc0010-0000-0000-0000-000000000023'', ''cccc0001-0000-0000-0000-000000000003'', N''tr'', N''[TODO: Galeri Alt Başlığı]'', N''[TODO: Fuarlarımızdan]'')');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'HomeSectionSettingId', N'Locale', N'Subtitle', N'Title') AND [object_id] = OBJECT_ID(N'[HomeSectionTranslations]'))
        SET IDENTITY_INSERT [HomeSectionTranslations] OFF;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'Description', N'Locale', N'ServicePageId', N'ShortDescription', N'Title') AND [object_id] = OBJECT_ID(N'[ServicePageTranslations]'))
        SET IDENTITY_INSERT [ServicePageTranslations] ON;
    EXEC(N'INSERT INTO [ServicePageTranslations] ([Id], [Description], [Locale], [ServicePageId], [ShortDescription], [Title])
    VALUES (''cccc0020-0000-0000-0000-000000000001'', NULL, N''ar'', ''cccc0002-0000-0000-0000-000000000001'', N''معارض متخصصة للأعمال التجارية والشراكات الاستراتيجية'', N''معارض الـ B2B''),
    (''cccc0020-0000-0000-0000-000000000002'', NULL, N''en'', ''cccc0002-0000-0000-0000-000000000001'', N''[TODO: Short description]'', N''[TODO: B2B Exhibitions]''),
    (''cccc0020-0000-0000-0000-000000000003'', NULL, N''tr'', ''cccc0002-0000-0000-0000-000000000001'', N''[TODO: Kısa açıklama]'', N''[TODO: B2B Fuarlar]''),
    (''cccc0020-0000-0000-0000-000000000011'', NULL, N''ar'', ''cccc0002-0000-0000-0000-000000000002'', N''حجز المساحات وتصميم وتنفيذ أجنحة احترافية تعكس هوية علامتك'', N''حجز وتصميم الأجنحة''),
    (''cccc0020-0000-0000-0000-000000000012'', NULL, N''en'', ''cccc0002-0000-0000-0000-000000000002'', N''[TODO: Short description]'', N''[TODO: Booth Design & Booking]''),
    (''cccc0020-0000-0000-0000-000000000013'', NULL, N''tr'', ''cccc0002-0000-0000-0000-000000000002'', N''[TODO: Kısa açıklama]'', N''[TODO: Stand Tasarımı ve Kiralama]''),
    (''cccc0020-0000-0000-0000-000000000021'', NULL, N''ar'', ''cccc0002-0000-0000-0000-000000000003'', N''استقطاب وتنظيم الوفود التجارية وربط المشترين بالمصنعين'', N''الوفود التجارية''),
    (''cccc0020-0000-0000-0000-000000000022'', NULL, N''en'', ''cccc0002-0000-0000-0000-000000000003'', N''[TODO: Short description]'', N''[TODO: Trade Delegations]''),
    (''cccc0020-0000-0000-0000-000000000023'', NULL, N''tr'', ''cccc0002-0000-0000-0000-000000000003'', N''[TODO: Kısa açıklama]'', N''[TODO: Ticari Heyetler]''),
    (''cccc0020-0000-0000-0000-000000000031'', NULL, N''ar'', ''cccc0002-0000-0000-0000-000000000004'', N''حجوزات الفنادق والاستقبال من المطار والمرافقة اللوجستية الكاملة'', N''السفر والإقامة''),
    (''cccc0020-0000-0000-0000-000000000032'', NULL, N''en'', ''cccc0002-0000-0000-0000-000000000004'', N''[TODO: Short description]'', N''[TODO: Travel & Hospitality]''),
    (''cccc0020-0000-0000-0000-000000000033'', NULL, N''tr'', ''cccc0002-0000-0000-0000-000000000004'', N''[TODO: Kısa açıklama]'', N''[TODO: Seyahat ve Konaklama]'')');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'Description', N'Locale', N'ServicePageId', N'ShortDescription', N'Title') AND [object_id] = OBJECT_ID(N'[ServicePageTranslations]'))
        SET IDENTITY_INSERT [ServicePageTranslations] OFF;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'Description', N'HomeContactCtaBenefitId', N'Locale', N'Title') AND [object_id] = OBJECT_ID(N'[HomeContactCtaBenefitTranslations]'))
        SET IDENTITY_INSERT [HomeContactCtaBenefitTranslations] ON;
    EXEC(N'INSERT INTO [HomeContactCtaBenefitTranslations] ([Id], [Description], [HomeContactCtaBenefitId], [Locale], [Title])
    VALUES (''cccc0040-0000-0000-0000-000000000001'', N''وصول مباشر لآلاف العملاء المحتملين'', ''cccc0003-0000-0000-0000-000000000011'', N''ar'', N''زيادة مبيعاتك''),
    (''cccc0040-0000-0000-0000-000000000002'', N''[TODO: Benefit 1 Description]'', ''cccc0003-0000-0000-0000-000000000011'', N''en'', N''[TODO: Benefit 1 Title]''),
    (''cccc0040-0000-0000-0000-000000000003'', N''[TODO: Avantaj 1 Açıklama]'', ''cccc0003-0000-0000-0000-000000000011'', N''tr'', N''[TODO: Avantaj 1 Başlık]''),
    (''cccc0040-0000-0000-0000-000000000011'', N''التواصل مع شركاء أعمال جدد'', ''cccc0003-0000-0000-0000-000000000012'', N''ar'', N''بناء شبكة علاقات''),
    (''cccc0040-0000-0000-0000-000000000012'', N''[TODO: Benefit 2 Description]'', ''cccc0003-0000-0000-0000-000000000012'', N''en'', N''[TODO: Benefit 2 Title]''),
    (''cccc0040-0000-0000-0000-000000000013'', N''[TODO: Avantaj 2 Açıklama]'', ''cccc0003-0000-0000-0000-000000000012'', N''tr'', N''[TODO: Avantaj 2 Başlık]''),
    (''cccc0040-0000-0000-0000-000000000021'', N''من التخطيط إلى التنفيذ والمتابعة'', ''cccc0003-0000-0000-0000-000000000013'', N''ar'', N''خدمة شاملة''),
    (''cccc0040-0000-0000-0000-000000000022'', N''[TODO: Benefit 3 Description]'', ''cccc0003-0000-0000-0000-000000000013'', N''en'', N''[TODO: Benefit 3 Title]''),
    (''cccc0040-0000-0000-0000-000000000023'', N''[TODO: Avantaj 3 Açıklama]'', ''cccc0003-0000-0000-0000-000000000013'', N''tr'', N''[TODO: Avantaj 3 Başlık]'')');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'Description', N'HomeContactCtaBenefitId', N'Locale', N'Title') AND [object_id] = OBJECT_ID(N'[HomeContactCtaBenefitTranslations]'))
        SET IDENTITY_INSERT [HomeContactCtaBenefitTranslations] OFF;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE INDEX [IX_GalleryImages_IsActive_SortOrder] ON [GalleryImages] ([IsActive], [SortOrder]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE UNIQUE INDEX [IX_GalleryImageTranslations_GalleryImageId_Locale] ON [GalleryImageTranslations] ([GalleryImageId], [Locale]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE INDEX [IX_HomeContactCtaBenefits_HomeContactCtaId] ON [HomeContactCtaBenefits] ([HomeContactCtaId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE UNIQUE INDEX [IX_HomeContactCtaBenefitTranslations_HomeContactCtaBenefitId_Locale] ON [HomeContactCtaBenefitTranslations] ([HomeContactCtaBenefitId], [Locale]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE UNIQUE INDEX [IX_HomeContactCtaTranslations_HomeContactCtaId_Locale] ON [HomeContactCtaTranslations] ([HomeContactCtaId], [Locale]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE UNIQUE INDEX [IX_HomeSectionSettings_SectionKey] ON [HomeSectionSettings] ([SectionKey]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE UNIQUE INDEX [IX_HomeSectionTranslations_HomeSectionSettingId_Locale] ON [HomeSectionTranslations] ([HomeSectionSettingId], [Locale]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ServicePages_Slug] ON [ServicePages] ([Slug]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ServicePageTranslations_ServicePageId_Locale] ON [ServicePageTranslations] ([ServicePageId], [Locale]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE INDEX [IX_Testimonials_IsActive_SortOrder] ON [Testimonials] ([IsActive], [SortOrder]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    CREATE UNIQUE INDEX [IX_TestimonialTranslations_TestimonialId_Locale] ON [TestimonialTranslations] ([TestimonialId], [Locale]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261204111625_AddHomeSectionsAndSiteSettingsWhatsAppNote', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    ALTER TABLE [ServicePageTranslations] ADD [CoverImageAlt] nvarchar(250) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    ALTER TABLE [ServicePageTranslations] ADD [CtaButtonLabel] nvarchar(100) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    ALTER TABLE [ServicePageTranslations] ADD [CtaText] nvarchar(500) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    ALTER TABLE [ServicePageTranslations] ADD [CtaTitle] nvarchar(200) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    ALTER TABLE [ServicePageTranslations] ADD [EmptyText] nvarchar(500) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    ALTER TABLE [ServicePageTranslations] ADD [EmptyTitle] nvarchar(200) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    ALTER TABLE [ServicePageTranslations] ADD [ExhibitionsSectionTitle] nvarchar(200) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    ALTER TABLE [ServicePageTranslations] ADD [Intro] nvarchar(1000) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    ALTER TABLE [ServicePageTranslations] ADD [SeoDescription] nvarchar(320) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    ALTER TABLE [ServicePageTranslations] ADD [SeoTitle] nvarchar(160) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    ALTER TABLE [ServicePages] ADD [CoverImageHeight] int NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    ALTER TABLE [ServicePages] ADD [CoverImageThumbUrl] nvarchar(500) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    ALTER TABLE [ServicePages] ADD [CoverImageUrl] nvarchar(500) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    ALTER TABLE [ServicePages] ADD [CoverImageWidth] int NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    ALTER TABLE [ServicePages] ADD [CtaCustomUrl] nvarchar(500) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    ALTER TABLE [ServicePages] ADD [CtaMode] int NOT NULL DEFAULT 0;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    ALTER TABLE [ServicePages] ADD [SortOrder] int NOT NULL DEFAULT 0;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    CREATE TABLE [ServicePageBenefits] (
        [Id] uniqueidentifier NOT NULL,
        [ServicePageId] uniqueidentifier NOT NULL,
        [IconKey] nvarchar(50) NOT NULL,
        [SortOrder] int NOT NULL,
        CONSTRAINT [PK_ServicePageBenefits] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_ServicePageBenefits_ServicePages_ServicePageId] FOREIGN KEY ([ServicePageId]) REFERENCES [ServicePages] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    CREATE TABLE [ServicePageExhibitions] (
        [Id] uniqueidentifier NOT NULL,
        [ServicePageId] uniqueidentifier NOT NULL,
        [ExhibitionId] uniqueidentifier NOT NULL,
        [SortOrder] int NOT NULL,
        CONSTRAINT [PK_ServicePageExhibitions] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_ServicePageExhibitions_Exhibitions_ExhibitionId] FOREIGN KEY ([ExhibitionId]) REFERENCES [Exhibitions] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_ServicePageExhibitions_ServicePages_ServicePageId] FOREIGN KEY ([ServicePageId]) REFERENCES [ServicePages] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    CREATE TABLE [ServicePageBenefitTranslations] (
        [Id] uniqueidentifier NOT NULL,
        [ServicePageBenefitId] uniqueidentifier NOT NULL,
        [Locale] nvarchar(10) NOT NULL,
        [Title] nvarchar(150) NOT NULL,
        [Description] nvarchar(400) NULL,
        CONSTRAINT [PK_ServicePageBenefitTranslations] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_ServicePageBenefitTranslations_ServicePageBenefits_ServicePageBenefitId] FOREIGN KEY ([ServicePageBenefitId]) REFERENCES [ServicePageBenefits] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'IconKey', N'ServicePageId', N'SortOrder') AND [object_id] = OBJECT_ID(N'[ServicePageBenefits]'))
        SET IDENTITY_INSERT [ServicePageBenefits] ON;
    EXEC(N'INSERT INTO [ServicePageBenefits] ([Id], [IconKey], [ServicePageId], [SortOrder])
    VALUES (''cccc0050-0000-0000-0000-000000000001'', N''handshake'', ''cccc0002-0000-0000-0000-000000000001'', 0),
    (''cccc0050-0000-0000-0000-000000000002'', N''calendar'', ''cccc0002-0000-0000-0000-000000000001'', 1),
    (''cccc0050-0000-0000-0000-000000000003'', N''map-pin'', ''cccc0002-0000-0000-0000-000000000001'', 2)');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'IconKey', N'ServicePageId', N'SortOrder') AND [object_id] = OBJECT_ID(N'[ServicePageBenefits]'))
        SET IDENTITY_INSERT [ServicePageBenefits] OFF;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    EXEC(N'UPDATE [ServicePageTranslations] SET [CoverImageAlt] = NULL, [CtaButtonLabel] = N''تحدث مع خبرائنا'', [CtaText] = N''نحن متخصصون في تنظيم معارض الأعمال التجارية وربط الشركات ببعضها البعض'', [CtaTitle] = N''هل تريد تنظيم معرض B2B؟'', [EmptyText] = N''نعمل على تنظيم معارض الـ B2B جديدة قريباً'', [EmptyTitle] = N''لا توجد معارض B2B متاحة حالياً'', [ExhibitionsSectionTitle] = N''معارض الـ B2B القادمة'', [Intro] = N''معارض متخصصة للأعمال التجارية والشراكات الاستراتيجية، حيث تلتقي الشركات لبناء علاقات تجارية مثمرة'', [SeoDescription] = N''معارض متخصصة للأعمال التجارية والشراكات الاستراتيجية، حيث تلتقي الشركات لبناء علاقات تجارية مثمرة'', [SeoTitle] = N''معارض الـ B2B | هلا إكسبو''
    WHERE [Id] = ''cccc0020-0000-0000-0000-000000000001'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    EXEC(N'UPDATE [ServicePageTranslations] SET [CoverImageAlt] = NULL, [CtaButtonLabel] = N''[TODO: Talk to our experts]'', [CtaText] = N''[TODO: CTA description]'', [CtaTitle] = N''[TODO: Want to organize a B2B exhibition?]'', [EmptyText] = N''[TODO: We are working on organizing new B2B exhibitions soon]'', [EmptyTitle] = N''[TODO: No B2B exhibitions currently available]'', [ExhibitionsSectionTitle] = N''[TODO: Upcoming B2B Exhibitions]'', [Intro] = N''[TODO: B2B Exhibitions intro]'', [SeoDescription] = N''[TODO: B2B Exhibitions SEO description]'', [SeoTitle] = N''[TODO: B2B Exhibitions]''
    WHERE [Id] = ''cccc0020-0000-0000-0000-000000000002'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    EXEC(N'UPDATE [ServicePageTranslations] SET [CoverImageAlt] = NULL, [CtaButtonLabel] = N''[TODO: Uzmanlarımızla konuşun]'', [CtaText] = N''[TODO: CTA açıklaması]'', [CtaTitle] = N''[TODO: B2B fuar düzenlemek ister misiniz?]'', [EmptyText] = N''[TODO: Yakında yeni B2B fuarlar düzenliyoruz]'', [EmptyTitle] = N''[TODO: Şu anda uygun B2B fuar bulunmamaktadır]'', [ExhibitionsSectionTitle] = N''[TODO: Yaklaşan B2B Fuarlar]'', [Intro] = N''[TODO: B2B Fuarlar giriş]'', [SeoDescription] = N''[TODO: B2B Fuarlar SEO açıklaması]'', [SeoTitle] = N''[TODO: B2B Fuarlar]''
    WHERE [Id] = ''cccc0020-0000-0000-0000-000000000003'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    EXEC(N'UPDATE [ServicePageTranslations] SET [CoverImageAlt] = NULL, [CtaButtonLabel] = NULL, [CtaText] = NULL, [CtaTitle] = NULL, [EmptyText] = NULL, [EmptyTitle] = NULL, [ExhibitionsSectionTitle] = NULL, [Intro] = NULL, [SeoDescription] = NULL, [SeoTitle] = NULL
    WHERE [Id] = ''cccc0020-0000-0000-0000-000000000011'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    EXEC(N'UPDATE [ServicePageTranslations] SET [CoverImageAlt] = NULL, [CtaButtonLabel] = NULL, [CtaText] = NULL, [CtaTitle] = NULL, [EmptyText] = NULL, [EmptyTitle] = NULL, [ExhibitionsSectionTitle] = NULL, [Intro] = NULL, [SeoDescription] = NULL, [SeoTitle] = NULL
    WHERE [Id] = ''cccc0020-0000-0000-0000-000000000012'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    EXEC(N'UPDATE [ServicePageTranslations] SET [CoverImageAlt] = NULL, [CtaButtonLabel] = NULL, [CtaText] = NULL, [CtaTitle] = NULL, [EmptyText] = NULL, [EmptyTitle] = NULL, [ExhibitionsSectionTitle] = NULL, [Intro] = NULL, [SeoDescription] = NULL, [SeoTitle] = NULL
    WHERE [Id] = ''cccc0020-0000-0000-0000-000000000013'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    EXEC(N'UPDATE [ServicePageTranslations] SET [CoverImageAlt] = NULL, [CtaButtonLabel] = NULL, [CtaText] = NULL, [CtaTitle] = NULL, [EmptyText] = NULL, [EmptyTitle] = NULL, [ExhibitionsSectionTitle] = NULL, [Intro] = NULL, [SeoDescription] = NULL, [SeoTitle] = NULL
    WHERE [Id] = ''cccc0020-0000-0000-0000-000000000021'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    EXEC(N'UPDATE [ServicePageTranslations] SET [CoverImageAlt] = NULL, [CtaButtonLabel] = NULL, [CtaText] = NULL, [CtaTitle] = NULL, [EmptyText] = NULL, [EmptyTitle] = NULL, [ExhibitionsSectionTitle] = NULL, [Intro] = NULL, [SeoDescription] = NULL, [SeoTitle] = NULL
    WHERE [Id] = ''cccc0020-0000-0000-0000-000000000022'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    EXEC(N'UPDATE [ServicePageTranslations] SET [CoverImageAlt] = NULL, [CtaButtonLabel] = NULL, [CtaText] = NULL, [CtaTitle] = NULL, [EmptyText] = NULL, [EmptyTitle] = NULL, [ExhibitionsSectionTitle] = NULL, [Intro] = NULL, [SeoDescription] = NULL, [SeoTitle] = NULL
    WHERE [Id] = ''cccc0020-0000-0000-0000-000000000023'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    EXEC(N'UPDATE [ServicePageTranslations] SET [CoverImageAlt] = NULL, [CtaButtonLabel] = NULL, [CtaText] = NULL, [CtaTitle] = NULL, [EmptyText] = NULL, [EmptyTitle] = NULL, [ExhibitionsSectionTitle] = NULL, [Intro] = NULL, [SeoDescription] = NULL, [SeoTitle] = NULL
    WHERE [Id] = ''cccc0020-0000-0000-0000-000000000031'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    EXEC(N'UPDATE [ServicePageTranslations] SET [CoverImageAlt] = NULL, [CtaButtonLabel] = NULL, [CtaText] = NULL, [CtaTitle] = NULL, [EmptyText] = NULL, [EmptyTitle] = NULL, [ExhibitionsSectionTitle] = NULL, [Intro] = NULL, [SeoDescription] = NULL, [SeoTitle] = NULL
    WHERE [Id] = ''cccc0020-0000-0000-0000-000000000032'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    EXEC(N'UPDATE [ServicePageTranslations] SET [CoverImageAlt] = NULL, [CtaButtonLabel] = NULL, [CtaText] = NULL, [CtaTitle] = NULL, [EmptyText] = NULL, [EmptyTitle] = NULL, [ExhibitionsSectionTitle] = NULL, [Intro] = NULL, [SeoDescription] = NULL, [SeoTitle] = NULL
    WHERE [Id] = ''cccc0020-0000-0000-0000-000000000033'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    EXEC(N'UPDATE [ServicePages] SET [CoverImageHeight] = NULL, [CoverImageThumbUrl] = NULL, [CoverImageUrl] = NULL, [CoverImageWidth] = NULL, [CtaCustomUrl] = NULL, [CtaMode] = 0, [IsPublished] = CAST(0 AS bit), [RowVersion] = N''sp-1-v2'', [SortOrder] = 0
    WHERE [Id] = ''cccc0002-0000-0000-0000-000000000001'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    EXEC(N'UPDATE [ServicePages] SET [CoverImageHeight] = NULL, [CoverImageThumbUrl] = NULL, [CoverImageUrl] = NULL, [CoverImageWidth] = NULL, [CtaCustomUrl] = NULL, [CtaMode] = 0, [SortOrder] = 1
    WHERE [Id] = ''cccc0002-0000-0000-0000-000000000002'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    EXEC(N'UPDATE [ServicePages] SET [CoverImageHeight] = NULL, [CoverImageThumbUrl] = NULL, [CoverImageUrl] = NULL, [CoverImageWidth] = NULL, [CtaCustomUrl] = NULL, [CtaMode] = 0, [SortOrder] = 2
    WHERE [Id] = ''cccc0002-0000-0000-0000-000000000003'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    EXEC(N'UPDATE [ServicePages] SET [CoverImageHeight] = NULL, [CoverImageThumbUrl] = NULL, [CoverImageUrl] = NULL, [CoverImageWidth] = NULL, [CtaCustomUrl] = NULL, [CtaMode] = 0, [SortOrder] = 3
    WHERE [Id] = ''cccc0002-0000-0000-0000-000000000004'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'Description', N'Locale', N'ServicePageBenefitId', N'Title') AND [object_id] = OBJECT_ID(N'[ServicePageBenefitTranslations]'))
        SET IDENTITY_INSERT [ServicePageBenefitTranslations] ON;
    EXEC(N'INSERT INTO [ServicePageBenefitTranslations] ([Id], [Description], [Locale], [ServicePageBenefitId], [Title])
    VALUES (''cccc0051-0000-0000-0000-000000000001'', N''بناء علاقات تجارية طويلة الأمد مع شركاء موثوقين'', N''ar'', ''cccc0050-0000-0000-0000-000000000001'', N''شراكات استراتيجية''),
    (''cccc0051-0000-0000-0000-000000000002'', N''[TODO: Benefit description]'', N''en'', ''cccc0050-0000-0000-0000-000000000001'', N''[TODO: Strategic Partnerships]''),
    (''cccc0051-0000-0000-0000-000000000003'', N''[TODO: Fayda açıklaması]'', N''tr'', ''cccc0050-0000-0000-0000-000000000001'', N''[TODO: Stratejik Ortaklıklar]''),
    (''cccc0051-0000-0000-0000-000000000011'', N''جلسات أعمال منظمة ومجدولة مسبقاً لضمان الفعالية'', N''ar'', ''cccc0050-0000-0000-0000-000000000002'', N''لقاءات مجدولة''),
    (''cccc0051-0000-0000-0000-000000000012'', N''[TODO: Benefit description]'', N''en'', ''cccc0050-0000-0000-0000-000000000002'', N''[TODO: Scheduled Meetings]''),
    (''cccc0051-0000-0000-0000-000000000013'', N''[TODO: Fayda açıklaması]'', N''tr'', ''cccc0050-0000-0000-0000-000000000002'', N''[TODO: Planlı Toplantılar]''),
    (''cccc0051-0000-0000-0000-000000000021'', N''في أهم المراكز التجارية والاقتصادية بالمنطقة'', N''ar'', ''cccc0050-0000-0000-0000-000000000003'', N''مواقع مميزة''),
    (''cccc0051-0000-0000-0000-000000000022'', N''[TODO: Benefit description]'', N''en'', ''cccc0050-0000-0000-0000-000000000003'', N''[TODO: Prime Locations]''),
    (''cccc0051-0000-0000-0000-000000000023'', N''[TODO: Fayda açıklaması]'', N''tr'', ''cccc0050-0000-0000-0000-000000000003'', N''[TODO: Seçkin Konumlar]'')');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'Description', N'Locale', N'ServicePageBenefitId', N'Title') AND [object_id] = OBJECT_ID(N'[ServicePageBenefitTranslations]'))
        SET IDENTITY_INSERT [ServicePageBenefitTranslations] OFF;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    CREATE INDEX [IX_ServicePageBenefits_ServicePageId_SortOrder] ON [ServicePageBenefits] ([ServicePageId], [SortOrder]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ServicePageBenefitTranslations_ServicePageBenefitId_Locale] ON [ServicePageBenefitTranslations] ([ServicePageBenefitId], [Locale]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    CREATE INDEX [IX_ServicePageExhibitions_ExhibitionId] ON [ServicePageExhibitions] ([ExhibitionId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ServicePageExhibitions_ServicePageId_ExhibitionId] ON [ServicePageExhibitions] ([ServicePageId], [ExhibitionId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    CREATE INDEX [IX_ServicePageExhibitions_ServicePageId_SortOrder] ON [ServicePageExhibitions] ([ServicePageId], [SortOrder]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204171203_ExtendServicePagesAndBenefits'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261204171203_ExtendServicePagesAndBenefits', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204184420_AddServicePageShowInNavigation'
)
BEGIN
    ALTER TABLE [ServicePages] ADD [ShowInNavigation] bit NOT NULL DEFAULT CAST(0 AS bit);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204184420_AddServicePageShowInNavigation'
)
BEGIN
    EXEC(N'UPDATE [ServicePages] SET [ShowInNavigation] = CAST(1 AS bit), [ShowOnHome] = CAST(0 AS bit)
    WHERE [Id] = ''cccc0002-0000-0000-0000-000000000001'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204184420_AddServicePageShowInNavigation'
)
BEGIN
    EXEC(N'UPDATE [ServicePages] SET [ShowInNavigation] = CAST(1 AS bit)
    WHERE [Id] = ''cccc0002-0000-0000-0000-000000000002'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204184420_AddServicePageShowInNavigation'
)
BEGIN
    EXEC(N'UPDATE [ServicePages] SET [ShowInNavigation] = CAST(1 AS bit)
    WHERE [Id] = ''cccc0002-0000-0000-0000-000000000003'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204184420_AddServicePageShowInNavigation'
)
BEGIN
    EXEC(N'UPDATE [ServicePages] SET [ShowInNavigation] = CAST(1 AS bit)
    WHERE [Id] = ''cccc0002-0000-0000-0000-000000000004'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204184420_AddServicePageShowInNavigation'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261204184420_AddServicePageShowInNavigation', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261205180330_AddExhibitionTypeForConferences'
)
BEGIN
    DROP INDEX [IX_Exhibitions_IsFeatured] ON [Exhibitions];
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261205180330_AddExhibitionTypeForConferences'
)
BEGIN
    DROP INDEX [IX_Exhibitions_Status] ON [Exhibitions];
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261205180330_AddExhibitionTypeForConferences'
)
BEGIN
    ALTER TABLE [Exhibitions] ADD [Type] int NOT NULL DEFAULT 1;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261205180330_AddExhibitionTypeForConferences'
)
BEGIN
    CREATE INDEX [IX_Exhibitions_Type_IsFeatured_Status_EndDate] ON [Exhibitions] ([Type], [IsFeatured], [Status], [EndDate]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261205180330_AddExhibitionTypeForConferences'
)
BEGIN
    CREATE INDEX [IX_Exhibitions_Type_Status_StartDate] ON [Exhibitions] ([Type], [Status], [StartDate]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261205180330_AddExhibitionTypeForConferences'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261205180330_AddExhibitionTypeForConferences', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261205215647_AddHomeStatsSection'
)
BEGIN
    CREATE TABLE [HomeStatItems] (
        [Id] uniqueidentifier NOT NULL,
        [Value] int NOT NULL,
        [Suffix] nvarchar(20) NULL,
        [SortOrder] int NOT NULL,
        [IsVisible] bit NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [LastModifiedAtUtc] datetime2 NULL,
        [LastModifiedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_HomeStatItems] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261205215647_AddHomeStatsSection'
)
BEGIN
    CREATE TABLE [HomeStatItemTranslations] (
        [Id] uniqueidentifier NOT NULL,
        [HomeStatItemId] uniqueidentifier NOT NULL,
        [Locale] nvarchar(10) NOT NULL,
        [Label] nvarchar(150) NOT NULL,
        CONSTRAINT [PK_HomeStatItemTranslations] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_HomeStatItemTranslations_HomeStatItems_HomeStatItemId] FOREIGN KEY ([HomeStatItemId]) REFERENCES [HomeStatItems] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261205215647_AddHomeStatsSection'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'CreatedAtUtc', N'CreatedBy', N'IsVisible', N'LastModifiedAtUtc', N'LastModifiedBy', N'RowVersion', N'SectionKey') AND [object_id] = OBJECT_ID(N'[HomeSectionSettings]'))
        SET IDENTITY_INSERT [HomeSectionSettings] ON;
    EXEC(N'INSERT INTO [HomeSectionSettings] ([Id], [CreatedAtUtc], [CreatedBy], [IsVisible], [LastModifiedAtUtc], [LastModifiedBy], [RowVersion], [SectionKey])
    VALUES (''dddd0001-0000-0000-0000-000000000004'', ''2026-01-01T00:00:00.0000000Z'', NULL, CAST(1 AS bit), NULL, NULL, N''seedstatssection0000000000000001'', 4)');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'CreatedAtUtc', N'CreatedBy', N'IsVisible', N'LastModifiedAtUtc', N'LastModifiedBy', N'RowVersion', N'SectionKey') AND [object_id] = OBJECT_ID(N'[HomeSectionSettings]'))
        SET IDENTITY_INSERT [HomeSectionSettings] OFF;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261205215647_AddHomeStatsSection'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'CreatedAtUtc', N'CreatedBy', N'IsVisible', N'LastModifiedAtUtc', N'LastModifiedBy', N'SortOrder', N'Suffix', N'Value') AND [object_id] = OBJECT_ID(N'[HomeStatItems]'))
        SET IDENTITY_INSERT [HomeStatItems] ON;
    EXEC(N'INSERT INTO [HomeStatItems] ([Id], [CreatedAtUtc], [CreatedBy], [IsVisible], [LastModifiedAtUtc], [LastModifiedBy], [SortOrder], [Suffix], [Value])
    VALUES (''dddd0010-0000-0000-0000-000000000001'', ''2026-01-01T00:00:00.0000000Z'', NULL, CAST(1 AS bit), NULL, NULL, 1, N''+'', 45),
    (''dddd0010-0000-0000-0000-000000000002'', ''2026-01-01T00:00:00.0000000Z'', NULL, CAST(1 AS bit), NULL, NULL, 2, N''+'', 2500),
    (''dddd0010-0000-0000-0000-000000000003'', ''2026-01-01T00:00:00.0000000Z'', NULL, CAST(1 AS bit), NULL, NULL, 3, N''+'', 150000),
    (''dddd0010-0000-0000-0000-000000000004'', ''2026-01-01T00:00:00.0000000Z'', NULL, CAST(1 AS bit), NULL, NULL, 4, N''+'', 60)');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'CreatedAtUtc', N'CreatedBy', N'IsVisible', N'LastModifiedAtUtc', N'LastModifiedBy', N'SortOrder', N'Suffix', N'Value') AND [object_id] = OBJECT_ID(N'[HomeStatItems]'))
        SET IDENTITY_INSERT [HomeStatItems] OFF;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261205215647_AddHomeStatsSection'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'HomeStatItemId', N'Label', N'Locale') AND [object_id] = OBJECT_ID(N'[HomeStatItemTranslations]'))
        SET IDENTITY_INSERT [HomeStatItemTranslations] ON;
    EXEC(N'INSERT INTO [HomeStatItemTranslations] ([Id], [HomeStatItemId], [Label], [Locale])
    VALUES (''dddd0020-0000-0000-0000-000000000001'', ''dddd0010-0000-0000-0000-000000000001'', N''معرض دولي سنوياً'', N''ar''),
    (''dddd0020-0000-0000-0000-000000000002'', ''dddd0010-0000-0000-0000-000000000001'', N''International Exhibitions'', N''en''),
    (''dddd0020-0000-0000-0000-000000000003'', ''dddd0010-0000-0000-0000-000000000001'', N''Yıllık Uluslararası Fuar'', N''tr''),
    (''dddd0020-0000-0000-0000-000000000011'', ''dddd0010-0000-0000-0000-000000000002'', N''شركة عارضة ومشاركة'', N''ar''),
    (''dddd0020-0000-0000-0000-000000000012'', ''dddd0010-0000-0000-0000-000000000002'', N''Exhibiting Companies'', N''en''),
    (''dddd0020-0000-0000-0000-000000000013'', ''dddd0010-0000-0000-0000-000000000002'', N''Katılımcı ve Ortak Şirket'', N''tr''),
    (''dddd0020-0000-0000-0000-000000000021'', ''dddd0010-0000-0000-0000-000000000003'', N''زائر ومشتري تجاري'', N''ar''),
    (''dddd0020-0000-0000-0000-000000000022'', ''dddd0010-0000-0000-0000-000000000003'', N''Trade Visitors'', N''en''),
    (''dddd0020-0000-0000-0000-000000000023'', ''dddd0010-0000-0000-0000-000000000003'', N''Ticari Ziyaretçi ve Alıcı'', N''tr''),
    (''dddd0020-0000-0000-0000-000000000031'', ''dddd0010-0000-0000-0000-000000000004'', N''دولة ممثلة بالوفود'', N''ar''),
    (''dddd0020-0000-0000-0000-000000000032'', ''dddd0010-0000-0000-0000-000000000004'', N''Participating Countries'', N''en''),
    (''dddd0020-0000-0000-0000-000000000033'', ''dddd0010-0000-0000-0000-000000000004'', N''Heyetlerle Temsil Edilen Ülke'', N''tr'')');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'HomeStatItemId', N'Label', N'Locale') AND [object_id] = OBJECT_ID(N'[HomeStatItemTranslations]'))
        SET IDENTITY_INSERT [HomeStatItemTranslations] OFF;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261205215647_AddHomeStatsSection'
)
BEGIN
    CREATE INDEX [IX_HomeStatItems_SortOrder] ON [HomeStatItems] ([SortOrder]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261205215647_AddHomeStatsSection'
)
BEGIN
    CREATE UNIQUE INDEX [IX_HomeStatItemTranslations_HomeStatItemId_Locale] ON [HomeStatItemTranslations] ([HomeStatItemId], [Locale]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261205215647_AddHomeStatsSection'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261205215647_AddHomeStatsSection', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208182823_AddLegalPagesSchema'
)
BEGIN
    CREATE TABLE [LegalPages] (
        [Id] uniqueidentifier NOT NULL,
        [Kind] int NOT NULL,
        [Slug] nvarchar(80) NOT NULL,
        [IsPublished] bit NOT NULL DEFAULT CAST(0 AS bit),
        [HasBeenPublished] bit NOT NULL DEFAULT CAST(0 AS bit),
        [PublishedAtUtc] datetime2 NULL,
        [EffectiveDate] date NULL,
        [ShowInFooter] bit NOT NULL DEFAULT CAST(1 AS bit),
        [FooterOrder] int NOT NULL DEFAULT 0,
        [RowVersion] nvarchar(64) NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        [CreatedBy] nvarchar(max) NULL,
        [LastModifiedAtUtc] datetime2 NULL,
        [LastModifiedBy] nvarchar(max) NULL,
        CONSTRAINT [PK_LegalPages] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208182823_AddLegalPagesSchema'
)
BEGIN
    CREATE TABLE [LegalPageRevisions] (
        [Id] uniqueidentifier NOT NULL,
        [LegalPageId] uniqueidentifier NOT NULL,
        [Locale] nvarchar(10) NOT NULL,
        [ContentHtml] nvarchar(max) NOT NULL,
        [TitleSnapshot] nvarchar(200) NOT NULL,
        [ChangedBy] nvarchar(256) NULL,
        [ChangedAtUtc] datetime2 NOT NULL,
        [ContentHash] nvarchar(64) NOT NULL,
        [Reason] int NOT NULL,
        CONSTRAINT [PK_LegalPageRevisions] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_LegalPageRevisions_LegalPages_LegalPageId] FOREIGN KEY ([LegalPageId]) REFERENCES [LegalPages] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208182823_AddLegalPagesSchema'
)
BEGIN
    CREATE TABLE [LegalPageTranslations] (
        [Id] uniqueidentifier NOT NULL,
        [LegalPageId] uniqueidentifier NOT NULL,
        [Locale] nvarchar(10) NOT NULL,
        [Title] nvarchar(200) NOT NULL,
        [ContentHtml] nvarchar(max) NULL,
        [SeoTitle] nvarchar(70) NULL,
        [SeoDescription] nvarchar(170) NULL,
        CONSTRAINT [PK_LegalPageTranslations] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_LegalPageTranslations_LegalPages_LegalPageId] FOREIGN KEY ([LegalPageId]) REFERENCES [LegalPages] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208182823_AddLegalPagesSchema'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'CreatedAtUtc', N'CreatedBy', N'EffectiveDate', N'FooterOrder', N'Kind', N'LastModifiedAtUtc', N'LastModifiedBy', N'PublishedAtUtc', N'RowVersion', N'ShowInFooter', N'Slug') AND [object_id] = OBJECT_ID(N'[LegalPages]'))
        SET IDENTITY_INSERT [LegalPages] ON;
    EXEC(N'INSERT INTO [LegalPages] ([Id], [CreatedAtUtc], [CreatedBy], [EffectiveDate], [FooterOrder], [Kind], [LastModifiedAtUtc], [LastModifiedBy], [PublishedAtUtc], [RowVersion], [ShowInFooter], [Slug])
    VALUES (''eeee0001-0000-0000-0000-000000000001'', ''2026-12-08T00:00:00.0000000Z'', N''system-migration'', NULL, 1, 1, NULL, NULL, NULL, N''legal-privacy-v1'', CAST(1 AS bit), N''privacy-policy''),
    (''eeee0001-0000-0000-0000-000000000002'', ''2026-12-08T00:00:00.0000000Z'', N''system-migration'', NULL, 2, 2, NULL, NULL, NULL, N''legal-kvkk-v1'', CAST(1 AS bit), N''kvkk''),
    (''eeee0001-0000-0000-0000-000000000003'', ''2026-12-08T00:00:00.0000000Z'', N''system-migration'', NULL, 3, 3, NULL, NULL, NULL, N''legal-terms-v1'', CAST(1 AS bit), N''terms''),
    (''eeee0001-0000-0000-0000-000000000004'', ''2026-12-08T00:00:00.0000000Z'', N''system-migration'', NULL, 4, 4, NULL, NULL, NULL, N''legal-cookies-v1'', CAST(1 AS bit), N''cookies'')');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'CreatedAtUtc', N'CreatedBy', N'EffectiveDate', N'FooterOrder', N'Kind', N'LastModifiedAtUtc', N'LastModifiedBy', N'PublishedAtUtc', N'RowVersion', N'ShowInFooter', N'Slug') AND [object_id] = OBJECT_ID(N'[LegalPages]'))
        SET IDENTITY_INSERT [LegalPages] OFF;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208182823_AddLegalPagesSchema'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'ContentHtml', N'LegalPageId', N'Locale', N'SeoDescription', N'SeoTitle', N'Title') AND [object_id] = OBJECT_ID(N'[LegalPageTranslations]'))
        SET IDENTITY_INSERT [LegalPageTranslations] ON;
    EXEC(N'INSERT INTO [LegalPageTranslations] ([Id], [ContentHtml], [LegalPageId], [Locale], [SeoDescription], [SeoTitle], [Title])
    VALUES (''eeee0010-0000-0000-0000-000000000001'', N''<p>[TODO: legal text to be provided by the client / their lawyer]</p>'', ''eeee0001-0000-0000-0000-000000000001'', N''ar'', NULL, NULL, N''سياسة الخصوصية''),
    (''eeee0010-0000-0000-0000-000000000002'', N''<p>[TODO: legal text to be provided by the client / their lawyer]</p>'', ''eeee0001-0000-0000-0000-000000000001'', N''en'', NULL, NULL, N''[TODO]''),
    (''eeee0010-0000-0000-0000-000000000003'', N''<p>[TODO: legal text to be provided by the client / their lawyer]</p>'', ''eeee0001-0000-0000-0000-000000000001'', N''tr'', NULL, NULL, N''[TODO]''),
    (''eeee0020-0000-0000-0000-000000000001'', N''<p>[TODO: legal text to be provided by the client / their lawyer]</p>'', ''eeee0001-0000-0000-0000-000000000002'', N''ar'', NULL, NULL, N''إشعار KVKK''),
    (''eeee0020-0000-0000-0000-000000000002'', N''<p>[TODO: legal text to be provided by the client / their lawyer]</p>'', ''eeee0001-0000-0000-0000-000000000002'', N''en'', NULL, NULL, N''[TODO]''),
    (''eeee0020-0000-0000-0000-000000000003'', N''<p>[TODO: legal text to be provided by the client / their lawyer]</p>'', ''eeee0001-0000-0000-0000-000000000002'', N''tr'', NULL, NULL, N''[TODO]''),
    (''eeee0030-0000-0000-0000-000000000001'', N''<p>[TODO: legal text to be provided by the client / their lawyer]</p>'', ''eeee0001-0000-0000-0000-000000000003'', N''ar'', NULL, NULL, N''الشروط والأحكام''),
    (''eeee0030-0000-0000-0000-000000000002'', N''<p>[TODO: legal text to be provided by the client / their lawyer]</p>'', ''eeee0001-0000-0000-0000-000000000003'', N''en'', NULL, NULL, N''[TODO]''),
    (''eeee0030-0000-0000-0000-000000000003'', N''<p>[TODO: legal text to be provided by the client / their lawyer]</p>'', ''eeee0001-0000-0000-0000-000000000003'', N''tr'', NULL, NULL, N''[TODO]''),
    (''eeee0040-0000-0000-0000-000000000001'', N''<p>[TODO: legal text to be provided by the client / their lawyer]</p>'', ''eeee0001-0000-0000-0000-000000000004'', N''ar'', NULL, NULL, N''سياسة ملفات تعريف الارتباط''),
    (''eeee0040-0000-0000-0000-000000000002'', N''<p>[TODO: legal text to be provided by the client / their lawyer]</p>'', ''eeee0001-0000-0000-0000-000000000004'', N''en'', NULL, NULL, N''[TODO]''),
    (''eeee0040-0000-0000-0000-000000000003'', N''<p>[TODO: legal text to be provided by the client / their lawyer]</p>'', ''eeee0001-0000-0000-0000-000000000004'', N''tr'', NULL, NULL, N''[TODO]'')');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'ContentHtml', N'LegalPageId', N'Locale', N'SeoDescription', N'SeoTitle', N'Title') AND [object_id] = OBJECT_ID(N'[LegalPageTranslations]'))
        SET IDENTITY_INSERT [LegalPageTranslations] OFF;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208182823_AddLegalPagesSchema'
)
BEGIN
    CREATE INDEX [IX_LegalPageRevisions_LegalPageId_Locale_ChangedAtUtc] ON [LegalPageRevisions] ([LegalPageId], [Locale], [ChangedAtUtc]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208182823_AddLegalPagesSchema'
)
BEGIN
    CREATE INDEX [IX_LegalPages_IsPublished_ShowInFooter_FooterOrder] ON [LegalPages] ([IsPublished], [ShowInFooter], [FooterOrder]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208182823_AddLegalPagesSchema'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [IX_LegalPages_Kind] ON [LegalPages] ([Kind]) WHERE Kind <> 5');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208182823_AddLegalPagesSchema'
)
BEGIN
    CREATE UNIQUE INDEX [IX_LegalPages_Slug] ON [LegalPages] ([Slug]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208182823_AddLegalPagesSchema'
)
BEGIN
    CREATE UNIQUE INDEX [IX_LegalPageTranslations_LegalPageId_Locale] ON [LegalPageTranslations] ([LegalPageId], [Locale]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208182823_AddLegalPagesSchema'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261208182823_AddLegalPagesSchema', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208233934_AddHomeSeoToSiteSettings'
)
BEGIN
    ALTER TABLE [SiteSettingsTranslations] ADD [HomeOgImageHeight] int NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208233934_AddHomeSeoToSiteSettings'
)
BEGIN
    ALTER TABLE [SiteSettingsTranslations] ADD [HomeOgImageUrl] nvarchar(500) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208233934_AddHomeSeoToSiteSettings'
)
BEGIN
    ALTER TABLE [SiteSettingsTranslations] ADD [HomeOgImageWidth] int NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208233934_AddHomeSeoToSiteSettings'
)
BEGIN
    ALTER TABLE [SiteSettingsTranslations] ADD [HomeSeoDescription] nvarchar(170) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208233934_AddHomeSeoToSiteSettings'
)
BEGIN
    ALTER TABLE [SiteSettingsTranslations] ADD [HomeSeoTitle] nvarchar(70) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208233934_AddHomeSeoToSiteSettings'
)
BEGIN
    EXEC(N'UPDATE [SiteSettingsTranslations] SET [HomeOgImageHeight] = NULL, [HomeOgImageUrl] = NULL, [HomeOgImageWidth] = NULL, [HomeSeoDescription] = N''هلا جروب شركة متخصصة في تنظيم المعارض والمؤتمرات الدولية في تركيا والمنطقة العربية: حجز وتصميم الأجنحة، الوفود التجارية، ولقاءات الأعمال B2B.'', [HomeSeoTitle] = N''هلا جروب | بوابتك إلى أهم المعارض والمؤتمرات الدولية في تركيا''
    WHERE [Id] = ''bbbb0001-0000-0000-0000-000000000011'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208233934_AddHomeSeoToSiteSettings'
)
BEGIN
    EXEC(N'UPDATE [SiteSettingsTranslations] SET [HomeOgImageHeight] = NULL, [HomeOgImageUrl] = NULL, [HomeOgImageWidth] = NULL, [HomeSeoDescription] = N''Hala Group organizes international exhibitions and conferences in Turkey and the Arab region, from booth design and booking to trade delegations and B2B matchmaking.'', [HomeSeoTitle] = N''Hala Group | International Exhibitions & Conferences in Turkey''
    WHERE [Id] = ''bbbb0001-0000-0000-0000-000000000012'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208233934_AddHomeSeoToSiteSettings'
)
BEGIN
    EXEC(N'UPDATE [SiteSettingsTranslations] SET [HomeOgImageHeight] = NULL, [HomeOgImageUrl] = NULL, [HomeOgImageWidth] = NULL, [HomeSeoDescription] = N''Hala Group, Türkiye ve Arap bölgesinde uluslararası fuar ve konferans organizasyonları, stant tasarımı, ticari heyetler ve B2B iş görüşmeleri sunar.'', [HomeSeoTitle] = N''Hala Group | Türkiye''''deki Uluslararası Fuarlar ve Konferanslar''
    WHERE [Id] = ''bbbb0001-0000-0000-0000-000000000013'';
    SELECT @@ROWCOUNT');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208233934_AddHomeSeoToSiteSettings'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261208233934_AddHomeSeoToSiteSettings', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261209002800_UpdateHomeSeoDefaults'
)
BEGIN

    UPDATE SiteSettingsTranslations
    SET HomeSeoTitle = N'هلا جروب | تنظيم المعارض والمؤتمرات الدولية في تركيا'
    WHERE Locale = 'ar'
      AND (HomeSeoTitle IS NULL OR HomeSeoTitle = N'هلا جروب | بوابتك إلى أهم المعارض والمؤتمرات الدولية في تركيا');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261209002800_UpdateHomeSeoDefaults'
)
BEGIN

    UPDATE SiteSettingsTranslations
    SET HomeSeoDescription = N'تصفح المعارض والمؤتمرات القادمة مع هلا جروب في تركيا والمنطقة العربية، وتعرف على خدمات تنظيم الأجنحة والفعاليات والتواصل المباشر.'
    WHERE Locale = 'ar'
      AND (HomeSeoDescription IS NULL OR HomeSeoDescription = N'هلا جروب شركة متخصصة في تنظيم المعارض والمؤتمرات الدولية في تركيا والمنطقة العربية: حجز وتصميم الأجنحة، الوفود التجارية، ولقاءات الأعمال B2B.');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261209002800_UpdateHomeSeoDefaults'
)
BEGIN

    UPDATE SiteSettingsTranslations
    SET HomeSeoTitle = N'Hala Group | International Exhibitions in Turkey'
    WHERE Locale = 'en'
      AND (HomeSeoTitle IS NULL OR HomeSeoTitle = N'Hala Group | International Exhibitions & Conferences in Turkey');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261209002800_UpdateHomeSeoDefaults'
)
BEGIN

    UPDATE SiteSettingsTranslations
    SET HomeSeoDescription = N'Explore upcoming exhibitions and conferences organized by Hala Group in Turkey and the Arab region, discover our services, and contact us.'
    WHERE Locale = 'en'
      AND (HomeSeoDescription IS NULL OR HomeSeoDescription = N'Hala Group organizes international exhibitions and conferences in Turkey and the Arab region, from booth design and booking to trade delegations and B2B matchmaking.');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261209002800_UpdateHomeSeoDefaults'
)
BEGIN

    UPDATE SiteSettingsTranslations
    SET HomeSeoTitle = N'Hala Group | Türkiye''deki Uluslararası Fuarlar'
    WHERE Locale = 'tr'
      AND (HomeSeoTitle IS NULL OR HomeSeoTitle = N'Hala Group | Türkiye''deki Uluslararası Fuarlar ve Konferanslar');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261209002800_UpdateHomeSeoDefaults'
)
BEGIN

    UPDATE SiteSettingsTranslations
    SET HomeSeoDescription = N'Hala Group ile Türkiye ve Arap bölgesindeki yaklaşan fuar ve konferansları keşfedin, hizmetlerimizi inceleyin ve bizimle iletişime geçin.'
    WHERE Locale = 'tr'
      AND (HomeSeoDescription IS NULL OR HomeSeoDescription = N'Hala Group, Türkiye ve Arap bölgesinde uluslararası fuar ve konferans organizasyonları, stant tasarımı, ticari heyetler ve B2B iş görüşmeleri sunar.');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261209002800_UpdateHomeSeoDefaults'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261209002800_UpdateHomeSeoDefaults', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210132957_AddNormalizedSearchText'
)
BEGIN
    ALTER TABLE [VenueTranslations] ADD [SearchCity] nvarchar(4000) COLLATE Latin1_General_100_BIN2 NOT NULL DEFAULT N'';
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210132957_AddNormalizedSearchText'
)
BEGIN
    ALTER TABLE [VenueTranslations] ADD [SearchCountry] nvarchar(4000) COLLATE Latin1_General_100_BIN2 NOT NULL DEFAULT N'';
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210132957_AddNormalizedSearchText'
)
BEGIN
    ALTER TABLE [Venues] ADD [SearchText] nvarchar(4000) COLLATE Latin1_General_100_BIN2 NOT NULL DEFAULT N'';
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210132957_AddNormalizedSearchText'
)
BEGIN
    ALTER TABLE [Users] ADD [SearchText] nvarchar(4000) COLLATE Latin1_General_100_BIN2 NOT NULL DEFAULT N'';
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210132957_AddNormalizedSearchText'
)
BEGIN
    ALTER TABLE [Sectors] ADD [SearchText] nvarchar(4000) COLLATE Latin1_General_100_BIN2 NOT NULL DEFAULT N'';
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210132957_AddNormalizedSearchText'
)
BEGIN
    ALTER TABLE [Exhibitions] ADD [SearchText] nvarchar(4000) COLLATE Latin1_General_100_BIN2 NOT NULL DEFAULT N'';
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261210132957_AddNormalizedSearchText'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261210132957_AddNormalizedSearchText', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261221084440_AddHeroExhibitionIdToSiteHeroSettings'
)
BEGIN
    ALTER TABLE [SiteHeroSettings] ADD [HeroExhibitionId] uniqueidentifier NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261221084440_AddHeroExhibitionIdToSiteHeroSettings'
)
BEGIN
    CREATE INDEX [IX_SiteHeroSettings_HeroExhibitionId] ON [SiteHeroSettings] ([HeroExhibitionId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261221084440_AddHeroExhibitionIdToSiteHeroSettings'
)
BEGIN
    ALTER TABLE [SiteHeroSettings] ADD CONSTRAINT [FK_SiteHeroSettings_Exhibitions_HeroExhibitionId] FOREIGN KEY ([HeroExhibitionId]) REFERENCES [Exhibitions] ([Id]) ON DELETE SET NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261221084440_AddHeroExhibitionIdToSiteHeroSettings'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261221084440_AddHeroExhibitionIdToSiteHeroSettings', N'10.0.15');
END;

COMMIT;
GO

