insert into ef.Users(RoleId, Name, Email, Password)
select iif(Role = 'Admin', 2, 1),
       Name,
       [Email Address],
       Password
from landing.land_users;

go

insert into ef.Regions(RegionName)
select distinct Region
from landing.land_locations;

go

insert into ef.Sites(RegionId, SiteName)
select distinct r.RegionId, land.Site
from landing.land_locations land
         inner join ef.Regions r on r.RegionName = land.Region;

go

insert into ef.Buildings(SiteId, BuildingName)
select distinct s.SiteId, land.Building
from landing.land_locations land
         inner join ef.Sites s on s.SiteName = land.Site;

go
