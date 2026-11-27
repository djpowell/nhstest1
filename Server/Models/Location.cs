using System;
using System.Collections.Generic;

namespace Server.Models;

public partial class Location
{
    public int BuildingId { get; set; }

    public int SiteId { get; set; }

    public int RegionId { get; set; }

    public string BuildingName { get; set; } = null!;

    public string SiteName { get; set; } = null!;

    public string RegionName { get; set; } = null!;
}
