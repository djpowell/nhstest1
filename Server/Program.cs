using Microsoft.EntityFrameworkCore;
using Server.Data;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

var app = builder.Build();

app.UseWhen(context => !context.Request.Path.StartsWithSegments("/api"), branch =>
{
    branch.UseDefaultFiles();
    branch.UseStaticFiles();
});

app.MapGet("/api/status", () => Results.Ok(new { message = "API is running" }));

app.MapGet("/api/auth/session", (AppDbContext db) =>
{
    // TODO fake implementation
    return new {userId = 1, userName = "Dave", role = "admin", email = "dave@example.com"};
});

app.MapGet("/api/requests/{requestId:int}", (AppDbContext db, int requestId) =>
{
    // TODO select columns
    return db.SpaceRequests.Find(requestId);
});

app.MapGet("/api/requests", (AppDbContext db) =>
{
    // TODO select columns
    // return db.SpaceRequests.ToList();
    var ret = db.SpaceRequests.Select(
            r => new
            {
                r.SpaceRequestId,
                r.Building.BuildingId,
                r.Building.BuildingName,
                r.Building.SiteId,
                r.Building.Site.SiteName,
                r.Building.Site.Region.RegionId,
                r.Building.Site.Region.RegionName,
                r.Status.StatusId,
                r.Status.StatusCaption,
                r.BudgetHolderEmail,
                r.BudgetHolderName,
                r.CostCode,
                r.CouchRequired,
                r.RequestApprovedTime,
                r.RequestCreatedTime,
                r.RequestedStartTime,
                r.RequestedEndTime,
                r.RequesterUser.UserId,
                r.RequesterUser.Name,
                r.RequesterUser.Email,
                r.RequesterUser.Role.RoleId,
                r.RequesterUser.Role.RoleCaption,
                r.AdditionalRequirements
            }
        );


    return ret;
});

app.MapGet("/api/locations", (AppDbContext db) =>
{
    // TODO select columns
    return db.Regions.ToList();
});

app.MapGet("/api/locations/{regionId:int}", (AppDbContext db, int regionId) =>
{
    // TODO select columns
    return db.Sites.Where(r => r.RegionId == regionId).ToList();
});

// TODO could confirm that region and site are sensible
app.MapGet($"/api/locations/{{regionId:int}}/{{siteId:int}}", (AppDbContext db, int regionId, int siteId) =>
{
    // TODO select columns
    return db.Buildings.Where(r => r.SiteId == siteId).ToList();
});

// TODO implement auth

app.MapFallback("/api/{**path}", () => Results.NotFound());
app.MapFallbackToFile("index.html");
app.Run();
