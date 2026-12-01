using Microsoft.AspNetCore.Antiforgery;

namespace Server.Authentication;

public sealed class ApiAntiforgeryEndpointFilter : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var antiforgery = context.HttpContext.RequestServices.GetRequiredService<IAntiforgery>();
        if (!await AntiforgeryValidation.IsValidAsync(antiforgery, context.HttpContext))
        {
            return Results.Json(new { message = "Invalid antiforgery token." }, statusCode: StatusCodes.Status400BadRequest);
        }

        return await next(context);
    }
}