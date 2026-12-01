namespace Server.DTOs;

public sealed record LoginRequestDto(string? Email, string? Password);