namespace Server.DTOs;

public class SpaceRequestDetailsDto
{
    public int SpaceRequestId { get; set; }
    public int BuildingId { get; set; }
    public string BuildingName { get; set; }
    public int SiteId { get; set; }
    public string SiteName { get; set; }
    public int RegionId { get; set; }
    public string RegionName { get; set; }
    public int StatusId { get; set; }
    public string StatusCaption { get; set; }
    public string BudgetHolderEmail { get; set; }
    public string BudgetHolderName { get; set; }
    public string CostCode { get; set; }
    public bool CouchRequired { get; set; }
    public bool SinkRequired { get; set; }
    public DateTime? RequestApprovedTime { get; set; }
    public DateTime RequestCreatedTime { get; set; }
    public DateTime RequestedStartTime { get; set; }
    public DateTime RequestedEndTime { get; set; }
    public int UserId { get; set; }
    public string Name { get; set; }
    public string Email { get; set; }
    public int RoleId { get; set; }
    public string RoleCaption { get; set; }
    public string? AdditionalRequirements { get; set; }
}
