namespace Server.DTOs;

public sealed record AuthSessionDto(int UserId, string UserName, string Role, string Email);