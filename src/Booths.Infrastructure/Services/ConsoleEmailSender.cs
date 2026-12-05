using Booths.Application.Common.Interfaces;
using Microsoft.Extensions.Logging;

namespace Booths.Infrastructure.Services;

public class ConsoleEmailSender : IEmailSender
{
    private readonly ILogger<ConsoleEmailSender> _logger;

    public ConsoleEmailSender(ILogger<ConsoleEmailSender> logger)
    {
        _logger = logger;
    }

    public Task SendEmailAsync(string toEmail, string subject, string htmlBody, CancellationToken cancellationToken = default)
    {
        _logger.LogInformation(
            "\n================== [OUTGOING EMAIL (DEV)] ==================\n" +
            "To: {ToEmail}\n" +
            "Subject: {Subject}\n" +
            "Body:\n{HtmlBody}\n" +
            "============================================================",
            toEmail,
            subject,
            htmlBody);

        return Task.CompletedTask;
    }
}
