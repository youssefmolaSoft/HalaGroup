namespace Booths.Application.Common.Exceptions;

public class NotFoundException : Exception
{
    public NotFoundException(string message) : base(message)
    {
    }

    public NotFoundException(string name, object key) : base($"Entity '{name}' ({key}) was not found.")
    {
    }
}

public class BusinessRuleException : Exception
{
    public string RuleName { get; }
    public IDictionary<string, string[]> Errors { get; }

    public BusinessRuleException(string message, string ruleName = "BusinessRuleViolation") : base(message)
    {
        RuleName = ruleName;
        Errors = new Dictionary<string, string[]>
        {
            { ruleName, new[] { message } }
        };
    }

    public BusinessRuleException(string message, IDictionary<string, string[]> errors, string ruleName = "BusinessRuleViolation") : base(message)
    {
        RuleName = ruleName;
        Errors = errors;
    }
}

public class ValidationException : Exception
{
    public IDictionary<string, string[]> Errors { get; }

    public ValidationException(string message) : base(message)
    {
        Errors = new Dictionary<string, string[]>
        {
            { "Validation", new[] { message } }
        };
    }

    public ValidationException(IDictionary<string, string[]> errors) : base("One or more validation failures have occurred.")
    {
        Errors = errors;
    }
}

public class UnauthorizedException : Exception
{
    public UnauthorizedException(string message = "غير مصرح بالدخول") : base(message)
    {
    }
}

public class ForbiddenException : Exception
{
    public ForbiddenException(string message = "ليس لديك الصلاحيات الكافية لتنفيذ هذا الإجراء") : base(message)
    {
    }
}

public class AccountLockedException : Exception
{
    public DateTimeOffset? LockoutEnd { get; }

    public AccountLockedException(DateTimeOffset? lockoutEnd, string message = "الحساب مقفل مؤقتاً بسبب تكرار محاولات تسجيل الدخول الفاشلة. يرجى المحاولة لاحقاً.") : base(message)
    {
        LockoutEnd = lockoutEnd;
    }
}

public class ConcurrencyConflictException : Exception
{
    public bool IsPreconditionFailed { get; }

    public ConcurrencyConflictException(
        string message = "قام شخص آخر بتعديل هذه الصفحة. يرجى إعادة تحميل الصفحة.",
        bool isPreconditionFailed = false) : base(message)
    {
        IsPreconditionFailed = isPreconditionFailed;
    }
}
