create schema ef
go

create table ef.DimRoles
(
    RoleId      int         not null,
    RoleCaption varchar(20) not null,
    constraint DimRoles_pk
        primary key clustered (RoleId asc)
)
go

create table ef.DimStatus
(
    StatusId      int         not null,
    StatusCaption varchar(20) not null,
    constraint DimStatus_pk
        primary key clustered (StatusId asc)
)
go

create table ef.Regions
(
    RegionId   int identity,
    RegionName varchar(255) not null,
    constraint Regions_pk
        primary key clustered (RegionId asc)
)
go

create table ef.Sites
(
    SiteId   int identity,
    RegionId int          not null,
    SiteName varchar(100) not null,
    constraint Sites_pk
        primary key clustered (SiteId asc),
    constraint Sites_Regions_RegionId_fk
        foreign key (RegionId) references ef.Regions (RegionId)
)
go

create table ef.Buildings
(
    BuildingId   int identity,
    SiteId       int          not null,
    BuildingName varchar(100) not null,
    constraint Buildings_pk
        primary key clustered (BuildingId asc),
    constraint Buildings_Sites_SiteId_fk
        foreign key (SiteId) references ef.Sites (SiteId)
)
go

create table ef.Users
(
    UserId   int identity,
    RoleId   int          not null,
    Name     varchar(100) not null,
    Email    varchar(100) not null,
    Password varchar(100) not null,
    constraint Users_pk
        primary key clustered (UserId asc),
    constraint Users_DimRoles_RoleId_fk
        foreign key (RoleId) references ef.DimRoles (RoleId)
)
go

create table ef.SpaceRequests
(
    SpaceRequestId         int identity,
    RequesterUserId        int                        not null,
    CostCode               varchar(10)                not null,
    BudgetHolderName       varchar(100)               not null,
    BudgetHolderEmail      varchar(100)               not null,
    BuildingId             int                        not null,
    RequestedStartTime     datetime                   not null,
    RequestedEndTime       datetime                   not null,
    SinkRequired           bit                        not null,
    CouchRequired          bit                        not null,
    StatusId               int                        not null,
    RequestCreatedTime     datetime default GETDATE() not null,
    RequestApprovedTime    datetime,
    AdditionalRequirements varchar(max),
    constraint SpaceRequests_pk
        primary key clustered (SpaceRequestId asc),
    constraint SpaceRequests_Buildings_BuildingId_fk
        foreign key (BuildingId) references ef.Buildings (BuildingId),
    constraint SpaceRequests_DimStatus_StatusId_fk
        foreign key (StatusId) references ef.DimStatus (StatusId),
    constraint SpaceRequests_Users_UserId_fk
        foreign key (RequesterUserId) references ef.Users (UserId)
)
go

create unique index Users_Email_uindex
    on ef.Users (Email)
go

create view Locations as
select B.BuildingId,
       S.SiteId,
       R.RegionId,
       B.BuildingName,
       S.SiteName,
       R.RegionName
from ef.Buildings B
         inner join ef.Sites S on S.SiteId = B.SiteId
         inner join ef.Regions R on R.RegionId = S.RegionId
go

