using System.Globalization;
using Server.Models;

namespace Server.EmailService;

public static class SpaceRequestDecisionEmail
{
    public static void Send(IEmailService emailService, SpaceRequest request, string decision)
    {
        var outcome = decision == "accept" ? "approved" : "rejected";
        var start = request.RequestedStartTime.ToString("yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture);
        var end = request.RequestedEndTime.ToString("yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture);
        var created = request.RequestCreatedTime.ToString("yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture);
        var approved = request.RequestApprovedTime?.ToString("yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture) ?? "Not approved";
        var body = $"Hello {request.RequesterUser.Name},\n\n" +
                   $"Your space request has been {outcome}.\n\n" +
                   $"Requested start: {start}\n" +
                   $"Requested end: {end}\n\n" +
                   $"Building: {request.Building.BuildingName}\n" +
                   $"Reference: {request.SpaceRequestId}\n" +
                   $"Cost code: {request.CostCode}\n" +
                   $"Budget holder: {request.BudgetHolderName}\n" +
                   $"Budget holder email: {request.BudgetHolderEmail}\n" +
                   $"Sink required: {(request.SinkRequired ? "Yes" : "No")}\n" +
                   $"Couch required: {(request.CouchRequired ? "Yes" : "No")}\n" +
                   $"Request created: {created}\n" +
                   $"Request approved: {approved}\n" +
                   $"Additional requirements:\n" +
                   $"{request.AdditionalRequirements ?? "None"}\n\n" +
                   "-- \n" + 
                   "MPFT Clinic Space\n" +
                   "(This is an automated email, do not reply)\n";

        emailService.Send(request.RequesterUser.Name, request.RequesterUser.Email,
            $"Space request {request.SpaceRequestId} {outcome}", body);
    }
}