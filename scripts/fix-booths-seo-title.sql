-- Idempotent manual cleanup script for production ExhibitionTranslations
-- Replaces the legacy "| Booths" brand suffix in SeoTitle with the localized Hala Group brand.
-- Review and execute manually on production if needed; NOT part of EF Core migrations.

BEGIN TRANSACTION;

UPDATE [ExhibitionTranslations]
SET [SeoTitle] = CASE
    WHEN LOWER([Locale]) = N'ar' THEN REPLACE([SeoTitle], N'| Booths', N'| هلا جروب')
    ELSE REPLACE([SeoTitle], N'| Booths', N'| Hala Group')
END
WHERE [SeoTitle] LIKE N'%| Booths';

COMMIT;
GO
