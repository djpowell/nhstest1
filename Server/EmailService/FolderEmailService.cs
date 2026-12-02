using MimeKit;

namespace Server.EmailService;

public class FolderEmailService : IEmailService
{
    private readonly string folder;

    public FolderEmailService(string folder)
    {
        this.folder = folder;
    }

    public void Send(string from, string to, string subject, string body)
    {
        var message = new MimeMessage();
        message.From.Add(MailboxAddress.Parse(from));
        message.To.Add(MailboxAddress.Parse(to));
        message.Subject = subject;
        message.Body = new TextPart("plain") { Text = body };

        using var file = new FileStream(Path.Combine(folder, $"{Guid.NewGuid()}.eml"), FileMode.CreateNew);
        message.WriteTo(file);
    }
}