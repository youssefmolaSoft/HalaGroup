using System.Security.Claims;
using Booths.Application.Auth.Constants;
using Booths.Domain.Entities;
using Booths.Domain.Entities.Identity;
using Booths.Domain.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Booths.Infrastructure.Data.Seed;

public static class DbInitializer
{
    public static async Task SeedAsync(BoothsDbContext context)
    {
        // 1. Seed Venues
        var istanbulVenueId = Guid.Parse("11111111-1111-1111-1111-111111111111");
        var riyadhVenueId = Guid.Parse("11111111-1111-1111-1111-222222222222");
        var dubaiVenueId = Guid.Parse("11111111-1111-1111-1111-333333333333");

        if (!await context.Venues.AnyAsync(v => v.Id == istanbulVenueId))
        {
            var istanbulVenue = new Venue
            {
                Id = istanbulVenueId,
                WebsiteUrl = "https://ifm.com.tr",
                Latitude = "40.9882",
                Longitude = "28.8211",
                Translations = new List<VenueTranslation>
                {
                    new() { VenueId = istanbulVenueId, Locale = "ar", Name = "مركز إسطنبول للمعارض", Address = "بكركوي، إسطنبول", City = "إسطنبول", Country = "تركيا" },
                    new() { VenueId = istanbulVenueId, Locale = "en", Name = "Istanbul Expo Center", Address = "Bakirkoy, Istanbul", City = "Istanbul", Country = "Turkey" },
                    new() { VenueId = istanbulVenueId, Locale = "tr", Name = "İstanbul Fuar Merkezi", Address = "Bakırköy, İstanbul", City = "İstanbul", Country = "Türkiye" }
                }
            };
            await context.Venues.AddAsync(istanbulVenue);
        }

        if (!await context.Venues.AnyAsync(v => v.Id == riyadhVenueId))
        {
            var riyadhVenue = new Venue
            {
                Id = riyadhVenueId,
                WebsiteUrl = "https://ricec.com.sa",
                Latitude = "24.7578",
                Longitude = "46.7364",
                Translations = new List<VenueTranslation>
                {
                    new() { VenueId = riyadhVenueId, Locale = "ar", Name = "مركز الرياض الدولي للمؤتمرات والمعارض", Address = "طريق الملك عبدالله، حي الواحة، الرياض", City = "الرياض", Country = "المملكة العربية السعودية" },
                    new() { VenueId = riyadhVenueId, Locale = "en", Name = "Riyadh International Convention & Exhibition Center", Address = "King Abdullah Rd, Al Waha, Riyadh", City = "Riyadh", Country = "Saudi Arabia" },
                    new() { VenueId = riyadhVenueId, Locale = "tr", Name = "Riyad Uluslararası Kongre ve Fuar Merkezi", Address = "King Abdullah Cd, Al Waha, Riyad", City = "Riyad", Country = "Suudi Arabistan" }
                }
            };
            await context.Venues.AddAsync(riyadhVenue);
        }

        if (!await context.Venues.AnyAsync(v => v.Id == dubaiVenueId))
        {
            var dubaiVenue = new Venue
            {
                Id = dubaiVenueId,
                WebsiteUrl = "https://dwtc.com",
                Latitude = "25.2263",
                Longitude = "55.2863",
                Translations = new List<VenueTranslation>
                {
                    new() { VenueId = dubaiVenueId, Locale = "ar", Name = "مركز دبي التجاري العالمي", Address = "شارع الشيخ زايد، دبي", City = "دبي", Country = "الإمارات العربية المتحدة" },
                    new() { VenueId = dubaiVenueId, Locale = "en", Name = "Dubai World Trade Centre", Address = "Sheikh Zayed Rd, Trade Centre, Dubai", City = "Dubai", Country = "United Arab Emirates" },
                    new() { VenueId = dubaiVenueId, Locale = "tr", Name = "Dubai Dünya Ticaret Merkezi", Address = "Şeyh Zayed Cd, Dubai", City = "Dubai", Country = "Birleşik Arap Emirlikleri" }
                }
            };
            await context.Venues.AddAsync(dubaiVenue);
        }

        await context.SaveChangesAsync();

        // 2. Seed Sectors
        var techSectorId = Guid.Parse("22222222-2222-2222-2222-111111111111");
        var buildSectorId = Guid.Parse("22222222-2222-2222-2222-222222222222");
        var healthSectorId = Guid.Parse("22222222-2222-2222-2222-333333333333");
        var foodSectorId = Guid.Parse("22222222-2222-2222-2222-444444444444");
        var energySectorId = Guid.Parse("22222222-2222-2222-2222-555555555555");

        if (!await context.Sectors.AnyAsync(s => s.Id == techSectorId))
        {
            await context.Sectors.AddRangeAsync(
                new Sector
                {
                    Id = techSectorId,
                    IconUrl = "https://cdn-icons-png.flaticon.com/512/2092/2092663.png",
                    Translations = new List<SectorTranslation>
                    {
                        new() { SectorId = techSectorId, Locale = "ar", Name = "التكنولوجيا والذكاء الاصطناعي", Slug = "technology-ai-ar" },
                        new() { SectorId = techSectorId, Locale = "en", Name = "Technology & AI", Slug = "technology-ai" },
                        new() { SectorId = techSectorId, Locale = "tr", Name = "Teknoloji ve Yapay Zeka", Slug = "teknoloji-yapay-zeka" }
                    }
                },
                new Sector
                {
                    Id = buildSectorId,
                    IconUrl = "https://cdn-icons-png.flaticon.com/512/1039/1039328.png",
                    Translations = new List<SectorTranslation>
                    {
                        new() { SectorId = buildSectorId, Locale = "ar", Name = "البناء والتشييد والبنية التحتية", Slug = "construction-infrastructure-ar" },
                        new() { SectorId = buildSectorId, Locale = "en", Name = "Building & Construction", Slug = "building-construction" },
                        new() { SectorId = buildSectorId, Locale = "tr", Name = "Yapı ve İnşaat", Slug = "yapi-insaat" }
                    }
                },
                new Sector
                {
                    Id = healthSectorId,
                    IconUrl = "https://cdn-icons-png.flaticon.com/512/2966/2966327.png",
                    Translations = new List<SectorTranslation>
                    {
                        new() { SectorId = healthSectorId, Locale = "ar", Name = "الرعاية الصحية والأجهزة الطبية", Slug = "healthcare-medical-ar" },
                        new() { SectorId = healthSectorId, Locale = "en", Name = "Healthcare & Medical", Slug = "healthcare-medical" },
                        new() { SectorId = healthSectorId, Locale = "tr", Name = "Sağlık ve Medikal", Slug = "saglik-medikal" }
                    }
                },
                new Sector
                {
                    Id = foodSectorId,
                    IconUrl = "https://cdn-icons-png.flaticon.com/512/3082/3082031.png",
                    Translations = new List<SectorTranslation>
                    {
                        new() { SectorId = foodSectorId, Locale = "ar", Name = "الأغذية والمشروبات والضيافة", Slug = "food-beverage-ar" },
                        new() { SectorId = foodSectorId, Locale = "en", Name = "Food & Hospitality", Slug = "food-hospitality" },
                        new() { SectorId = foodSectorId, Locale = "tr", Name = "Gıda ve Ağırlama", Slug = "gida-ve-agirlama" }
                    }
                },
                new Sector
                {
                    Id = energySectorId,
                    IconUrl = "https://cdn-icons-png.flaticon.com/512/3103/3103446.png",
                    Translations = new List<SectorTranslation>
                    {
                        new() { SectorId = energySectorId, Locale = "ar", Name = "الطاقة المتجددة والاستدامة", Slug = "renewable-energy-ar" },
                        new() { SectorId = energySectorId, Locale = "en", Name = "Renewable Energy & Clean Tech", Slug = "renewable-energy" },
                        new() { SectorId = energySectorId, Locale = "tr", Name = "Yenilenebilir Enerji", Slug = "yenilenebilir-enerji" }
                    }
                }
            );
            await context.SaveChangesAsync();
        }

        // 3. Seed Exhibitions with diverse statuses and temporal states
        var expo1Id = Guid.Parse("44444444-1111-1111-1111-111111111111");
        var expo2Id = Guid.Parse("44444444-2222-2222-2222-222222222222");
        var expo3Id = Guid.Parse("44444444-3333-3333-3333-333333333333");
        var expo4Id = Guid.Parse("44444444-4444-4444-4444-444444444444");
        var expo5Id = Guid.Parse("44444444-5555-5555-5555-555555555555");

        // Exhibition 1: Published, Featured, Upcoming (May 2027, Istanbul)
        if (!await context.Exhibitions.AnyAsync(e => e.Id == expo1Id))
        {
            var expo1 = new Exhibition
            {
                Id = expo1Id,
                StartDate = new DateOnly(2027, 5, 10),
                EndDate = new DateOnly(2027, 5, 14),
                TimeZoneId = "Europe/Istanbul",
                OpeningHours = "09:00 - 18:00",
                EditionNumber = 12,
                Status = ExhibitionStatus.Published,
                IsFeatured = true,
                VenueId = istanbulVenueId,
                CoverImageUrl = "https://images.unsplash.com/photo-1511578314322-379afb476865?w=1200",
                OfficialWebsiteUrl = "https://example.com/expo-istanbul-2027",
                OrganizerName = "Booths Global Events [TODO: Organizer]",
                Gallery = new List<string>
                {
                    "https://images.unsplash.com/photo-1540575467063-178a50c2df87",
                    "https://images.unsplash.com/photo-1511578314322-379afb476865"
                },
                Translations = new List<ExhibitionTranslation>
                {
                    new()
                    {
                        ExhibitionId = expo1Id,
                        Locale = "ar",
                        Name = "معرض إسطنبول الدولي للتكنولوجيا 2027",
                        Slug = "istanbul-tech-expo-2027-ar",
                        ShortDescription = "أكبر ملتقى سنوي للحلول الرقمية والتقنيات الصناعية المتقدمة في المنطقة [TODO: وصف مختصر].",
                        Description = "<p>يجمع المعرض نخبة الشركات الرائدة في مجالات الذكاء الاصطناعي والحوسبة السحابية وحلول الأتمتة [TODO: تفاصيل كاملة].</p><ul><li>منطقة متخصصة للشركات الناشئة</li><li>فرص تشبيك B2B</li></ul>",
                        SeoTitle = "معرض إسطنبول للتقنية 2027 | هلا جروب",
                        SeoDescription = "ملتقى تقني دولي في إسطنبول لعام 2027."
                    },
                    new()
                    {
                        ExhibitionId = expo1Id,
                        Locale = "en",
                        Name = "Istanbul International Tech Expo 2027",
                        Slug = "istanbul-tech-expo-2027",
                        ShortDescription = "The premier regional technology and industrial innovation exhibition [TODO: short description].",
                        Description = "<p>Connecting global tech innovators, cloud leaders, and enterprise solutions under one roof [TODO: full description].</p><ul><li>Startup innovation arena</li><li>B2B matchmaking</li></ul>",
                        SeoTitle = "Istanbul Tech Expo 2027 | Hala Group",
                        SeoDescription = "Industry showcase at Istanbul International Tech Expo 2027."
                    },
                    new()
                    {
                        ExhibitionId = expo1Id,
                        Locale = "tr",
                        Name = "İstanbul Uluslararası Teknoloji Fuarı 2027",
                        Slug = "istanbul-tech-expo-2027-tr",
                        ShortDescription = "Bölgenin en büyük dijital çözümler ve ileri teknoloji fuarı [TODO: kısa açıklama].",
                        Description = "<p>Yapay zeka, bulut teknolojileri ve otomasyon liderlerini tek çatı altında buluşturan prestijli etkinlik [TODO: tam açıklama].</p><ul><li>Girişimcilik inovasyon alanı</li><li>B2B iş görüşmeleri</li></ul>",
                        SeoTitle = "İstanbul Teknoloji Fuarı 2027 | Hala Group",
                        SeoDescription = "İstanbul Uluslararası Teknoloji Fuarı 2027."
                    }
                },
                ExhibitionSectors = new List<ExhibitionSector>
                {
                    new() { ExhibitionId = expo1Id, SectorId = techSectorId }
                }
            };
            await context.Exhibitions.AddAsync(expo1);
        }

        // Exhibition 2: Published, Upcoming (Riyadh Build Summit 2027, Saudi Arabia)
        if (!await context.Exhibitions.AnyAsync(e => e.Id == expo2Id))
        {
            var expo2 = new Exhibition
            {
                Id = expo2Id,
                StartDate = new DateOnly(2027, 2, 18),
                EndDate = new DateOnly(2027, 2, 22),
                TimeZoneId = "Asia/Riyadh",
                OpeningHours = "10:00 - 19:00",
                EditionNumber = 8,
                Status = ExhibitionStatus.Published,
                IsFeatured = false,
                VenueId = riyadhVenueId,
                CoverImageUrl = "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1200",
                OfficialWebsiteUrl = "https://example.com/riyadh-build-2027",
                OrganizerName = "Riyadh Exhibitions Co. [TODO: Organizer]",
                Translations = new List<ExhibitionTranslation>
                {
                    new()
                    {
                        ExhibitionId = expo2Id,
                        Locale = "ar",
                        Name = "قمة الرياض للبناء والبنية التحتية 2027",
                        Slug = "riyadh-build-summit-2027-ar",
                        ShortDescription = "الحدث الأضخم لاستعراض أحدث تقنيات الإنشاءات والمشاريع العملاقة في المملكة.",
                        Description = "<p>منصة تجمع كبرى شركات المقاولات والهندسة المعمارية واستشارات البنية التحتية.</p><ul><li>جناح مشاريع رؤية 2030</li><li>عروض حية لمعدات البناء الذكية</li></ul>"
                    },
                    new()
                    {
                        ExhibitionId = expo2Id,
                        Locale = "en",
                        Name = "Riyadh Build & Infrastructure Summit 2027",
                        Slug = "riyadh-build-summit-2027",
                        ShortDescription = "The leading exhibition for modern construction tech and giga-project developments in KSA.",
                        Description = "<p>Connecting global contractors, architects, and engineering consultancies.</p><ul><li>Vision 2030 Pavilion</li><li>Live smart equipment demos</li></ul>"
                    },
                    new()
                    {
                        ExhibitionId = expo2Id,
                        Locale = "tr",
                        Name = "Riyad İnşaat ve Altyapı Zirvesi 2027",
                        Slug = "riyadh-build-summit-2027-tr",
                        ShortDescription = "Suudi Arabistan'daki modern inşaat teknolojileri ve dev projeler için lider fuar.",
                        Description = "<p>Uluslararası müteahhitler, mimarlar ve mühendislik firmalarını buluşturan prestijli etkinlik.</p><ul><li>Vizyon 2030 Pavilyonu</li><li>Akıllı inşaat demoları</li></ul>"
                    }
                },
                ExhibitionSectors = new List<ExhibitionSector>
                {
                    new() { ExhibitionId = expo2Id, SectorId = buildSectorId }
                }
            };
            await context.Exhibitions.AddAsync(expo2);
        }

        // Exhibition 3: Published, Ongoing (Started yesterday, ends in 3 days - covers TODAY!)
        if (!await context.Exhibitions.AnyAsync(e => e.Id == expo3Id))
        {
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var expo3 = new Exhibition
            {
                Id = expo3Id,
                StartDate = today.AddDays(-1), // Started yesterday
                EndDate = today.AddDays(3),    // Ends in 3 days -> Ongoing!
                TimeZoneId = "Asia/Dubai",
                OpeningHours = "10:00 - 20:00",
                EditionNumber = 15,
                Status = ExhibitionStatus.Published,
                IsFeatured = true,
                VenueId = dubaiVenueId,
                CoverImageUrl = "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=1200",
                OfficialWebsiteUrl = "https://example.com/dubai-health-expo",
                OrganizerName = "Dubai Health Authority Events",
                Translations = new List<ExhibitionTranslation>
                {
                    new()
                    {
                        ExhibitionId = expo3Id,
                        Locale = "ar",
                        Name = "معرض دبي الدولي للرعاية الصحية والابتكار الطبي",
                        Slug = "dubai-health-expo-ar",
                        ShortDescription = "ملتقى الشرق الأوسط الرائد للأجهزة الطبية وحلول الرعاية الصحية الرقمية.",
                        Description = "<p>فعالية طبية دولية تستعرض أحدث الابتكارات في التشخيص الذكي والجراحة الروبوتية.</p><ul><li>مؤتمرات طبية معتمدة CME</li><li>جناح الذكاء الاصطناعي الطبي</li></ul>"
                    },
                    new()
                    {
                        ExhibitionId = expo3Id,
                        Locale = "en",
                        Name = "Dubai International Health & Medical Innovation Expo",
                        Slug = "dubai-health-expo",
                        ShortDescription = "The Middle East's premier gathering for digital healthcare and medical equipment.",
                        Description = "<p>Global healthcare showcase featuring groundbreaking diagnostics and surgical robotics.</p><ul><li>CME-accredited medical conferences</li><li>AI in Healthcare Arena</li></ul>"
                    },
                    new()
                    {
                        ExhibitionId = expo3Id,
                        Locale = "tr",
                        Name = "Dubai Uluslararası Sağlık ve Tıbbi İnovasyon Fuarı",
                        Slug = "dubai-health-expo-tr",
                        ShortDescription = "Orta Doğu'nun dijital sağlık ve tıbbi cihazlar alanındaki en büyük buluşması.",
                        Description = "<p>Akıllı teşhis ve robotik cerrahide çığır açan yeniliklerin sergilendiği uluslararası platform.</p><ul><li>CME akrediteli konferanslar</li><li>Medikal Yapay Zeka alanı</li></ul>"
                    }
                },
                ExhibitionSectors = new List<ExhibitionSector>
                {
                    new() { ExhibitionId = expo3Id, SectorId = healthSectorId }
                }
            };
            await context.Exhibitions.AddAsync(expo3);
        }

        // Exhibition 4: Draft (To test Admin Publish and Draft workflows)
        if (!await context.Exhibitions.AnyAsync(e => e.Id == expo4Id))
        {
            var expo4 = new Exhibition
            {
                Id = expo4Id,
                StartDate = new DateOnly(2027, 9, 15),
                EndDate = new DateOnly(2027, 9, 18),
                TimeZoneId = "Europe/Istanbul",
                OpeningHours = "09:30 - 17:30",
                EditionNumber = 5,
                Status = ExhibitionStatus.Draft, // DRAFT status for admin testing!
                IsFeatured = false,
                VenueId = istanbulVenueId,
                OrganizerName = "EuroAsia Food Federation [TODO: Organizer]",
                Translations = new List<ExhibitionTranslation>
                {
                    new()
                    {
                        ExhibitionId = expo4Id,
                        Locale = "ar",
                        Name = "معرض أوراسيا للأغذية والمشروبات 2027 (مسودة)",
                        Slug = "eurasia-food-expo-2027-ar",
                        ShortDescription = "معرض تجاري رائد يربط منتجي الأغذية وسلاسل التوريد في أوروبا وآسيا."
                    },
                    new()
                    {
                        ExhibitionId = expo4Id,
                        Locale = "en",
                        Name = "Eurasia Food & Beverage Expo 2027 (Draft)",
                        Slug = "eurasia-food-expo-2027",
                        ShortDescription = "Trade fair connecting food producers, packaging, and supply chains across Europe and Asia."
                    }
                    // Notice: Turkish translation intentionally left empty to test partial translations!
                },
                ExhibitionSectors = new List<ExhibitionSector>
                {
                    new() { ExhibitionId = expo4Id, SectorId = foodSectorId }
                }
            };
            await context.Exhibitions.AddAsync(expo4);
        }

        // Exhibition 5: Archived & Past (Energy Expo 2025)
        if (!await context.Exhibitions.AnyAsync(e => e.Id == expo5Id))
        {
            var expo5 = new Exhibition
            {
                Id = expo5Id,
                StartDate = new DateOnly(2025, 4, 10),
                EndDate = new DateOnly(2025, 4, 13),
                TimeZoneId = "Asia/Dubai",
                OpeningHours = "10:00 - 18:00",
                EditionNumber = 4,
                Status = ExhibitionStatus.Archived, // ARCHIVED status!
                IsFeatured = false,
                VenueId = dubaiVenueId,
                OrganizerName = "Clean Energy Middle East",
                Translations = new List<ExhibitionTranslation>
                {
                    new()
                    {
                        ExhibitionId = expo5Id,
                        Locale = "ar",
                        Name = "معرض الشرق الأوسط للطاقة النظيفة 2025 (مؤرشف)",
                        Slug = "middle-east-clean-energy-2025-ar",
                        ShortDescription = "ملتقى تقنيات الطاقة الشمسية وتخزين الطاقة والحلول الهيدروجينية لعام 2025."
                    },
                    new()
                    {
                        ExhibitionId = expo5Id,
                        Locale = "en",
                        Name = "Middle East Clean Energy Expo 2025 (Archived)",
                        Slug = "middle-east-clean-energy-2025",
                        ShortDescription = "Exhibition highlighting solar innovation, energy storage, and green hydrogen for 2025."
                    },
                    new()
                    {
                        ExhibitionId = expo5Id,
                        Locale = "tr",
                        Name = "Orta Doğu Temiz Enerji Fuarı 2025 (Arşiv)",
                        Slug = "middle-east-clean-energy-2025-tr",
                        ShortDescription = "2025 yılı güneş enerjisi, batarya depolama ve yeşil hidrojen teknolojileri fuarı."
                    }
                },
                ExhibitionSectors = new List<ExhibitionSector>
                {
                    new() { ExhibitionId = expo5Id, SectorId = energySectorId }
                }
            };
            await context.Exhibitions.AddAsync(expo5);
        }

        // 4. Seed Default Site Hero Content (if not already present)
        if (!await context.SiteHeroSettings.AnyAsync())
        {
            var heroId = Guid.Parse("55555555-5555-5555-5555-111111111111");
            var heroSetting = new SiteHeroSetting
            {
                Id = heroId,
                CreatedBy = "SystemSeed",
                CreatedAtUtc = DateTime.UtcNow,
                Translations = new List<SiteHeroTranslation>
                {
                    new()
                    {
                        Id = Guid.NewGuid(),
                        SiteHeroSettingId = heroId,
                        Locale = "ar",
                        Badge = "تنظيم المعارض والوفود التجارية • تركيا والمنطقة العربية",
                        TitlePart1 = "بوابتك إلى أهم",
                        TitleHighlight = "المعارض الدولية",
                        TitlePart2 = "في تركيا",
                        Description = "ننظّم مشاركتك من الفكرة حتى التنفيذ: حجز الجناح وتصميمه، دعوات الزوار، الوفود التجارية ولقاءات B2B مع المصنّعين والمورّدين الأتراك."
                    },
                    new()
                    {
                        Id = Guid.NewGuid(),
                        SiteHeroSettingId = heroId,
                        Locale = "en",
                        Badge = "Trade Exhibitions & Delegations • Turkey & Arab Region",
                        TitlePart1 = "Your Gateway to Premier",
                        TitleHighlight = "International Exhibitions",
                        TitlePart2 = "in Turkey",
                        Description = "We organize your participation from concept to execution: booth booking and custom design, visitor invitations, trade delegations, and B2B meetings with top Turkish manufacturers & suppliers."
                    },
                    new()
                    {
                        Id = Guid.NewGuid(),
                        SiteHeroSettingId = heroId,
                        Locale = "tr",
                        Badge = "Fuar ve Ticaret Heyetleri Organizasyonu • Türkiye ve Arap Bölgesi",
                        TitlePart1 = "Türkiye'deki En Önemli",
                        TitleHighlight = "Uluslararası Fuarlara",
                        TitlePart2 = "Açılan Kapınız",
                        Description = "Katılımınızı fikirden uygulamaya kadar yönetiyoruz: stand rezervasyonu ve özel tasarımı, ziyaretçi davetiyeleri, ticari heyetler ve Türk üreticilerle B2B görüşmeleri."
                    }
                }
            };
            await context.SiteHeroSettings.AddAsync(heroSetting);
        }

        await context.SaveChangesAsync();
    }

    /// <summary>
    /// Seeds placeholder International Visitor Program services strictly in Development.
    /// Never called in Production.
    /// </summary>
    public static async Task SeedDevelopmentVisitorServicesAsync(BoothsDbContext context)
    {
        if (await context.VisitorServices.AnyAsync())
        {
            return;
        }

        var hotelId = Guid.Parse("66666666-1111-1111-1111-111111111111");
        var airportId = Guid.Parse("66666666-2222-2222-2222-222222222222");
        var b2bId = Guid.Parse("66666666-3333-3333-3333-333333333333");
        var guideId = Guid.Parse("66666666-4444-4444-4444-444444444444");

        var services = new List<VisitorService>
        {
            new()
            {
                Id = hotelId,
                Slug = "hotel-accommodation",
                IconUrl = "/icons/hotel.svg",
                DisplayOrder = 1,
                IsActive = true,
                CreatedBy = "DevSeed",
                Translations = new List<VisitorServiceTranslation>
                {
                    new() { VisitorServiceId = hotelId, Locale = "ar", Name = "الإقامة الفندقية", Description = "[وصف خدمة الإقامة الفندقية]" },
                    new() { VisitorServiceId = hotelId, Locale = "en", Name = "Hotel Accommodation", Description = "[Hotel accommodation service description]" },
                    new() { VisitorServiceId = hotelId, Locale = "tr", Name = "Otel Konaklaması", Description = "[Otel konaklama hizmeti açıklaması]" }
                }
            },
            new()
            {
                Id = airportId,
                Slug = "vip-airport-pickup",
                IconUrl = "/icons/airport.svg",
                DisplayOrder = 2,
                IsActive = true,
                CreatedBy = "DevSeed",
                Translations = new List<VisitorServiceTranslation>
                {
                    new() { VisitorServiceId = airportId, Locale = "ar", Name = "الاستقبال والتوصيل من المطار", Description = "[وصف خدمة النقل من المطار]" },
                    new() { VisitorServiceId = airportId, Locale = "en", Name = "Airport Pickup & Transfers", Description = "[Airport pickup service description]" },
                    new() { VisitorServiceId = airportId, Locale = "tr", Name = "Havalimanı Transferi", Description = "[Havalimanı transfer hizmeti açıklaması]" }
                }
            },
            new()
            {
                Id = b2bId,
                Slug = "b2b-matchmaking-meetings",
                IconUrl = "/icons/b2b.svg",
                DisplayOrder = 3,
                IsActive = true,
                CreatedBy = "DevSeed",
                Translations = new List<VisitorServiceTranslation>
                {
                    new() { VisitorServiceId = b2bId, Locale = "ar", Name = "تنسيق لقاءات B2B مسبقة", Description = "[وصف خدمة لقاءات B2B]" },
                    new() { VisitorServiceId = b2bId, Locale = "en", Name = "Pre-Scheduled B2B Meetings", Description = "[B2B matchmaking service description]" }
                    // Intentionally omit 'tr' on this active Dev seed item so lang=tr demonstrates English fallback
                }
            },
            new()
            {
                Id = guideId,
                Slug = "commercial-translation-draft",
                IconUrl = "/icons/translation.svg",
                DisplayOrder = 4,
                IsActive = false,
                CreatedBy = "DevSeed",
                Translations = new List<VisitorServiceTranslation>
                {
                    new() { VisitorServiceId = guideId, Locale = "ar", Name = "الترجمة التجارية والمرافقة (مسودة)", Description = "[وصف خدمة الترجمة]" },
                    new() { VisitorServiceId = guideId, Locale = "en", Name = "Commercial Translation & Escort (Draft)", Description = "[Translation service description]" }
                }
            }
        };

        await context.VisitorServices.AddRangeAsync(services);

        var featuredExpoIds = new[]
        {
            Guid.Parse("44444444-1111-1111-1111-111111111111"),
            Guid.Parse("44444444-3333-3333-3333-333333333333")
        };

        foreach (var expoId in featuredExpoIds)
        {
            if (await context.Exhibitions.AnyAsync(e => e.Id == expoId))
            {
                await context.ExhibitionVisitorServices.AddRangeAsync(
                    new ExhibitionVisitorService { ExhibitionId = expoId, VisitorServiceId = hotelId },
                    new ExhibitionVisitorService { ExhibitionId = expoId, VisitorServiceId = airportId },
                    new ExhibitionVisitorService { ExhibitionId = expoId, VisitorServiceId = b2bId }
                );
            }
        }

        await context.SaveChangesAsync();
    }

    public static async Task SeedIdentityAsync(IServiceProvider serviceProvider, IConfiguration configuration)
    {
        var roleManager = serviceProvider.GetRequiredService<RoleManager<ApplicationRole>>();
        var userManager = serviceProvider.GetRequiredService<UserManager<ApplicationUser>>();

        // 1. Ensure Roles Exist and keep persisted RoleClaims synced with code permissions
        foreach (var role in AppRoles.AllRoles)
        {
            var appRole = await roleManager.FindByNameAsync(role);
            if (appRole == null)
            {
                appRole = new ApplicationRole(role)
                {
                    Description = $"Role for {role}"
                };
                await roleManager.CreateAsync(appRole);
            }

            var existingClaims = await roleManager.GetClaimsAsync(appRole);
            var existingPermissions = existingClaims
                .Where(c => c.Type == "permission")
                .Select(c => c.Value)
                .ToHashSet(StringComparer.Ordinal);

            foreach (var permission in Permissions.GetPermissionsForRole(role))
            {
                if (!existingPermissions.Contains(permission))
                {
                    await roleManager.AddClaimAsync(appRole, new Claim("permission", permission));
                }
            }
        }

        // 2. Seed Initial SuperAdmin from Configuration
        var adminEmail = configuration["InitialSuperAdmin:Email"] ?? "admin@halagroup.com";
        var adminPassword = configuration["InitialSuperAdmin:Password"] ?? "SuperAdmin@Hala2026!";
        var adminFullName = configuration["InitialSuperAdmin:FullName"] ?? "Hala Group Super Admin";

        var existingAdmin = await userManager.FindByEmailAsync(adminEmail);
        if (existingAdmin == null)
        {
            var superAdmin = new ApplicationUser
            {
                FullName = adminFullName,
                Email = adminEmail,
                UserName = adminEmail,
                EmailConfirmed = true,
                IsActive = true,
                InviteAcceptedAtUtc = DateTime.UtcNow,
                CreatedAtUtc = DateTime.UtcNow
            };

            var result = await userManager.CreateAsync(superAdmin, adminPassword);
            if (result.Succeeded)
            {
                await userManager.AddToRoleAsync(superAdmin, AppRoles.SuperAdmin);
            }
        }
    }
}
