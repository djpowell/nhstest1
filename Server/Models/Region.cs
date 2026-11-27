using System;
using System.Collections.Generic;

namespace Server.Models;

public partial class Region
{
    public int RegionId { get; set; }

    public string RegionName { get; set; } = null!;

    public virtual ICollection<Site> Sites { get; set; } = new List<Site>();
}
