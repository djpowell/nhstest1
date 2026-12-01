using System.Security.Claims;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Server.Authentication;
using Server.Data;
using Server.DTOs;
using Server.Models;

const string sessionScheme = "UsersTableSession";
var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

// ASP.NET Core Identity
builder.Services.AddDbContext<IdentityDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddIdentityCore<IdentityUser<int>>()
    .AddRoles<IdentityRole<int>>()
    .AddEntityFrameworkStores<IdentityDbContext>();

builder.Services.AddAuthentication(sessionScheme).AddCookie(sessionScheme, options =>
{
    options.Events.OnRedirectToLogin = context =>
    {
        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        return Task.CompletedTask;
    };
});
builder.Services.AddAuthorization();
builder.Services.AddAntiforgery(options => options.HeaderName = "X-CSRF-TOKEN");

var app = builder.Build();

app.UseWhen(context => !context.Request.Path.StartsWithSegments("/api"), branch =>
{
    branch.UseDefaultFiles();
    branch.UseStaticFiles();
});

app.MapGet("/api/status", () => Results.Ok(new { message = "API is running" }));

app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/api/auth/antiforgery", (HttpContext context, IAntiforgery antiforgery) =>
{
    context.Response.Headers.CacheControl = "no-store";
    var tokens = antiforgery.GetAndStoreTokens(context);
    return Results.Ok(new AntiforgeryTokenDto(tokens.RequestToken!));
});

app.MapPost("/api/auth/login", async (AppDbContext db, HttpContext context, LoginRequestDto login) =>
{
    var user = await db.Users.Include(user => user.Role).SingleOrDefaultAsync(user => user.Email == login.Email);
    if (user is null || user.Password != login.Password)
    {
        return Results.Unauthorized();
    }

    var claims = new[]
    {
        new Claim(ClaimTypes.NameIdentifier, user.UserId.ToString()),
        new Claim(ClaimTypes.Name, user.Name),
        new Claim(ClaimTypes.Role, user.Role.RoleCaption),
        new Claim(ClaimTypes.Email, user.Email)
    };
    var principal = new ClaimsPrincipal(new ClaimsIdentity(claims, sessionScheme));
    await context.SignInAsync(sessionScheme, principal);
    return Results.Ok(new AuthSessionDto(user.UserId, user.Name, user.Role.RoleCaption, user.Email));
}).AddEndpointFilter<ApiAntiforgeryEndpointFilter>();

app.MapGet("/api/auth/session", (HttpContext context) =>
{
    if (context.User.Identity?.IsAuthenticated != true)
    {
        return Results.Unauthorized();
    }

    return Results.Ok(new AuthSessionDto(
        int.Parse(context.User.FindFirstValue(ClaimTypes.NameIdentifier)!),
        context.User.FindFirstValue(ClaimTypes.Name)!,
        context.User.FindFirstValue(ClaimTypes.Role)!,
        context.User.FindFirstValue(ClaimTypes.Email)!));
});

app.MapPost("/api/auth/logout", async (HttpContext context) =>
{
    await context.SignOutAsync(sessionScheme);
    return Results.NoContent();
}).AddEndpointFilter<ApiAntiforgeryEndpointFilter>();

var businessApi = app.MapGroup("/api").RequireAuthorization();

// TODO don't allow create time to be set
businessApi.MapPost("/request/new", (AppDbContext db, HttpContext context, NewSpaceRequestDto req) =>
{
    var userId = int.Parse(context.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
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
}).AddEndpointFilter<ApiAntiforgeryEndpointFilter>();

businessApi.MapPost("/requests/{requestId:int}/approval", (AppDbContext db, SpaceRequestApprovalDto req) =>
{
    // TODO decide on the url path
    var request = db.SpaceRequests.Find(req.RequestId)
        ?? throw new Exception("Request not found"); // TODO handle errors
    // TODO validate the StatusId
    request.StatusId = req.StatusId;
    db.SaveChanges(); // TODO handle errors
    return Results.Ok();
}).AddEndpointFilter<ApiAntiforgeryEndpointFilter>();

businessApi.MapGet("/requests/{requestId:int}", (AppDbContext db, int requestId) =>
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

businessApi.MapGet("/requests", (AppDbContext db) =>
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

businessApi.MapGet("/locations", (AppDbContext db) =>
{
    // TODO select columns
    return db.Regions.ToList();
});

businessApi.MapGet("/locations/{regionId:int}", (AppDbContext db, int regionId) =>
{
    // TODO select columns
    return db.Sites.Where(r => r.RegionId == regionId).ToList();
});

// TODO could confirm that region and site are sensible
businessApi.MapGet($"/locations/{{regionId:int}}/{{siteId:int}}", (AppDbContext db, int regionId, int siteId) =>
{
    // TODO select columns
    return db.Buildings.Where(r => r.SiteId == siteId).ToList();
});

app.MapFallback("/api/{**path}", () => Results.NotFound());
app.MapFallbackToFile("index.html");
app.Run();