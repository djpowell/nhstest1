using System;
using System.Collections.Generic;

namespace Server.Models;

public partial class DimStatus
{
    public int StatusId { get; set; }

    public string StatusCaption { get; set; } = null!;

    public virtual ICollection<SpaceRequest> SpaceRequests { get; set; } = new List<SpaceRequest>();
}
