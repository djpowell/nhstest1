using System.Globalization;
using System.Security.Claims;
using System.Text.RegularExpressions;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Server.Authentication;
using Server.Data;
using Server.DTOs;
using Server.EmailService;
using Server.Models;

const string sessionScheme = "UsersTableSession";
const int administratorRoleId = 2;
const int submittedStatusId = 1;
const int acceptedStatusId = 2;
var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();

builder.Services.AddAntiforgery(options => options.HeaderName = "X-CSRF-TOKEN");
builder.Services.AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme = sessionScheme;
        options.DefaultChallengeScheme = sessionScheme;
        options.DefaultForbidScheme = sessionScheme;
    })
    .AddCookie(sessionScheme, options =>
    {
        options.Cookie.Name = "nhstest1.session";
        options.Cookie.HttpOnly = true;
        options.Cookie.IsEssential = true;
        options.Cookie.SameSite = SameSiteMode.Lax;
        options.Cookie.Path = "/";
        options.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
            ? CookieSecurePolicy.SameAsRequest
            : CookieSecurePolicy.Always;
        options.ExpireTimeSpan = TimeSpan.FromMinutes(30);
        options.SlidingExpiration = false;
        options.Events.OnRedirectToLogin = context =>
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            return Task.CompletedTask;
        };
        options.Events.OnRedirectToAccessDenied = context =>
        {
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            return Task.CompletedTask;
        };
    });
builder.Services.AddAuthorization();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("login", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions
        {
            AutoReplenishment = true,
            PermitLimit = 5,
            QueueLimit = 0,
            QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
            Window = TimeSpan.FromMinutes(1)
        }));
});

// Configure email service
var folder = builder.Configuration["EmailFolder:Folder"];
if (string.IsNullOrWhiteSpace(folder))
    throw new InvalidOperationException("EmailFolder:Folder must be configured.");
var fromName = builder.Configuration["EmailFolder:FromName"];
if (string.IsNullOrWhiteSpace(fromName))
    throw new InvalidOperationException("EmailFolder:FromName must be configured.");
var fromAddress = builder.Configuration["EmailFolder:FromAddress"];
if (string.IsNullOrWhiteSpace(fromAddress))
    throw new InvalidOperationException("EmailFolder:FromAddress must be configured.");

var contentRootPath = builder.Environment.ContentRootPath;
var emailFolder = Path.GetFullPath(folder, contentRootPath);
Console.WriteLine($"Email folder: {emailFolder}");
Directory.CreateDirectory(emailFolder); // create email folder if it doesn't exist

builder.Services.AddSingleton<IEmailService>(new FolderEmailService(emailFolder, fromName, fromAddress));


var app = builder.Build();

if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
    app.UseHttpsRedirection();
}

app.UseWhen(context => !context.Request.Path.StartsWithSegments("/api"), branch =>
{
    branch.UseDefaultFiles();
    branch.UseStaticFiles();
});

app.Use(async (context, next) =>
{
    if (context.Request.Path.StartsWithSegments("/api/auth"))
    {
        context.Response.Headers.CacheControl = "no-store";
    }

    await next();
});

app.UseRouting();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/api/status", () => Results.Ok(new { message = "API is running" }));

app.MapGet("/api/auth/antiforgery", (HttpContext context, IAntiforgery antiforgery) =>
{
    var tokens = antiforgery.GetAndStoreTokens(context);
    return Results.Ok(new AntiforgeryTokenDto(tokens.RequestToken!));
});

app.MapPost("/api/auth/login", async (
    HttpContext context,
    LoginRequestDto request,
    AppDbContext db,
    IPasswordHasher<User> passwordHasher) =>
{
    if (string.IsNullOrWhiteSpace(request.Email) || request.Password is null)
    {
        return InvalidCredentials();
    }

    var user = await db.Users
        .Include(candidate => candidate.Role)
        .SingleOrDefaultAsync(candidate => candidate.Email == request.Email, context.RequestAborted);

    if (user is null || string.IsNullOrEmpty(user.Password))
    {
        return InvalidCredentials();
    }

    try
    {
        var result = passwordHasher.VerifyHashedPassword(user, user.Password, request.Password);
        if (result is not (PasswordVerificationResult.Success or PasswordVerificationResult.SuccessRehashNeeded))
        {
            return InvalidCredentials();
        }
    }
    catch (FormatException)
    {
        return InvalidCredentials();
    }

    var claims = new[]
    {
        new Claim(ClaimTypes.NameIdentifier, user.UserId.ToString(CultureInfo.InvariantCulture)),
        new Claim(ClaimTypes.Name, user.Name),
        new Claim(ClaimTypes.Email, user.Email),
        new Claim(ClaimTypes.Role, user.Role.RoleCaption)
    };
    var identity = new ClaimsIdentity(claims, sessionScheme, ClaimTypes.Name, ClaimTypes.Role);
    await context.SignInAsync(sessionScheme, new ClaimsPrincipal(identity), new AuthenticationProperties
    {
        IsPersistent = true
    });

    return Results.Ok(new AuthSessionDto(user.UserId, user.Name, user.Role.RoleCaption, user.RoleId, user.Email));
}).RequireRateLimiting("login").AddEndpointFilter<ApiAntiforgeryEndpointFilter>();

app.MapGet("/api/auth/session", async (HttpContext context, AppDbContext db) =>
{
    var userId = int.Parse(
        context.User.FindFirstValue(ClaimTypes.NameIdentifier)!,
        CultureInfo.InvariantCulture);
    var user = await db.Users
        .Include(candidate => candidate.Role)
        .SingleOrDefaultAsync(candidate => candidate.UserId == userId, context.RequestAborted);

    if (user is null)
    {
        return Results.Unauthorized();
    }

    return Results.Ok(new AuthSessionDto(
        user.UserId,
        user.Name,
        user.Role.RoleCaption,
        user.RoleId,
        user.Email));
}).RequireAuthorization();

app.MapPost("/api/auth/logout", async (HttpContext context) =>
{
    await context.SignOutAsync(sessionScheme);
    return Results.NoContent();
}).AddEndpointFilter<ApiAntiforgeryEndpointFilter>();

// TODO don't allow create time to be set
app.MapPost("/api/request/new", async Task<IResult> (HttpContext context, AppDbContext db, NewSpaceRequestDto? req) =>
{
    if (req is null)
    {
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["request"] = ["A request body is required."]
        });
    }

    var errors = new Dictionary<string, string[]>(StringComparer.Ordinal);
    if (string.IsNullOrWhiteSpace(req.CostCode))
    {
        errors["costCode"] = ["Cost code is required."];
    }
    else if (req.CostCode.Length > 10)
    {
        errors["costCode"] = ["Cost code must be no more than 10 characters."];
    }

    if (string.IsNullOrWhiteSpace(req.BudgetHolderName))
    {
        errors["budgetHolderName"] = ["Budget holder name is required."];
    }
    else if (req.BudgetHolderName.Length > 100)
    {
        errors["budgetHolderName"] = ["Budget holder name must be no more than 100 characters."];
    }

    if (string.IsNullOrWhiteSpace(req.BudgetHolderEmail))
    {
        errors["budgetHolderEmail"] = ["Budget holder email is required."];
    }
    else
    {
        var emailErrors = new List<string>();
        if (req.BudgetHolderEmail.Length > 100)
        {
            emailErrors.Add("Budget holder email must be no more than 100 characters.");
        }

        if (!Regex.IsMatch(req.BudgetHolderEmail.Trim(), @"^[^\s@]+@[^\s@]+\.[^\s@]+$"))
        {
            emailErrors.Add("Budget holder email must be a valid email address.");
        }

        if (emailErrors.Count > 0)
        {
            errors["budgetHolderEmail"] = emailErrors.ToArray();
        }
    }

    if (req.BuildingId is null)
    {
        errors["buildingId"] = ["Building must be specified."];
    }

    if (req.RequestedStartTime is null)
    {
        errors["requestedStartTime"] = ["Requested start time is required."];
    }

    if (req.RequestedEndTime is null)
    {
        errors["requestedEndTime"] = ["Requested end time is required."];
    }

    if (req.RequestedStartTime is not null
        && req.RequestedEndTime is not null
        && req.RequestedEndTime.Value - req.RequestedStartTime.Value < TimeSpan.FromMinutes(1))
    {
        errors["requestedEndTime"] = ["Requested end time must be at least one minute after the start time."];
    }

    if (req.SinkRequired is null)
    {
        errors["sinkRequired"] = ["Sink requirement must be specified."];
    }

    if (req.CouchRequired is null)
    {
        errors["couchRequired"] = ["Couch requirement must be specified."];
    }

    if (errors.Count > 0)
    {
        return Results.ValidationProblem(errors);
    }

    if (!await db.Buildings.AnyAsync(building => building.BuildingId == req.BuildingId!.Value, context.RequestAborted))
    {
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["buildingId"] = ["The selected building does not exist."]
        });
    }

    var userId = int.Parse(context.User.FindFirstValue(ClaimTypes.NameIdentifier)!, CultureInfo.InvariantCulture);
    db.SpaceRequests.Add(new SpaceRequest
    {
        RequesterUserId = userId,
        CostCode = req.CostCode!,
        BudgetHolderName = req.BudgetHolderName!,
        BudgetHolderEmail = req.BudgetHolderEmail!,
        BuildingId = req.BuildingId!.Value,
        RequestedStartTime = req.RequestedStartTime!.Value,
        RequestedEndTime = req.RequestedEndTime!.Value,
        SinkRequired = req.SinkRequired!.Value,
        CouchRequired = req.CouchRequired!.Value,
        StatusId = submittedStatusId,
        AdditionalRequirements = req.AdditionalRequirements
    });
    await db.SaveChangesAsync(context.RequestAborted);
    return Results.Ok();
}).RequireAuthorization(policy => policy.RequireRole("Requester")).AddEndpointFilter<ApiAntiforgeryEndpointFilter>();

app.MapPost("/api/requests/{requestId:int}/approval", async Task<IResult> (
    HttpContext context,
    int requestId,
    SpaceRequestApprovalDto? req,
    AppDbContext db,
    IEmailService emailService) =>
{
    if (req?.Decision is not ("accept" or "reject"))
    {
        return Results.BadRequest(new { message = "Decision must be 'accept' or 'reject'." });
    }

    var userId = int.Parse(
        context.User.FindFirstValue(ClaimTypes.NameIdentifier)!,
        CultureInfo.InvariantCulture);
    var isAdministrator = await db.Users.AnyAsync(
        user => user.UserId == userId && user.RoleId == administratorRoleId,
        context.RequestAborted);
    if (!isAdministrator)
    {
        return Results.Forbid();
    }

    if (!await db.SpaceRequests.AnyAsync(
            request => request.SpaceRequestId == requestId,
            context.RequestAborted))
    {
        return Results.NotFound();
    }

    var statuses = await db.DimStatuses
        .AsNoTracking()
        .Select(status => new { status.StatusId, status.StatusCaption })
        .ToListAsync(context.RequestAborted);
    var rejectedStatusIds = statuses
        .Where(status => string.Equals(status.StatusCaption, "Rejected", StringComparison.Ordinal))
        .Select(status => status.StatusId)
        .ToArray();
    if (!statuses.Any(status => status.StatusId == submittedStatusId)
        || !statuses.Any(status => status.StatusId == acceptedStatusId)
        || rejectedStatusIds.Length != 1
        || rejectedStatusIds[0] == submittedStatusId
        || rejectedStatusIds[0] == acceptedStatusId)
    {
        return Results.Problem(
            detail: "Request status configuration is invalid.",
            statusCode: StatusCodes.Status500InternalServerError);
    }

    var submittedRequest = db.SpaceRequests.Where(
        request => request.SpaceRequestId == requestId && request.StatusId == submittedStatusId);
    var targetStatusId = req.Decision == "accept" ? acceptedStatusId : rejectedStatusIds[0];
    var updatedCount = req.Decision == "accept"
        ? await submittedRequest.ExecuteUpdateAsync(
            setters => setters
                .SetProperty(request => request.StatusId, targetStatusId)
                .SetProperty(request => request.RequestApprovedTime, DateTime.UtcNow),
            context.RequestAborted)
        : await submittedRequest.ExecuteUpdateAsync(
            setters => setters
                .SetProperty(request => request.StatusId, targetStatusId)
                .SetProperty(request => request.RequestApprovedTime, (DateTime?)null),
            context.RequestAborted);

    if (updatedCount == 0)
    {
        if (!await db.SpaceRequests.AnyAsync(
                request => request.SpaceRequestId == requestId,
                context.RequestAborted))
        {
            return Results.NotFound();
        }

        return Results.Conflict(new { message = "This request has already been decided. Reload to see its current status." });
    }

    var decidedRequest = await db.SpaceRequests
        .AsNoTracking()
        .Include(request => request.RequesterUser)
        .Include(request => request.Building)
        .SingleAsync(request => request.SpaceRequestId == requestId, context.RequestAborted);
    SpaceRequestDecisionEmail.Send(emailService, decidedRequest, req.Decision);

    return Results.NoContent();
}).RequireAuthorization().AddEndpointFilter<ApiAntiforgeryEndpointFilter>();

app.MapGet("/api/requests/{requestId:int}", async Task<IResult> (HttpContext context, AppDbContext db, int requestId) =>
{
    if (!int.TryParse(context.User.FindFirstValue(ClaimTypes.NameIdentifier), NumberStyles.None,
            CultureInfo.InvariantCulture, out var userId) || userId <= 0)
    {
        return Results.Unauthorized();
    }

    var requests = db.SpaceRequests.Where(r => r.SpaceRequestId == requestId);
    if (!context.User.IsInRole("Administrator"))
    {
        requests = requests.Where(r => r.RequesterUserId == userId);
    }

    // TODO remove dupe select logic
    var request = await requests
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
        }).SingleOrDefaultAsync(context.RequestAborted);
    return request is null ? Results.NotFound() : Results.Ok(request);
}).RequireAuthorization();

app.MapGet("/api/requests", async (HttpContext context, AppDbContext db) =>
{
    var query = context.Request.Query;
    if (query.Keys.Any(key => !string.Equals(key, "scope", StringComparison.OrdinalIgnoreCase)
            && !string.Equals(key, "status", StringComparison.OrdinalIgnoreCase)))
    {
        return Results.BadRequest();
    }

    if (query.TryGetValue("scope", out var scopeValues) && scopeValues.Count != 1
        || query.TryGetValue("status", out var statusValues) && statusValues.Count != 1)
    {
        return Results.BadRequest();
    }

    var scope = query.TryGetValue("scope", out scopeValues) ? scopeValues[0] : "mine";
    var status = query.TryGetValue("status", out statusValues) ? statusValues[0] : "all";
    if (scope is not ("mine" or "all") || status is not ("all" or "submitted" or "decided"))
    {
        return Results.BadRequest();
    }

    if (!int.TryParse(
            context.User.FindFirstValue(ClaimTypes.NameIdentifier),
            NumberStyles.None,
            CultureInfo.InvariantCulture,
            out var userId)
        || userId <= 0)
    {
        return Results.Unauthorized();
    }

    if (scope == "all")
    {
        if (status == "all")
        {
            return Results.BadRequest();
        }

        if (!context.User.IsInRole("Administrator"))
        {
            return Results.Forbid();
        }
    }

    IQueryable<SpaceRequest> requests = db.SpaceRequests;
    if (scope == "mine")
    {
        requests = requests.Where(request => request.RequesterUserId == userId);
    }
    if (status == "submitted")
    {
        requests = requests.Where(request => request.Status.StatusCaption == "Submitted");
    }
    else if (status == "decided")
    {
        requests = requests.Where(request => request.Status.StatusCaption == "Accepted"
            || request.Status.StatusCaption == "Rejected");
    }

    // TODO select columns
    // return db.SpaceRequests.ToList();
    var ret = await requests.OrderByDescending(r => r.RequestCreatedTime)
        .ThenByDescending(r => r.SpaceRequestId)
        .Select(r => new SpaceRequestDetailsDto()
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
    }).ToListAsync(context.RequestAborted);
    return Results.Ok(ret);
}).RequireAuthorization();

app.MapGet("/api/locations", (AppDbContext db) =>
{
    // TODO select columns
    return db.Regions.ToList();
}).RequireAuthorization();

app.MapGet("/api/locations/{regionId:int}", (AppDbContext db, int regionId) =>
{
    // TODO select columns
    return db.Sites.Where(r => r.RegionId == regionId).ToList();
}).RequireAuthorization();

// TODO could confirm that region and site are sensible
app.MapGet($"/api/locations/{{regionId:int}}/{{siteId:int}}", (AppDbContext db, int regionId, int siteId) =>
{
    // TODO select columns
    return db.Buildings.Where(r => r.SiteId == siteId).ToList();
}).RequireAuthorization();

app.MapFallback("/api/{**path}", () => Results.NotFound());
app.MapFallbackToFile("index.html");
app.Run();

static IResult InvalidCredentials() => Results.Json(
    new { message = "Invalid email or password." },
    statusCode: StatusCodes.Status401Unauthorized);

public partial class Program { }
