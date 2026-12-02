namespace Server.EmailService;

public interface IEmailService
{ 
    void Send(string toName, string toAddress, string subject, string body);
}