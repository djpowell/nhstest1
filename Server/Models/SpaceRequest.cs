using System;
using System.Collections.Generic;

namespace Server.Models;

public partial class SpaceRequest
{
    public int SpaceRequestId { get; set; }

    public int RequesterUserId { get; set; }

    public string CostCode { get; set; } = null!;

    public string BudgetHolderName { get; set; } = null!;

    public string BudgetHolderEmail { get; set; } = null!;

    public int BuildingId { get; set; }

    public DateTime RequestedStartTime { get; set; }

    public DateTime RequestedEndTime { get; set; }

    public bool SinkRequired { get; set; }

    public bool CouchRequired { get; set; }

    public int StatusId { get; set; }

    public DateTime RequestCreatedTime { get; set; }

    public DateTime? RequestApprovedTime { get; set; }

    public string? AdditionalRequirements { get; set; }

    public virtual Building Building { get; set; } = null!;

    public virtual User RequesterUser { get; set; } = null!;

    public virtual DimStatus Status { get; set; } = null!;
}
