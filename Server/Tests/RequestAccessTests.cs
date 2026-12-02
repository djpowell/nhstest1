using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Server.Data;
using Server.DTOs;
using Server.Models;
using Xunit;

namespace Server.Tests;

public class RequestAccessTests
{
    [Theory]
    [InlineData("one@example.com", 101, HttpStatusCode.OK)]
    [InlineData("one@example.com", 102, HttpStatusCode.NotFound)]
    [InlineData("two@example.com", 101, HttpStatusCode.NotFound)]
    [InlineData("admin@example.com", 101, HttpStatusCode.OK)]
    [InlineData("admin@example.com", 999, HttpStatusCode.NotFound)]
    public async Task Details_are_visible_only_to_owner_or_administrator(string email, int requestId, HttpStatusCode expected)
    {
        using var factory = new TestFactory();
        await factory.SeedAsync();
        using var client = factory.CreateClient();
        var token = await client.GetFromJsonAsync<AntiforgeryTokenDto>("/api/auth/antiforgery");
        using var login = new HttpRequestMessage(HttpMethod.Post, "/api/auth/login");
        login.Headers.Add("X-CSRF-TOKEN", token!.RequestToken);
        login.Content = JsonContent.Create(new { Email = email, Password = "password" });
        Assert.Equal(HttpStatusCode.OK, (await client.SendAsync(login)).StatusCode);

        var response = await client.GetAsync($"/api/requests/{requestId}");
        Assert.Equal(expected, response.StatusCode);
        if (expected == HttpStatusCode.OK)
        {
            var details = await response.Content.ReadFromJsonAsync<SpaceRequestDetailsDto>();
            Assert.Equal(requestId, details!.SpaceRequestId);
        }
    }

    [Fact]
    public async Task Anonymous_detail_request_is_unauthorized()
    {
        using var factory = new TestFactory();
        using var client = factory.CreateClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/requests/101")).StatusCode);
    }

    [Theory]
    [InlineData("one@example.com", "/api/requests", new[] { 104, 103, 101 })]
    [InlineData("one@example.com", "/api/requests?scope=mine&status=submitted", new[] { 104, 101 })]
    [InlineData("admin@example.com", "/api/requests?scope=all&status=submitted", new[] { 104, 101, 102 })]
    [InlineData("admin@example.com", "/api/requests?scope=all&status=decided", new[] { 103 })]
    public async Task Lists_are_ordered_by_creation_time_then_id_descending(string email, string url, int[] expected)
    {
        using var factory = new TestFactory();
        await factory.SeedAsync();
        using var client = factory.CreateClient();
        var token = await client.GetFromJsonAsync<AntiforgeryTokenDto>("/api/auth/antiforgery");
        using var login = new HttpRequestMessage(HttpMethod.Post, "/api/auth/login");
        login.Headers.Add("X-CSRF-TOKEN", token!.RequestToken);
        login.Content = JsonContent.Create(new { Email = email, Password = "password" });
        Assert.Equal(HttpStatusCode.OK, (await client.SendAsync(login)).StatusCode);

        var requests = await client.GetFromJsonAsync<SpaceRequestDetailsDto[]>(url);
        Assert.Equal(expected, requests!.Select(request => request.SpaceRequestId));
    }

    private sealed class TestFactory : WebApplicationFactory<Program>
    {
        private readonly string databaseName = Guid.NewGuid().ToString();

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            builder.UseEnvironment("Development");
            builder.ConfigureServices(services =>
            {
                services.RemoveAll<DbContextOptions<AppDbContext>>();
                services.RemoveAll<IDbContextOptionsConfiguration<AppDbContext>>();
                services.AddDbContext<AppDbContext>(options => options.UseInMemoryDatabase(databaseName, db => db.EnableNullChecks(false)));
            });
        }

        public async Task SeedAsync()
        {
            using var scope = Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var requester = new DimRole { RoleId = 1, RoleCaption = "Requester" };
            var admin = new DimRole { RoleId = 2, RoleCaption = "Administrator" };
            var hasher = new PasswordHasher<User>();
            var one = new User { UserId = 1, Name = "One", Email = "one@example.com", Role = requester };
            var two = new User { UserId = 2, Name = "Two", Email = "two@example.com", Role = requester };
            var administrator = new User { UserId = 3, Name = "Admin", Email = "admin@example.com", Role = admin };
            foreach (var user in new[] { one, two, administrator })
            {
                user.Password = hasher.HashPassword(user, "password");
            }
            var building = new Building { BuildingId = 1, BuildingName = "Building", Site = new Site { SiteId = 1, SiteName = "Site", Region = new Region { RegionId = 1, RegionName = "Region" } } };
            var status = new DimStatus { StatusId = 1, StatusCaption = "Submitted" };
            var approved = new DimStatus { StatusId = 2, StatusCaption = "Approved" };
            db.SpaceRequests.AddRange(
                new SpaceRequest { SpaceRequestId = 101, RequesterUser = one, Building = building, Status = status, RequestCreatedTime = new DateTime(2025, 1, 2) },
                new SpaceRequest { SpaceRequestId = 102, RequesterUser = two, Building = building, Status = status, RequestCreatedTime = new DateTime(2025, 1, 1) },
                new SpaceRequest { SpaceRequestId = 103, RequesterUser = one, Building = building, Status = approved, RequestCreatedTime = new DateTime(2025, 1, 3) },
                new SpaceRequest { SpaceRequestId = 104, RequesterUser = one, Building = building, Status = status, RequestCreatedTime = new DateTime(2025, 1, 3) });
            db.Users.Add(administrator);
            await db.SaveChangesAsync();
        }
    }
}