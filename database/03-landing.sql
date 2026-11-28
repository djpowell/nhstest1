create schema landing
go

create table landing.land_locations
(
    Region   varchar(max),
    Building varchar(max),
    Site     varchar(max)
)
go

create table landing.land_users
(
    Name            varchar(max),
    [Email Address] varchar(max),
    Role            varchar(max),
    Password        varchar(max)
)
go

