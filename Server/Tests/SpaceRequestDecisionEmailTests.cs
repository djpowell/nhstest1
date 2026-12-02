using Server.EmailService;
using Server.Models;
using Xunit;

namespace Server.Tests;

public class SpaceRequestDecisionEmailTests
{
    [Theory]
    [InlineData("accept", "approved")]
    [InlineData("reject", "rejected")]
    public void Send_includes_recipient_decision_and_request_details(string decision, string outcome)
    {
        var service = new RecordingEmailService();
        var request = new SpaceRequest
        {
            SpaceRequestId = 42,
            RequesterUser = new User { Name = "Requester", Email = "requester@example.com" },
            Building = new Building { BuildingName = "Clinic" },
            CostCode = "CC123",
            BudgetHolderName = "Budget Holder",
            BudgetHolderEmail = "budget@example.com",
            RequestedStartTime = new DateTime(2025, 2, 1, 9, 30, 0),
            RequestedEndTime = new DateTime(2025, 2, 1, 10, 45, 0),
            SinkRequired = true,
            CouchRequired = false,
            RequestCreatedTime = new DateTime(2025, 1, 1, 12, 0, 0),
            RequestApprovedTime = new DateTime(2025, 1, 2, 13, 0, 0),
            AdditionalRequirements = "Accessible room"
        };

        SpaceRequestDecisionEmail.Send(service, request, decision);

        Assert.Equal("Requester", service.Name);
        Assert.Equal("requester@example.com", service.Address);
        Assert.Equal($"Space request 42 {outcome}", service.Subject);
        Assert.Contains($"request has been {outcome}", service.Body);
        Assert.Contains("Reference: 42", service.Body);
        Assert.Contains("Building: Clinic", service.Body);
        Assert.Contains("2025-02-01 09:30", service.Body);
        Assert.Contains("2025-02-01 10:45", service.Body);
        Assert.Contains("Cost code: CC123", service.Body);
        Assert.Contains("Budget holder: Budget Holder", service.Body);
        Assert.Contains("Budget holder email: budget@example.com", service.Body);
        Assert.Contains("Sink required: Yes", service.Body);
        Assert.Contains("Couch required: No", service.Body);
        Assert.Contains("Request created: 2025-01-01 12:00", service.Body);
        Assert.Contains("Request approved: 2025-01-02 13:00", service.Body);
        Assert.Contains("Additional requirements:\nAccessible room", service.Body);
    }

    [Fact]
    public void Send_handles_missing_optional_fields()
    {
        var service = new RecordingEmailService();
        var request = new SpaceRequest
        {
            RequesterUser = new User { Name = "Requester", Email = "requester@example.com" },
            Building = new Building { BuildingName = "Clinic" },
            CouchRequired = true
        };

        SpaceRequestDecisionEmail.Send(service, request, "reject");

        Assert.Contains("Sink required: No", service.Body);
        Assert.Contains("Couch required: Yes", service.Body);
        Assert.Contains("Request approved: Not approved", service.Body);
        Assert.Contains("Additional requirements:\nNone", service.Body);
    }

    private sealed class RecordingEmailService : IEmailService
    {
        public string Name { get; private set; } = "";
        public string Address { get; private set; } = "";
        public string Subject { get; private set; } = "";
        public string Body { get; private set; } = "";

        public void Send(string toName, string toAddress, string subject, string body)
        {
            Name = toName;
            Address = toAddress;
            Subject = subject;
            Body = body;
        }
    }
}