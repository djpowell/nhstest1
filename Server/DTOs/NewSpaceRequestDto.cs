namespace Server.DTOs;

public class NewSpaceRequestDto
{
    public string? CostCode { get; set; }

    public string? BudgetHolderName { get; set; }

    public string? BudgetHolderEmail { get; set; }

    public int? BuildingId { get; set; }

    public DateTime? RequestedStartTime { get; set; }

    public DateTime? RequestedEndTime { get; set; }

    public bool? SinkRequired { get; set; }

    public bool? CouchRequired { get; set; }

    public string? AdditionalRequirements { get; set; }

}
