using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Server.Data;
using Server.DTOs;
using Server.Models;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

// ASP.NET Core Identity
builder.Services.AddDbContext<IdentityDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddIdentityCore<IdentityUser<int>>()
    .AddRoles<IdentityRole<int>>()
    .AddEntityFrameworkStores<IdentityDbContext>();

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

// TODO don't allow create time to be set
app.MapPost("/api/request/new", (AppDbContext db, NewSpaceRequestDto req) =>
{
    const int userId = 1; // TODO get from session
    const int statusSubmitted = 1; // TODO get from db
    db.SpaceRequests.Add(new SpaceRequest
    {
        RequesterUserId = userId,
        CostCode = req.CostCode,
        BudgetHolderName = req.BudgetHolderName,
        BudgetHolderEmail = req.BudgetHolderEmail,
        BuildingId = req.BuildingId,
        RequestedStartTime = req.RequestedStartTime,
        RequestedEndTime = req.RequestedEndTime,
        SinkRequired = req.SinkRequired,
        CouchRequired = req.CouchRequired,
        StatusId = statusSubmitted,
        AdditionalRequirements = req.AdditionalRequirements
    });
    db.SaveChanges();
    return Results.Ok();
});

app.MapPost("/api/requests/{requestId:int}/approval", (AppDbContext db, SpaceRequestApprovalDto req) =>
{
    // TODO decide on the url path
    var request = db.SpaceRequests.Find(req.RequestId)
        ?? throw new Exception("Request not found"); // TODO handle errors
    // TODO validate the StatusId
    request.StatusId = req.StatusId;
    db.SaveChanges(); // TODO handle errors
    return Results.Ok();
});

app.MapGet("/api/requests/{requestId:int}", (AppDbContext db, int requestId) =>
{
    // TODO remove dupe select logic
    return db.SpaceRequests.Where(r => r.SpaceRequestId == requestId)
        .Select(r => new SpaceRequestDetailsDto
        {
            SpaceRequestId = r.SpaceRequestId, 
            BuildingId = r.Building.BuildingId,
            BuildingName = r.Building.BuildingName,
            SiteId = r.Building.SiteId,
            SiteName = r.Building.Site.SiteName,
            RegionId = r.Building.Site.Region.RegionId,
            RegionName = r.Building.Site.Region.RegionName,
            StatusId = r.Status.StatusId,
            StatusCaption = r.Status.StatusCaption,
            BudgetHolderEmail = r.BudgetHolderEmail,
            BudgetHolderName = r.BudgetHolderName,
            CostCode = r.CostCode,
            CouchRequired = r.CouchRequired,
            SinkRequired = r.SinkRequired,
            RequestApprovedTime = r.RequestApprovedTime,
            RequestCreatedTime = r.RequestCreatedTime,
            RequestedStartTime = r.RequestedStartTime,
            RequestedEndTime = r.RequestedEndTime,
            UserId = r.RequesterUser.UserId,
            Name = r.RequesterUser.Name,
            Email = r.RequesterUser.Email,
            RoleId = r.RequesterUser.Role.RoleId,
            RoleCaption = r.RequesterUser.Role.RoleCaption,
            AdditionalRequirements = r.AdditionalRequirements
        }).SingleOrDefault();
});

app.MapGet("/api/requests", (AppDbContext db) =>
{
    // TODO select columns
    // return db.SpaceRequests.ToList();
    var ret = db.SpaceRequests.Select(r => new SpaceRequestDetailsDto()
    {
        SpaceRequestId = r.SpaceRequestId,
        BuildingId = r.Building.BuildingId,
        BuildingName = r.Building.BuildingName,
        SiteId = r.Building.SiteId,
        SiteName = r.Building.Site.SiteName,
        RegionId = r.Building.Site.Region.RegionId,
        RegionName = r.Building.Site.Region.RegionName,
        StatusId = r.Status.StatusId,
        StatusCaption = r.Status.StatusCaption,
        BudgetHolderEmail = r.BudgetHolderEmail,
        BudgetHolderName = r.BudgetHolderName,
        CostCode = r.CostCode,
        CouchRequired = r.CouchRequired,
        SinkRequired = r.SinkRequired,
        RequestApprovedTime = r.RequestApprovedTime,
        RequestCreatedTime = r.RequestCreatedTime,
        RequestedStartTime = r.RequestedStartTime,
        RequestedEndTime = r.RequestedEndTime,
        UserId = r.RequesterUser.UserId,
        Name = r.RequesterUser.Name,
        Email = r.RequesterUser.Email,
        RoleId = r.RequesterUser.Role.RoleId,
        RoleCaption = r.RequesterUser.Role.RoleCaption,
        AdditionalRequirements = r.AdditionalRequirements
    }).ToList();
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