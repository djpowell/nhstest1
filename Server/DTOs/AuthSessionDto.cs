namespace Server.DTOs;

public sealed record AuthSessionDto(int UserId, string Name, string Role, string Email);