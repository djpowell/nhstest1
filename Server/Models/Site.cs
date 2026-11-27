using System;
using System.Collections.Generic;

namespace Server.Models;

public partial class Site
{
    public int SiteId { get; set; }

    public int RegionId { get; set; }

    public string SiteName { get; set; } = null!;

    public virtual ICollection<Building> Buildings { get; set; } = new List<Building>();

    public virtual Region Region { get; set; } = null!;
}
