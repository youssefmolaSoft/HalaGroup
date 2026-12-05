using Booths.Application.Auth.Constants;
using Booths.Application.Auth.Dtos;
using FluentValidation;

namespace Booths.Application.Auth.Validators;

public class LoginRequestValidator : AbstractValidator<LoginRequest>
{
    public LoginRequestValidator()
    {
        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("البريد الإلكتروني مطلوب")
            .EmailAddress().WithMessage("صيغة البريد الإلكتروني غير صالحة");

        RuleFor(x => x.Password)
            .NotEmpty().WithMessage("كلمة المرور مطلوبة");
    }
}

public class ForgotPasswordRequestValidator : AbstractValidator<ForgotPasswordRequest>
{
    public ForgotPasswordRequestValidator()
    {
        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("البريد الإلكتروني مطلوب")
            .EmailAddress().WithMessage("صيغة البريد الإلكتروني غير صالحة");
    }
}

public class ResetPasswordRequestValidator : AbstractValidator<ResetPasswordRequest>
{
    public ResetPasswordRequestValidator()
    {
        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("البريد الإلكتروني مطلوب")
            .EmailAddress().WithMessage("صيغة البريد الإلكتروني غير صالحة");

        RuleFor(x => x.Token)
            .NotEmpty().WithMessage("رمز إعادة التعيين مطلوب");

        RuleFor(x => x.NewPassword)
            .NotEmpty().WithMessage("كلمة المرور الجديدة مطلوبة")
            .MinimumLength(8).WithMessage("يجب أن لا تقل كلمة المرور عن 8 أحرف")
            .Matches(@"[A-Z]").WithMessage("يجب أن تحتوي كلمة المرور على حرف كبير واحد على الأقل")
            .Matches(@"[a-z]").WithMessage("يجب أن تحتوي كلمة المرور على حرف صغير واحد على الأقل")
            .Matches(@"[0-9]").WithMessage("يجب أن تحتوي كلمة المرور على رقم واحد على الأقل")
            .Matches(@"[\W_]").WithMessage("يجب أن تحتوي كلمة المرور على رمز خاص واحد على الأقل")
            .Must((req, pass) => string.IsNullOrWhiteSpace(pass) || !pass.Equals(req.Email, StringComparison.OrdinalIgnoreCase))
            .WithMessage("لا يمكن أن تكون كلمة المرور مطابقة للبريد الإلكتروني");
    }
}

public class AcceptInviteRequestValidator : AbstractValidator<AcceptInviteRequest>
{
    public AcceptInviteRequestValidator()
    {
        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("البريد الإلكتروني مطلوب")
            .EmailAddress().WithMessage("صيغة البريد الإلكتروني غير صالحة");

        RuleFor(x => x.Token)
            .NotEmpty().WithMessage("رمز قبول الدعوة مطلوب");

        RuleFor(x => x.Password)
            .NotEmpty().WithMessage("كلمة المرور مطلوبة")
            .MinimumLength(8).WithMessage("يجب أن لا تقل كلمة المرور عن 8 أحرف")
            .Matches(@"[A-Z]").WithMessage("يجب أن تحتوي كلمة المرور على حرف كبير واحد على الأقل")
            .Matches(@"[a-z]").WithMessage("يجب أن تحتوي كلمة المرور على حرف صغير واحد على الأقل")
            .Matches(@"[0-9]").WithMessage("يجب أن تحتوي كلمة المرور على رقم واحد على الأقل")
            .Matches(@"[\W_]").WithMessage("يجب أن تحتوي كلمة المرور على رمز خاص واحد على الأقل")
            .Must((req, pass) => string.IsNullOrWhiteSpace(pass) || !pass.Equals(req.Email, StringComparison.OrdinalIgnoreCase))
            .WithMessage("لا يمكن أن تكون كلمة المرور مطابقة للبريد الإلكتروني");
    }
}

public class ChangePasswordRequestValidator : AbstractValidator<ChangePasswordRequest>
{
    public ChangePasswordRequestValidator()
    {
        RuleFor(x => x.CurrentPassword)
            .NotEmpty().WithMessage("كلمة المرور الحالية مطلوبة");

        RuleFor(x => x.NewPassword)
            .NotEmpty().WithMessage("كلمة المرور الجديدة مطلوبة")
            .MinimumLength(8).WithMessage("يجب أن لا تقل كلمة المرور عن 8 أحرف")
            .Matches(@"[A-Z]").WithMessage("يجب أن تحتوي كلمة المرور على حرف كبير واحد على الأقل")
            .Matches(@"[a-z]").WithMessage("يجب أن تحتوي كلمة المرور على حرف صغير واحد على الأقل")
            .Matches(@"[0-9]").WithMessage("يجب أن تحتوي كلمة المرور على رقم واحد على الأقل")
            .Matches(@"[\W_]").WithMessage("يجب أن تحتوي كلمة المرور على رمز خاص واحد على الأقل")
            .Must((req, pass) => !pass.Equals(req.CurrentPassword, StringComparison.Ordinal))
            .WithMessage("يجب أن تكون كلمة المرور الجديدة مختلفة عن الحالية");
    }
}

public class InviteUserRequestValidator : AbstractValidator<InviteUserRequest>
{
    public InviteUserRequestValidator()
    {
        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("البريد الإلكتروني مطلوب")
            .EmailAddress().WithMessage("صيغة البريد الإلكتروني غير صالحة");

        RuleFor(x => x.FullName)
            .NotEmpty().WithMessage("الاسم الكامل مطلوب")
            .MaximumLength(150).WithMessage("الاسم لا يجب أن يتجاوز 150 حرفاً");

        RuleFor(x => x.Role)
            .NotEmpty().WithMessage("الدور مطلوب")
            .Must(role => AppRoles.AllRoles.Contains(role))
            .WithMessage("الدور المحدد غير صالح");

        When(x => !string.IsNullOrEmpty(x.Password), () =>
        {
            RuleFor(x => x.Password!)
                .MinimumLength(8).WithMessage("يجب أن لا تقل كلمة المرور عن 8 أحرف")
                .Matches(@"[A-Z]").WithMessage("يجب أن تحتوي كلمة المرور على حرف كبير واحد على الأقل")
                .Matches(@"[a-z]").WithMessage("يجب أن تحتوي كلمة المرور على حرف صغير واحد على الأقل")
                .Matches(@"[0-9]").WithMessage("يجب أن تحتوي كلمة المرور على رقم واحد على الأقل")
                .Matches(@"[\W_]").WithMessage("يجب أن تحتوي كلمة المرور على رمز خاص واحد على الأقل")
                .Must((req, pass) => !pass.Equals(req.Email, StringComparison.OrdinalIgnoreCase))
                .WithMessage("لا يمكن أن تكون كلمة المرور مطابقة للبريد الإلكتروني");
        });
    }
}

public class UpdateUserRoleRequestValidator : AbstractValidator<UpdateUserRoleRequest>
{
    public UpdateUserRoleRequestValidator()
    {
        RuleFor(x => x.Role)
            .NotEmpty().WithMessage("الدور مطلوب")
            .Must(role => AppRoles.AllRoles.Contains(role))
            .WithMessage("الدور المحدد غير صالح");
    }
}

public class UpdateMyProfileRequestValidator : AbstractValidator<UpdateMyProfileRequest>
{
    public UpdateMyProfileRequestValidator()
    {
        RuleFor(x => x.FullName)
            .NotEmpty().WithMessage("الاسم الكامل مطلوب")
            .MaximumLength(150).WithMessage("الاسم لا يجب أن يتجاوز 150 حرفاً");

        RuleFor(x => x.PhoneNumber)
            .MaximumLength(30).WithMessage("رقم الهاتف لا يجب أن يتجاوز 30 حرفاً")
            .Matches(@"^[\d\s+\-().]{6,30}$").When(x => !string.IsNullOrWhiteSpace(x.PhoneNumber))
            .WithMessage("صيغة رقم الهاتف غير صالحة");

        RuleFor(x => x.JobTitle)
            .MaximumLength(120).WithMessage("المسمى الوظيفي لا يجب أن يتجاوز 120 حرفاً");
    }
}

public class UpdateMyPreferencesRequestValidator : AbstractValidator<UpdateMyPreferencesRequest>
{
    private static readonly string[] AllowedLocales = ["ar", "en", "tr"];
    private static readonly string[] AllowedThemes = ["light", "dark", "system"];

    public UpdateMyPreferencesRequestValidator()
    {
        RuleFor(x => x.PreferredLocale)
            .NotEmpty().WithMessage("اللغة المفضلة مطلوبة")
            .Must(l => AllowedLocales.Contains(l))
            .WithMessage("اللغة المحددة غير مدعومة (ar, en, tr)");

        RuleFor(x => x.PreferredTheme)
            .NotEmpty().WithMessage("المظهر المفضل مطلوب")
            .Must(t => AllowedThemes.Contains(t))
            .WithMessage("المظهر المحدد غير صالح (light, dark, system)");
    }
}
