using MimeKit;

namespace Server.EmailService;

public class FolderEmailService : IEmailService
{
    private readonly string folder;
    private readonly string fromName;
    private readonly string fromAddress;

    public FolderEmailService(string folder, string fromName, string fromAddress)
    {
        this.folder = folder;
        this.fromName = fromName;
        this.fromAddress = fromAddress;
    }

    public void Send(string toName, string toAddress, string subject, string body)
    {
        var message = new MimeMessage();
        message.From.Add(new MailboxAddress(fromName, fromAddress));
        message.To.Add(new MailboxAddress(toName, toAddress));
        message.Subject = subject;
        message.Body = new TextPart("plain") { Text = body };

        using var file = new FileStream(Path.Combine(folder, $"{Guid.NewGuid()}.eml"), FileMode.CreateNew);
        message.WriteTo(file);
    }
}