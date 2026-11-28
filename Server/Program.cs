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

app.MapGet("/api/requests", (AppDbContext db) =>
{
    // TODO select columns
    return db.SpaceRequests.ToList();
});

// TODO implement auth

app.MapFallback("/api/{**path}", () => Results.NotFound());
app.MapFallbackToFile("index.html");
app.Run();
