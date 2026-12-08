using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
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

public class NewSpaceRequestValidationTests
{
    [Theory]
    [InlineData("costCode")]
    [InlineData("budgetHolderName")]
    [InlineData("budgetHolderEmail")]
    [InlineData("requestedStartTime")]
    [InlineData("requestedEndTime")]
    [InlineData("sinkRequired")]
    [InlineData("couchRequired")]
    public async Task Missing_required_fields_return_field_errors(string field)
    {
        var payload = CreatePayload();
        payload.Remove(field);

        await AssertInvalidAsync(payload, field);
    }

    [Theory]
    [InlineData("costCode")]
    [InlineData("budgetHolderName")]
    [InlineData("budgetHolderEmail")]
    [InlineData("requestedStartTime")]
    [InlineData("requestedEndTime")]
    [InlineData("sinkRequired")]
    [InlineData("couchRequired")]
    public async Task Null_required_fields_return_field_errors(string field)
    {
        var payload = CreatePayload();
        payload[field] = null;

        await AssertInvalidAsync(payload, field);
    }

    [Theory]
    [InlineData("costCode", "")]
    [InlineData("costCode", "   ")]
    [InlineData("budgetHolderName", "")]
    [InlineData("budgetHolderName", "   ")]
    [InlineData("budgetHolderEmail", "")]
    [InlineData("budgetHolderEmail", "   ")]
    public async Task Blank_required_text_returns_field_errors(string field, string value)
    {
        var payload = CreatePayload();
        payload[field] = value;

        await AssertInvalidAsync(payload, field);
    }

    [Theory]
    [InlineData("costCode", "12345678901")]
    [InlineData("budgetHolderName", "12345678901234567890123456789012345678901234567890123456789012345678901234567890123456789012345678901")]
    public async Task Oversized_required_text_returns_field_errors(string field, string value)
    {
        var payload = CreatePayload();
        payload[field] = value;

        await AssertInvalidAsync(payload, field);
    }

    [Fact]
    public async Task Oversized_email_returns_field_error()
    {
        var payload = CreatePayload();
        payload["budgetHolderEmail"] = new string('a', 89) + "@example.com";

        await AssertInvalidAsync(payload, "budgetHolderEmail");
    }

    [Theory]
    [InlineData("not-an-email")]
    [InlineData("holder@example")]
    [InlineData("holder @example.com")]
    public async Task Invalid_email_returns_field_error(string value)
    {
        var payload = CreatePayload();
        payload["budgetHolderEmail"] = value;

        await AssertInvalidAsync(payload, "budgetHolderEmail");
    }

    [Fact]
    public async Task End_time_less_than_one_minute_after_start_returns_field_error()
    {
        var payload = CreatePayload();
        payload["requestedStartTime"] = "2025-01-01T10:00:00Z";
        payload["requestedEndTime"] = "2025-01-01T10:00:59Z";

        await AssertInvalidAsync(payload, "requestedEndTime");
    }

    [Theory]
    [InlineData("[", "application/json")]
    [InlineData("{\"sinkRequired\":\"false\"}", "application/json")]
    [InlineData("{\"requestedStartTime\":\"not a date\"}", "application/json")]
    public async Task Invalid_json_and_type_binding_return_bad_request_without_saving(string body, string contentType)
    {
        using var factory = new TestFactory();
        await factory.SeedAsync();
        using var client = await factory.CreateAuthenticatedClientAsync();
        using var response = await PostAsync(client, body, contentType);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(0, await factory.ReadRequestCountAsync());
    }

    [Fact]
    public async Task Valid_boundary_lengths_allow_false_flags_optional_requirements_and_past_offset_dates()
    {
        using var factory = new TestFactory();
        await factory.SeedAsync();
        using var client = await factory.CreateAuthenticatedClientAsync();
        var payload = CreatePayload();
        payload["costCode"] = "1234567890";
        payload["budgetHolderName"] = new string('N', 100);
        payload["budgetHolderEmail"] = new string('a', 88) + "@example.com";
        payload["requestedStartTime"] = "2020-01-01T10:00:00-05:00";
        payload["requestedEndTime"] = "2020-01-01T10:01:00-05:00";
        payload["sinkRequired"] = false;
        payload["couchRequired"] = false;
        payload.Remove("additionalRequirements");

        using var response = await PostAsync(client, payload.ToJsonString());

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var savedRequest = await factory.ReadRequestAsync();
        Assert.Equal(1, savedRequest.RequesterUserId);
        Assert.Equal(1, savedRequest.BuildingId);
        Assert.Equal(1, savedRequest.StatusId);
        Assert.Equal("1234567890", savedRequest.CostCode);
        Assert.Equal(new string('N', 100), savedRequest.BudgetHolderName);
        Assert.Equal(new string('a', 88) + "@example.com", savedRequest.BudgetHolderEmail);
        Assert.Equal(2020, savedRequest.RequestedStartTime.Year);
        Assert.Equal(TimeSpan.FromMinutes(1), savedRequest.RequestedEndTime - savedRequest.RequestedStartTime);
        Assert.False(savedRequest.SinkRequired);
        Assert.False(savedRequest.CouchRequired);
        Assert.Null(savedRequest.AdditionalRequirements);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-2)]
    public async Task Nonexistent_nonpositive_building_id_returns_field_error_without_saving(int buildingId)
    {
        var payload = CreatePayload();
        payload["buildingId"] = buildingId;

        await AssertInvalidAsync(payload, "buildingId");
    }

    [Fact]
    public async Task Existing_negative_building_id_is_accepted()
    {
        using var factory = new TestFactory();
        await factory.SeedAsync();
        using var client = await factory.CreateAuthenticatedClientAsync();
        var payload = CreatePayload();
        payload["buildingId"] = -1;

        using var response = await PostAsync(client, payload.ToJsonString());

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(-1, (await factory.ReadRequestAsync()).BuildingId);
    }

    [Theory]
    [InlineData("missing")]
    [InlineData("null")]
    public async Task Missing_or_null_building_id_returns_field_error_without_saving(string mode)
    {
        var payload = CreatePayload();
        if (mode == "missing")
        {
            payload.Remove("buildingId");
        }
        else
        {
            payload["buildingId"] = null;
        }

        await AssertInvalidAsync(payload, "buildingId");
    }

    [Fact]
    public async Task Nonexistent_building_returns_field_error_without_saving()
    {
        var payload = CreatePayload();
        payload["buildingId"] = 999;

        await AssertInvalidAsync(payload, "buildingId");
    }

    [Fact]
    public async Task Anonymous_request_is_unauthorized()
    {
        using var factory = new TestFactory();
        await factory.SeedAsync();
        using var client = factory.CreateClient();
        using var response = await PostWithoutAntiforgeryAsync(client, CreatePayload().ToJsonString());

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal(0, await factory.ReadRequestCountAsync());
    }

    [Fact]
    public async Task Administrator_cannot_create_a_request()
    {
        using var factory = new TestFactory();
        await factory.SeedAsync();
        using var client = await factory.CreateAuthenticatedClientAsync("admin@example.com");
        using var response = await PostAsync(client, CreatePayload().ToJsonString());

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Equal(0, await factory.ReadRequestCountAsync());
    }

    [Fact]
    public async Task Request_without_antiforgery_token_is_rejected()
    {
        using var factory = new TestFactory();
        await factory.SeedAsync();
        using var client = await factory.CreateAuthenticatedClientAsync();
        using var response = await PostWithoutAntiforgeryAsync(client, CreatePayload().ToJsonString());

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(0, await factory.ReadRequestCountAsync());
    }

    private static JsonObject CreatePayload() => new()
    {
        ["costCode"] = "CC-123",
        ["budgetHolderName"] = "Budget Holder",
        ["budgetHolderEmail"] = "holder@example.com",
        ["buildingId"] = 1,
        ["requestedStartTime"] = "2025-01-01T10:00:00Z",
        ["requestedEndTime"] = "2025-01-01T11:00:00Z",
        ["sinkRequired"] = true,
        ["couchRequired"] = true,
        ["additionalRequirements"] = null
    };

    private static async Task AssertInvalidAsync(JsonObject payload, string field)
    {
        using var factory = new TestFactory();
        await factory.SeedAsync();
        using var client = await factory.CreateAuthenticatedClientAsync();
        using var response = await PostAsync(client, payload.ToJsonString());

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        using var document = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync());
        var errors = document.RootElement.GetProperty("errors");
        Assert.True(errors.TryGetProperty(field, out _), $"Expected a validation error for '{field}'.");
        Assert.Equal(0, await factory.ReadRequestCountAsync());
    }

    private static async Task<HttpResponseMessage> PostAsync(HttpClient client, string body, string contentType = "application/json")
    {
        var token = await client.GetFromJsonAsync<AntiforgeryTokenDto>("/api/auth/antiforgery");
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/request/new");
        request.Headers.Add("X-CSRF-TOKEN", token!.RequestToken);
        request.Content = new StringContent(body, Encoding.UTF8, contentType);
        return await client.SendAsync(request);
    }

    private static async Task<HttpResponseMessage> PostWithoutAntiforgeryAsync(HttpClient client, string body)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/request/new");
        request.Content = new StringContent(body, Encoding.UTF8, "application/json");
        return await client.SendAsync(request);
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
            var role = new DimRole { RoleId = 1, RoleCaption = "Requester" };
            var administratorRole = new DimRole { RoleId = 2, RoleCaption = "Administrator" };
            var requester = new User { UserId = 1, Name = "Requester", Email = "requester@example.com", Role = role };
            requester.Password = new PasswordHasher<User>().HashPassword(requester, "password");
            var administrator = new User { UserId = 2, Name = "Administrator", Email = "admin@example.com", Role = administratorRole };
            administrator.Password = new PasswordHasher<User>().HashPassword(administrator, "password");
            var building = new Building
            {
                BuildingId = 1,
                BuildingName = "Building",
                Site = new Site { SiteId = 1, SiteName = "Site", Region = new Region { RegionId = 1, RegionName = "Region" } }
            };
            var negativeBuilding = new Building { BuildingId = -1, BuildingName = "Negative Building", Site = building.Site };
            db.Users.AddRange(requester, administrator);
            db.Buildings.AddRange(building, negativeBuilding);
            db.DimStatuses.Add(new DimStatus { StatusId = 1, StatusCaption = "Submitted" });
            await db.SaveChangesAsync();
        }

        public async Task<HttpClient> CreateAuthenticatedClientAsync(string email = "requester@example.com")
        {
            var client = CreateClient();
            var token = await client.GetFromJsonAsync<AntiforgeryTokenDto>("/api/auth/antiforgery");
            using var login = new HttpRequestMessage(HttpMethod.Post, "/api/auth/login");
            login.Headers.Add("X-CSRF-TOKEN", token!.RequestToken);
            login.Content = JsonContent.Create(new { Email = email, Password = "password" });
            Assert.Equal(HttpStatusCode.OK, (await client.SendAsync(login)).StatusCode);
            return client;
        }

        public async Task<int> ReadRequestCountAsync()
        {
            using var scope = Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            return await db.SpaceRequests.CountAsync();
        }

        public async Task<SpaceRequest> ReadRequestAsync()
        {
            using var scope = Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            return await db.SpaceRequests.SingleAsync();
        }
    }
}