using System;
using System.Collections.Generic;

namespace Server.Models;

public partial class User
{
    public int UserId { get; set; }

    public int RoleId { get; set; }

    public string Name { get; set; } = null!;

    public string Email { get; set; } = null!;

    public string Password { get; set; } = null!;

    public virtual DimRole Role { get; set; } = null!;

    public virtual ICollection<SpaceRequest> SpaceRequests { get; set; } = new List<SpaceRequest>();
}
