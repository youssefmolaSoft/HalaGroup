using System.Globalization;
using Booths.Application.Auth.Interfaces;
using Booths.Application.Common.Exceptions;
using Booths.Application.LegalPages;
using Booths.Application.LegalPages.Dtos;
using Booths.Application.LegalPages.Validators;
using Booths.Domain.Entities;
using Booths.Domain.Enums;
using Booths.Infrastructure.Data;
using Booths.Infrastructure.Data.Configurations;
using Booths.Infrastructure.Services;
using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace Booths.IntegrationTests;

public class LegalPagesSqliteTests : IDisposable
{
    private readonly SqliteConnection _connection;
    private readonly BoothsDbContext _context;
    private readonly LegalPageHtmlSanitizer _sanitizer;
    private readonly SaveLegalPageRequestValidator _validator;
    private readonly LegalPagesService _service;

    public LegalPagesSqliteTests()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<BoothsDbContext>()
            .UseSqlite(_connection)
            .Options;

        _context = new BoothsDbContext(options);
        _context.Database.EnsureCreated();

        _sanitizer = new LegalPageHtmlSanitizer();
        _validator = new SaveLegalPageRequestValidator(_sanitizer);
        var audit = new SecurityAuditService(_context, Microsoft.Extensions.Logging.Abstractions.NullLogger<SecurityAuditService>.Instance);
        _service = new LegalPagesService(_context, _sanitizer, audit, TimeProvider.System);
    }

    private static string LongBody(string prefix = "هذا نص قانوني صالح ومفصل يوضح سياسات المنصة وحقوق المستخدمين والزوار بالتفصيل الكامل.")
        => $"<h2>المقدمة</h2><p>{string.Join(" ", Enumerable.Repeat(prefix, 4))}</p>";

    [Fact]
    public async Task Seeder_CreatesFourUnpublishedSystemPages_WithExpectedArabicTitlesAndTodoPlaceholders()
    {
        var list = await _service.GetAdminListAsync();

        list.Items.Should().HaveCount(4);
        list.Items.Should().OnlyContain(p => !p.IsPublished && !p.HasBeenPublished);

        list.Items.Select(p => (p.Kind, p.Title)).Should().BeEquivalentTo(new[]
        {
            (LegalPageKind.PrivacyPolicy, "سياسة الخصوصية"),
            (LegalPageKind.Kvkk, "إشعار KVKK"),
            (LegalPageKind.Terms, "الشروط والأحكام"),
            (LegalPageKind.Cookies, "سياسة ملفات تعريف الارتباط"),
        });

        var privacyDetail = await _service.GetAdminByIdAsync(LegalPageSeedIds.PrivacyId);
        privacyDetail.Should().NotBeNull();
        privacyDetail!.Translations.First(t => t.Locale == "en").Title.Should().Be("[TODO]");
        privacyDetail.Translations.First(t => t.Locale == "tr").Title.Should().Be("[TODO]");
        privacyDetail.Translations.Should().OnlyContain(t => t.ContentHtml != null && t.ContentHtml.Contains("[TODO"));
        privacyDetail.PublishBlockingReasons.Should().NotBeEmpty();
    }

    [Fact]
    public async Task Sanitizer_EnforcesStrictAllowList_LinkAttributes_AndRejectsEmptyAfterSanitization()
    {
        var dirtyHtml = """
            <h1>Disallowed H1</h1>
            <h2>Allowed Heading 2</h2>
            <h3>Heading 3</h3>
            <h4>Heading 4</h4>
            <p style="color:red" class="evil" onclick="alert(1)">Hello <strong>Bold</strong> <em>Em</em> <u>Underline</u><br><hr></p>
            <script>alert('xss')</script>
            <iframe src="https://evil.com"></iframe>
            <form action="/steal"><input type="text" /></form>
            <img src="https://evil.com/x.png" onerror="alert(1)" />
            <blockquote><p>Quote text</p></blockquote>
            <ul><li>Bullet</li></ul>
            <ol><li>Numbered</li></ol>
            <table><thead><tr><th>Col</th></tr></thead><tbody><tr><td>Val</td></tr></tbody></table>
            <p>
              <a href="https://example.com" style="font-size:20px" onclick="steal()">External</a>
              <a href="http://insecure.com">Insecure</a>
              <a href="javascript:alert(1)">JS</a>
              <a href="mailto:info@halagroup.com">Mail</a>
              <a href="tel:+905551234567">Tel</a>
              <a href="/exhibitions">Relative</a>
              <a href="//evil.com/proto">ProtoRel</a>
            </p>
            """;

        var result = _sanitizer.SanitizeAndInspect(dirtyHtml);
        result.BecameEmptyAfterSanitization.Should().BeFalse();
        var html = result.SanitizedHtml!;

        html.Should().Contain("<h2>Allowed Heading 2</h2>");
        html.Should().Contain("<h3>Heading 3</h3>");
        html.Should().Contain("<h4>Heading 4</h4>");
        html.Should().Contain("<strong>Bold</strong>");
        html.Should().Contain("<em>Em</em>");
        html.Should().Contain("<u>Underline</u>");
        html.Should().Contain("<blockquote>");
        html.Should().Contain("<table>").And.Contain("<thead>").And.Contain("<tbody>").And.Contain("<th>Col</th>").And.Contain("<td>Val</td>");

        html.Should().NotContain("<h1");
        html.Should().NotContain("<script");
        html.Should().NotContain("<iframe");
        html.Should().NotContain("<form");
        html.Should().NotContain("<img");
        html.Should().NotContain("style=");
        html.Should().NotContain("class=");
        html.Should().NotContain("onclick=");
        html.Should().NotContain("onerror=");
        html.Should().NotContain("http://insecure.com");
        html.Should().NotContain("javascript:");
        html.Should().NotContain("//evil.com/proto");

        html.Should().Contain("href=\"https://example.com\"").And.Contain("target=\"_blank\"").And.Contain("rel=\"noopener noreferrer\"");
        html.Should().Contain("href=\"mailto:info@halagroup.com\"");
        html.Should().Contain("href=\"tel:+905551234567\"");
        html.Should().Contain("href=\"/exhibitions\"");

        // Disallowed-only content must NOT silently sanitize to null — validator must reject it
        var maliciousOnly = new SaveLegalPageRequest
        {
            Kind = LegalPageKind.Custom,
            Slug = "bad-content-page",
            IsPublished = false,
            Translations =
            [
                new AdminLegalPageTranslationDto
                {
                    Locale = "ar",
                    Title = "عنوان سليم",
                    ContentHtml = "<script>alert(1)</script><iframe src=\"https://evil.com\"></iframe>"
                }
            ]
        };

        var val = await _validator.ValidateAsync(maliciousOnly);
        val.IsValid.Should().BeFalse();
        val.Errors.Should().Contain(e => e.PropertyName == "translations[ar].contentHtml");
    }

    [Fact]
    public async Task SlugRules_ReservedWords_CaseInsensitiveUniqueness_AndImmutableAfterFirstPublish()
    {
        foreach (var reserved in new[] { "admin", "api", "exhibitions", "conferences", "about", "services", "legal", "sitemap", "robots", "signin", "login", "contact" })
        {
            var req = new SaveLegalPageRequest
            {
                Kind = LegalPageKind.Custom,
                Slug = reserved.ToUpperInvariant(),
                Translations = [new AdminLegalPageTranslationDto { Locale = "ar", Title = "صفحة تجريبية", ContentHtml = LongBody() }]
            };
            var res = await _validator.ValidateAsync(req);
            res.IsValid.Should().BeFalse($"reserved slug '{reserved}' must be rejected");
        }

        // Invalid chars & length
        var badSlug = await _validator.ValidateAsync(new SaveLegalPageRequest
        {
            Kind = LegalPageKind.Custom,
            Slug = "ab",
            Translations = [new AdminLegalPageTranslationDto { Locale = "ar", Title = "صفحة", ContentHtml = LongBody() }]
        });
        badSlug.IsValid.Should().BeFalse();

        var created = await _service.CreateAsync(new SaveLegalPageRequest
        {
            Kind = LegalPageKind.Custom,
            Slug = "Partner-Terms-2026",
            IsPublished = false,
            Translations = [new AdminLegalPageTranslationDto { Locale = "ar", Title = "شروط الشركاء", ContentHtml = LongBody() }]
        }, canPublish: true, Guid.NewGuid(), "admin@test.com", "127.0.0.1", "xUnit");

        created.Slug.Should().Be("partner-terms-2026");

        // Duplicate slug case-insensitive rejected
        var actDup = async () => await _service.CreateAsync(new SaveLegalPageRequest
        {
            Kind = LegalPageKind.Custom,
            Slug = "PARTNER-TERMS-2026",
            IsPublished = false,
            Translations = [new AdminLegalPageTranslationDto { Locale = "ar", Title = "مكرر", ContentHtml = LongBody() }]
        }, canPublish: true, Guid.NewGuid(), "admin@test.com", "127.0.0.1", "xUnit");
        await actDup.Should().ThrowAsync<BusinessRuleException>();

        // Publish then unpublish -> slug must stay locked!
        var published = await _service.PublishAsync(created.Id, null, created.RowVersion, Guid.NewGuid(), "admin@test.com", "127.0.0.1", "xUnit");
        published.IsSlugLocked.Should().BeTrue();

        var unpublished = await _service.UnpublishAsync(created.Id, new UnpublishLegalPageRequest { Confirm = true, RowVersion = published.RowVersion }, null, Guid.NewGuid(), "admin@test.com", "127.0.0.1", "xUnit");
        unpublished.IsSlugLocked.Should().BeTrue();

        var actRenameSlug = async () => await _service.UpdateAsync(created.Id, new SaveLegalPageRequest
        {
            Kind = LegalPageKind.Custom,
            Slug = "renamed-after-publish",
            IsPublished = false,
            RowVersion = unpublished.RowVersion,
            Translations = [new AdminLegalPageTranslationDto { Locale = "ar", Title = "شروط الشركاء", ContentHtml = LongBody() }]
        }, null, canPublish: true, Guid.NewGuid(), "admin@test.com", "127.0.0.1", "xUnit");

        await actRenameSlug.Should().ThrowAsync<BusinessRuleException>();
    }

    [Fact]
    public async Task SystemKinds_OnePerKindConstraint_AndDeleteRules()
    {
        var actDuplicateKind = async () => await _service.CreateAsync(new SaveLegalPageRequest
        {
            Kind = LegalPageKind.PrivacyPolicy,
            Slug = "second-privacy",
            Translations = [new AdminLegalPageTranslationDto { Locale = "ar", Title = "خصوصية ثانية", ContentHtml = LongBody() }]
        }, canPublish: true, Guid.NewGuid(), "admin@test.com", "127.0.0.1", "xUnit");

        await actDuplicateKind.Should().ThrowAsync<BusinessRuleException>();

        // Cannot delete system page
        var actDeleteSystem = async () => await _service.DeleteAsync(LegalPageSeedIds.PrivacyId, canPublish: true, Guid.NewGuid(), "admin@test.com", "127.0.0.1", "xUnit");
        await actDeleteSystem.Should().ThrowAsync<BusinessRuleException>();

        // Can delete Custom page
        var custom = await _service.CreateAsync(new SaveLegalPageRequest
        {
            Kind = LegalPageKind.Custom,
            Slug = "deletable-custom",
            Translations = [new AdminLegalPageTranslationDto { Locale = "ar", Title = "صفحة للحذف", ContentHtml = LongBody() }]
        }, canPublish: true, Guid.NewGuid(), "admin@test.com", "127.0.0.1", "xUnit");

        await _service.DeleteAsync(custom.Id, canPublish: true, Guid.NewGuid(), "admin@test.com", "127.0.0.1", "xUnit");
        (await _service.GetAdminByIdAsync(custom.Id)).Should().BeNull();
    }

    [Fact]
    public async Task PublishGuard_AndLocalizedValidation_EnforcesTodoMinLengthAndEffectiveDate()
    {
        // Reject TODO placeholder, short content, far future EffectiveDate, oversized SEO across locales
        var prevCulture = CultureInfo.CurrentUICulture;
        try
        {
            CultureInfo.CurrentUICulture = new CultureInfo("en");
            var req = new SaveLegalPageRequest
            {
                Kind = LegalPageKind.Custom,
                Slug = "publish-guard-test",
                IsPublished = true,
                EffectiveDate = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(45),
                Translations =
                [
                    new AdminLegalPageTranslationDto
                    {
                        Locale = "ar",
                        Title = "[TODO] السياسة",
                        ContentHtml = "<p>قصير</p>",
                        SeoTitle = new string('A', 75),
                        SeoDescription = new string('B', 175)
                    },
                    new AdminLegalPageTranslationDto
                    {
                        Locale = "en",
                        Title = "Valid English Title",
                        ContentHtml = "<p>Too short English text</p>"
                    }
                ]
            };

            var val = await _validator.ValidateAsync(req);
            val.IsValid.Should().BeFalse();
            val.Errors.Select(e => e.PropertyName).Should().Contain(
                ["EffectiveDate", "translations[ar].title", "translations[ar].contentHtml", "translations[ar].seoTitle", "translations[ar].seoDescription", "translations[en].contentHtml"]);
            val.Errors.Should().Contain(e => e.ErrorMessage.Contains("cannot be more than 30 days"));
        }
        finally
        {
            CultureInfo.CurrentUICulture = prevCulture;
        }

        // Valid Arabic only (optional EN & TR empty) should succeed and default EffectiveDate to today
        var validCustom = await _service.CreateAsync(new SaveLegalPageRequest
        {
            Kind = LegalPageKind.Custom,
            Slug = "arabic-only-published",
            IsPublished = true,
            Translations =
            [
                new AdminLegalPageTranslationDto
                {
                    Locale = "ar",
                    Title = "سياسة الاسترداد",
                    ContentHtml = LongBody()
                }
            ]
        }, canPublish: true, Guid.NewGuid(), "admin@test.com", "127.0.0.1", "xUnit");

        validCustom.IsPublished.Should().BeTrue();
        validCustom.EffectiveDate.Should().Be(DateOnly.FromDateTime(DateTime.UtcNow));

        // Public projection: ar -> exact (isFallback = false), en -> fallback to ar (isFallback = true, contentLocale = "ar")
        var pubAr = await _service.GetPublicBySlugAsync("arabic-only-published", "ar");
        pubAr!.IsFallback.Should().BeFalse();
        pubAr.ContentLocale.Should().Be("ar");
        pubAr.AvailableLocales.Should().Equal("ar");

        var pubEn = await _service.GetPublicBySlugAsync("arabic-only-published", "en");
        pubEn!.IsFallback.Should().BeTrue();
        pubEn.ContentLocale.Should().Be("ar");
        pubEn.ResolvedLocale.Should().Be("en");
    }

    [Fact]
    public async Task Revisions_Enforces50CapPerLocale_AndConcurrencyConflict()
    {
        var page = await _service.CreateAsync(new SaveLegalPageRequest
        {
            Kind = LegalPageKind.Custom,
            Slug = "revisions-cap-page",
            IsPublished = true,
            Translations =
            [
                new AdminLegalPageTranslationDto { Locale = "ar", Title = "نسخة 0", ContentHtml = LongBody() }
            ]
        }, canPublish: true, Guid.NewGuid(), "editor1@test.com", "127.0.0.1", "xUnit");

        var currentRv = page.RowVersion;
        for (var i = 1; i <= 54; i++)
        {
            var updated = await _service.UpdateAsync(page.Id, new SaveLegalPageRequest
            {
                Kind = LegalPageKind.Custom,
                Slug = "revisions-cap-page",
                IsPublished = true,
                RowVersion = currentRv,
                Translations =
                [
                    new AdminLegalPageTranslationDto { Locale = "ar", Title = $"نسخة {i}", ContentHtml = LongBody($"تعديل رقم {i} - هذا نص قانوني مفصل وصالح بالكامل يوضح سياسات المنصة وحقوق المستخدمين") }
                ]
            }, null, canPublish: true, Guid.NewGuid(), "admin@test.com", "127.0.0.1", "xUnit");
            currentRv = updated.RowVersion;
        }

        var revisions = await _service.GetRevisionsAsync(page.Id, "ar");
        revisions.Should().HaveCount(50);
        revisions.First().TitleSnapshot.Should().Be("نسخة 54");
        revisions.Last().TitleSnapshot.Should().Be("نسخة 5");

        // Stale RowVersion throws ConcurrencyConflictException
        var actStale = async () => await _service.UpdateAsync(page.Id, new SaveLegalPageRequest
        {
            Kind = LegalPageKind.Custom,
            Slug = "revisions-cap-page",
            IsPublished = true,
            RowVersion = "stale-version",
            Translations = [new AdminLegalPageTranslationDto { Locale = "ar", Title = "نسخة مرفوضة", ContentHtml = LongBody() }]
        }, null, canPublish: true, Guid.NewGuid(), "admin@test.com", "127.0.0.1", "xUnit");

        await actStale.Should().ThrowAsync<ConcurrencyConflictException>();
    }

    public void Dispose()
    {
        _context.Dispose();
        _connection.Dispose();
    }
}
