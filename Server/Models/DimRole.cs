using System;
using System.Collections.Generic;

namespace Server.Models;

public partial class DimRole
{
    public int RoleId { get; set; }

    public string RoleCaption { get; set; } = null!;

    public virtual ICollection<User> Users { get; set; } = new List<User>();
}
