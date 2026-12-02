using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Options;
using Server.Data;
using Server.DTOs;
using Server.Models;
using Xunit;

namespace Server.Tests;

public class LoginTests
{
    private const string Email = "user@example.com";
    private const string Password = "Correct password 123!";

    [Fact]
    public async Task Login_requires_antiforgery_cookie_and_token()
    {
        using var factory = new TestFactory();
        using var client = factory.CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/login", new { Email, Password });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.DoesNotContain(response.Headers, header => header.Key == "Set-Cookie" && header.Value.Any(value => value.StartsWith("nhstest1.session=")));
    }

    [Fact]
    public async Task Login_rejects_token_without_matching_antiforgery_cookie()
    {
        using var factory = new TestFactory();
        using var first = factory.CreateClient();
        using var second = factory.CreateClient();
        var token = await first.GetFromJsonAsync<AntiforgeryTokenDto>("/api/auth/antiforgery");
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/auth/login");
        request.Headers.Add("X-CSRF-TOKEN", token!.RequestToken);
        request.Content = JsonContent.Create(new { Email, Password });
        var response = await second.SendAsync(request);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Valid_login_sets_cookie_and_session_claims()
    {
        using var factory = new TestFactory();
        await factory.SeedAsync(new PasswordHasher<User>().HashPassword(new User(), Password));
        using var client = factory.CreateClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/auth/session")).StatusCode);
        var response = await LoginAsync(client, Email, Password);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var cookie = Assert.Single(response.Headers.GetValues("Set-Cookie"), value => value.StartsWith("nhstest1.session="));
        Assert.Contains("httponly", cookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("samesite=lax", cookie, StringComparison.OrdinalIgnoreCase);
        var expected = new AuthSessionDto(42, "Test User", "Administrator", 1, Email);
        Assert.Equal(expected, await response.Content.ReadFromJsonAsync<AuthSessionDto>());
        var session = await client.GetAsync("/api/auth/session");
        Assert.Equal(HttpStatusCode.OK, session.StatusCode);
        Assert.Equal(expected, await session.Content.ReadFromJsonAsync<AuthSessionDto>());
    }

    [Fact]
    public async Task V2_login_does_not_rehash_password()
    {
        using var factory = new TestFactory();
        var hasher = new PasswordHasher<User>(Options.Create(new PasswordHasherOptions { CompatibilityMode = PasswordHasherCompatibilityMode.IdentityV2 }));
        var hash = hasher.HashPassword(new User(), Password);
        Assert.Equal(PasswordVerificationResult.SuccessRehashNeeded, new PasswordHasher<User>().VerifyHashedPassword(new User(), hash, Password));
        await factory.SeedAsync(hash);
        using var client = factory.CreateClient();
        Assert.Equal(HttpStatusCode.OK, (await LoginAsync(client, Email, Password)).StatusCode);
        Assert.Equal(hash, await factory.ReadPasswordAsync());
    }

    [Fact]
    public void Default_v3_hash_fits_database_column()
    {
        var hash = new PasswordHasher<User>().HashPassword(new User(), Password);
        Assert.Equal(1, Convert.FromBase64String(hash)[0]);
        Assert.True(hash.Length <= 100, $"Hash length was {hash.Length}");
    }

    [Theory]
    [InlineData("wrong-password")]
    [InlineData("")]
    [InlineData(null)]
    public async Task Invalid_supplied_password_is_rejected(string? suppliedPassword)
    {
        using var factory = new TestFactory();
        await factory.SeedAsync(new PasswordHasher<User>().HashPassword(new User(), Password));
        using var client = factory.CreateClient();
        await AssertInvalidAsync(client, Email, suppliedPassword);
    }

    [Theory]
    [InlineData("missing@example.com")]
    [InlineData("")]
    [InlineData(null)]
    public async Task Invalid_email_is_rejected(string? email)
    {
        using var factory = new TestFactory();
        await factory.SeedAsync(new PasswordHasher<User>().HashPassword(new User(), Password));
        using var client = factory.CreateClient();
        await AssertInvalidAsync(client, email, Password);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("plaintext password")]
    [InlineData("not-base64!")]
    [InlineData("AQ==")]
    [InlineData("/w==")]
    [InlineData("Af////8AAAAAAAEAAA==")]
    public async Task Invalid_stored_password_is_rejected(string? hash)
    {
        using var factory = new TestFactory();
        await factory.SeedAsync(hash);
        using var client = factory.CreateClient();
        await AssertInvalidAsync(client, Email, Password);
        Assert.Equal(hash, await factory.ReadPasswordAsync());
    }

    [Fact]
    public async Task Matching_plaintext_password_is_rejected()
    {
        using var factory = new TestFactory();
        await factory.SeedAsync(Password);
        using var client = factory.CreateClient();
        await AssertInvalidAsync(client, Email, Password);
    }

    private static async Task AssertInvalidAsync(HttpClient client, string? email, string? password)
    {
        var response = await LoginAsync(client, email, password);
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Contains("Invalid email or password.", await response.Content.ReadAsStringAsync());
        Assert.False(response.Headers.TryGetValues("Set-Cookie", out var cookies) && cookies.Any(value => value.StartsWith("nhstest1.session=")));
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/auth/session")).StatusCode);
    }

    private static async Task<HttpResponseMessage> LoginAsync(HttpClient client, string? email, string? password)
    {
        var token = await client.GetFromJsonAsync<AntiforgeryTokenDto>("/api/auth/antiforgery");
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/auth/login");
        request.Headers.Add("X-CSRF-TOKEN", token!.RequestToken);
        request.Content = JsonContent.Create(new { Email = email, Password = password });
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

        public async Task SeedAsync(string? hash)
        {
            using var scope = Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.Users.Add(new User { UserId = 42, Name = "Test User", Email = Email, Password = hash!, Role = new DimRole { RoleId = 1, RoleCaption = "Administrator" } });
            await db.SaveChangesAsync();
        }

        public async Task<string?> ReadPasswordAsync()
        {
            using var scope = Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            return (await db.Users.SingleAsync()).Password;
        }
    }
}