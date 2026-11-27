using System;
using System.Collections.Generic;

namespace Server.Models;

public partial class Building
{
    public int BuildingId { get; set; }

    public int SiteId { get; set; }

    public string BuildingName { get; set; } = null!;

    public virtual Site Site { get; set; } = null!;

    public virtual ICollection<SpaceRequest> SpaceRequests { get; set; } = new List<SpaceRequest>();
}
