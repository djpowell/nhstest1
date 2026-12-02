using MimeKit;

namespace Server;

public static class PlainTextEmailExample
{
    public static MimeMessage CreateMessage()
    {
        var message = new MimeMessage();
        message.From.Add(new MailboxAddress("Sender", "sender@example.com"));
        message.To.Add(new MailboxAddress("Recipient", "recipient@example.com"));
        message.Subject = "Example subject";
        message.Body = new TextPart("plain") { Text = "Placeholder message text." };
        return message;
    }

    public static void WriteToFile(string path)
    {
        using var file = File.Create(path);
        CreateMessage().WriteTo(file);
    }
}