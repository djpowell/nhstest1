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
            RequestedStartTime = new DateTime(2025, 2, 1, 9, 30, 0),
            RequestedEndTime = new DateTime(2025, 2, 1, 10, 45, 0)
        };

        SpaceRequestDecisionEmail.Send(service, request, decision);

        Assert.Equal("Requester", service.Name);
        Assert.Equal("requester@example.com", service.Address);
        Assert.Equal($"Space request 42 {outcome}", service.Subject);
        Assert.Contains($"request 42 has been {outcome}", service.Body);
        Assert.Contains("Building: Clinic", service.Body);
        Assert.Contains("2025-02-01 09:30", service.Body);
        Assert.Contains("2025-02-01 10:45", service.Body);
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