export type SupportedLanguage = "ar" | "en" | "tr";

export interface Translations {
  topBar: {
    phone: string;
    whatsapp: string;
    email: string;
    admin: string;
    language: string;
  };
  nav: {
    calendar: string;
    services: string;
    exhibitors: string;
    visitors: string;
    b2b: string;
    news: string;
    about: string;
    registerVisitor: string;
    bookBooth: string;
  };
  hero: {
    badge: string;
    title1: string;
    titleHighlight: string;
    title2: string;
    description: string;
    exhibitorBtn: string;
    visitorBtn: string;
  };
  filter: {
    sector: string;
    allSectors: string;
    sectorsList: {
      industry: string;
      food: string;
      textile: string;
      building: string;
    };
    city: string;
    allCities: string;
    citiesList: {
      istanbul: string;
      bursa: string;
      izmir: string;
      antalya: string;
    };
    date: string;
    anyTime: string;
    datesList: {
      thisMonth: string;
      q1: string;
      q2: string;
    };
    searchBtn: string;
  };
  card: {
    badge: string;
    allExpos: string;
    title: string;
    date: string;
    venue: string;
  };
  countdown: {
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
  };
  floorPlan: {
    title: string;
    available: string;
    booked: string;
    selected: string;
    corridor: string;
    continueBooking: string;
    selectHint: string;
    selectedPrefix: string;
    areaSize: string;
    alertConfirmed: string;
  };
  stats: {
    exhibitionsCount: string;
    exhibitions: string;
    exhibitorsCount: string;
    exhibitors: string;
    visitorsCount: string;
    visitors: string;
    countriesCount: string;
    countries: string;
  };
  newsletter: {
    title: string;
    description: string;
    placeholder: string;
    button: string;
    success: string;
  };
  footer: {
    description: string;
    exhibitionsTitle: string;
    exhibitionsList: string[];
    servicesTitle: string;
    servicesList: string[];
    companyTitle: string;
    companyList: string[];
    officesTitle: string;
    istanbulHeadquarters: string;
    istanbulAddress: string;
    regionalOfficeTitle: string;
    regionalOfficeDetail: string;
    partners: string;
    rights: string;
    privacy: string;
    kvkk: string;
    cookies: string;
    terms: string;
  };
  visitorProgram: {
    title: string;
    subtitle: string;
    heroLabel: string;
  };
}

export const translations: Record<SupportedLanguage, Translations> = {
  ar: {
    topBar: {
      phone: "+90 000 000 00 00",
      whatsapp: "واتساب",
      email: "info@halaexpo.com.tr",
      admin: "لوحة الإدارة (/admin)",
      language: "العربية",
    },
    nav: {
      calendar: "تقويم المعارض",
      services: "خدماتنا",
      exhibitors: "للعارضين",
      visitors: "للزوار",
      b2b: "لقاءات B2B",
      news: "الأخبار",
      about: "من نحن",
      registerVisitor: "سجل كزائر",
      bookBooth: "احجز جناحك",
    },
    hero: {
      badge: "تنظيم المعارض والوفود التجارية • تركيا والمنطقة العربية",
      title1: "بوابتك إلى أهم",
      titleHighlight: "المعارض الدولية",
      title2: "في تركيا",
      description:
        "ننظّم مشاركتك من الفكرة حتى التنفيذ: حجز الجناح وتصميمه، دعوات الزوار، الوفود التجارية ولقاءات B2B مع المصنّعين والمورّدين الأتراك.",
      exhibitorBtn: "أنا عارض — احجز جناحك",
      visitorBtn: "أنا زائر — احصل على دعوة",
    },
    filter: {
      sector: "القطاع",
      allSectors: "كل القطاعات",
      sectorsList: {
        industry: "الصناعة والآلات",
        food: "الأغذية والزراعة",
        textile: "المنسوجات والأزياء",
        building: "البناء والديكور",
      },
      city: "المدينة",
      allCities: "كل المدن",
      citiesList: {
        istanbul: "إسطنبول",
        bursa: "بورصة",
        izmir: "إزمير",
        antalya: "أنطاليا",
      },
      date: "الموعد",
      anyTime: "أي وقت",
      datesList: {
        thisMonth: "خلال هذا الشهر",
        q1: "الربع الأول 2027",
        q2: "الربع الثاني 2027",
      },
      searchBtn: "ابحث",
    },
    card: {
      badge: "أهم معارضنا",
      allExpos: "كل المعارض",
      title: "معرض إسطنبول الدولي للصناعات والتقنية [اسم المعرض]",
      date: "[15 - 18 أكتوبر 2027]",
      venue: "[مركز إسطنبول للمعارض - IFM]",
    },
    countdown: {
      days: "يوم",
      hours: "ساعة",
      minutes: "دقيقة",
      seconds: "ثانية",
    },
    floorPlan: {
      title: "مخطط القاعة — اختر جناحك",
      available: "متاح",
      booked: "محجوز",
      selected: "اختيارك",
      corridor: "ممر",
      continueBooking: "متابعة الحجز",
      selectHint: "اضغط على أي جناح متاح لحجزه مبدئياً",
      selectedPrefix: "✓ تم تحديد الجناح",
      areaSize: "(مساحة 3×3 م)",
      alertConfirmed: "تم تأكيد اختيار الجناح، سيتم نقلك لتأكيد الحجز!",
    },
    stats: {
      exhibitionsCount: "+[120]",
      exhibitions: "معرض شاركنا في تنظيمه",
      exhibitorsCount: "+[850]",
      exhibitors: "عارض وشركة",
      visitorsCount: "+[45000]",
      visitors: "زائر من الوفود التجارية",
      countriesCount: "[32]",
      countries: "دولة",
    },
    newsletter: {
      title: "احصل على دعوة لزيارة المعارض القادمة",
      description: "أرسل بريدك ونبعث لك تقويم المعارض والدعوات أولاً بأول.",
      placeholder: "بريدك الإلكتروني",
      button: "اشتراك",
      success:
        "✓ شكراً لك! تم تسجيل بريدك الإلكتروني بنجاح، وستصلك دعوات المعارض القادمة أولاً بأول.",
    },
    footer: {
      description:
        "شركة متخصصة في تنظيم المعارض والفعاليات في تركيا والمنطقة العربية، بخدمات متكاملة من التخطيط حتى التنفيذ.",
      exhibitionsTitle: "المعارض",
      exhibitionsList: [
        "تقويم المعارض",
        "المعارض القادمة",
        "معارض سابقة",
        "القطاعات",
        "مراكز المعارض",
      ],
      servicesTitle: "خدماتنا",
      servicesList: [
        "حجز وتصميم الأجنحة",
        "الوفود التجارية",
        "لقاءات B2B",
        "تنظيم الفعاليات",
        "السفر والإقامة",
      ],
      companyTitle: "الشركة",
      companyList: [
        "من نحن",
        "الأخبار",
        "معرض الصور",
        "شركاؤنا",
        "تواصل معنا",
      ],
      officesTitle: "مكاتبنا",
      istanbulHeadquarters: "إسطنبول - المكتب الرئيسي",
      istanbulAddress: "[العنوان بالتفصيل] - إسطنبول",
      regionalOfficeTitle: "[مكتب إقليمي]",
      regionalOfficeDetail: "[المدينة - الهاتف]",
      partners: "أعضاء ومعتمدون لدى:",
      rights: "Hala Group. جميع الحقوق محفوظة.",
      privacy: "سياسة الخصوصية",
      kvkk: "KVKK",
      cookies: "ملفات تعريف الارتباط",
      terms: "الشروط والأحكام",
    },
    visitorProgram: {
      title: "برنامج الزوار الدوليين",
      subtitle: "الخدمات المشمولة في برنامج استضافة الوفود والزوار الدوليين لهذا المعرض",
      heroLabel: "برنامج الزوار الدوليين",
    },
  },

  en: {
    topBar: {
      phone: "+90 000 000 00 00",
      whatsapp: "WhatsApp",
      email: "info@halaexpo.com.tr",
      admin: "Admin Panel (/admin)",
      language: "English",
    },
    nav: {
      calendar: "Expo Calendar",
      services: "Our Services",
      exhibitors: "For Exhibitors",
      visitors: "For Visitors",
      b2b: "B2B Meetings",
      news: "News",
      about: "About Us",
      registerVisitor: "Register as Visitor",
      bookBooth: "Book Your Booth",
    },
    hero: {
      badge: "Trade Exhibitions & Delegations • Turkey & Arab Region",
      title1: "Your Gateway to Premier",
      titleHighlight: "International Exhibitions",
      title2: "in Turkey",
      description:
        "We organize your participation from concept to execution: booth booking and custom design, visitor invitations, trade delegations, and B2B meetings with top Turkish manufacturers & suppliers.",
      exhibitorBtn: "I'm an Exhibitor — Book Your Booth",
      visitorBtn: "I'm a Visitor — Get an Invitation",
    },
    filter: {
      sector: "Sector",
      allSectors: "All Sectors",
      sectorsList: {
        industry: "Machinery & Industry",
        food: "Food & Agriculture",
        textile: "Textile & Fashion",
        building: "Construction & Decor",
      },
      city: "City",
      allCities: "All Cities",
      citiesList: {
        istanbul: "Istanbul",
        bursa: "Bursa",
        izmir: "Izmir",
        antalya: "Antalya",
      },
      date: "Date",
      anyTime: "Any Time",
      datesList: {
        thisMonth: "This Month",
        q1: "Q1 2027",
        q2: "Q2 2027",
      },
      searchBtn: "Search",
    },
    card: {
      badge: "Our Featured Exhibitions",
      allExpos: "All Exhibitions",
      title: "Istanbul International Industry & Tech Expo [Expo Name]",
      date: "[Oct 15 - 18, 2027]",
      venue: "[Istanbul Expo Center - IFM]",
    },
    countdown: {
      days: "Days",
      hours: "Hours",
      minutes: "Mins",
      seconds: "Secs",
    },
    floorPlan: {
      title: "Hall Layout — Choose Your Booth",
      available: "Available",
      booked: "Booked",
      selected: "Selected",
      corridor: "Aisle",
      continueBooking: "Proceed to Book",
      selectHint: "Click on any available booth to select it",
      selectedPrefix: "✓ Selected Booth",
      areaSize: "(Size 3×3 m)",
      alertConfirmed: "Booth selected! You will now proceed to confirm booking.",
    },
    stats: {
      exhibitionsCount: "+[120]",
      exhibitions: "Exhibitions Organized",
      exhibitorsCount: "+[850]",
      exhibitors: "Exhibiting Companies",
      visitorsCount: "+[45000]",
      visitors: "Trade Delegation Visitors",
      countriesCount: "[32]",
      countries: "Countries",
    },
    newsletter: {
      title: "Receive Invitations to Upcoming Exhibitions",
      description:
        "Leave your email to get expo calendars and exclusive VIP invitations directly to your inbox.",
      placeholder: "Your Email Address",
      button: "Subscribe",
      success:
        "✓ Thank you! Your email is registered, you will receive upcoming expo invitations.",
    },
    footer: {
      description:
        "Specialized company in organizing trade exhibitions and events in Turkey and the Arab region, offering end-to-end services from planning to execution.",
      exhibitionsTitle: "Exhibitions",
      exhibitionsList: [
        "Expo Calendar",
        "Upcoming Exhibitions",
        "Past Exhibitions",
        "Sectors",
        "Expo Centers",
      ],
      servicesTitle: "Services",
      servicesList: [
        "Booth Design & Booking",
        "Trade Delegations",
        "B2B Matchmaking",
        "Event Organization",
        "Travel & Hospitality",
      ],
      companyTitle: "Company",
      companyList: [
        "About Us",
        "News",
        "Photo Gallery",
        "Our Partners",
        "Contact Us",
      ],
      officesTitle: "Our Offices",
      istanbulHeadquarters: "Istanbul - Head Office",
      istanbulAddress: "[Detailed Address] - Istanbul",
      regionalOfficeTitle: "[Regional Office]",
      regionalOfficeDetail: "[City - Phone]",
      partners: "Accredited & Member of:",
      rights: "Hala Group. All rights reserved.",
      privacy: "Privacy Policy",
      kvkk: "KVKK",
      cookies: "Cookie Policy",
      terms: "Terms & Conditions",
    },
    visitorProgram: {
      title: "International Visitor Program",
      subtitle: "Services included in the international delegation & buyer program for this exhibition",
      heroLabel: "International Visitor Program",
    },
  },

  tr: {
    topBar: {
      phone: "+90 000 000 00 00",
      whatsapp: "WhatsApp",
      email: "info@halaexpo.com.tr",
      admin: "Yönetim Paneli (/admin)",
      language: "Türkçe",
    },
    nav: {
      calendar: "Fuar Takvimi",
      services: "Hizmetlerimiz",
      exhibitors: "Katılımcılar İçin",
      visitors: "Ziyaretçiler İçin",
      b2b: "B2B Görüşmeleri",
      news: "Haberler",
      about: "Hakkımızda",
      registerVisitor: "Ziyaretçi Kaydı",
      bookBooth: "Standını Ayırt",
    },
    hero: {
      badge: "Fuar ve Ticaret Heyetleri Organizasyonu • Türkiye ve Arap Bölgesi",
      title1: "Türkiye'deki En Önemli",
      titleHighlight: "Uluslararası Fuarlara",
      title2: "Açılan Kapınız",
      description:
        "Katılımınızı fikirden uygulamaya kadar yönetiyoruz: stand rezervasyonu ve özel tasarımı, ziyaretçi davetiyeleri, ticari heyetler ve Türk üreticilerle B2B görüşmeleri.",
      exhibitorBtn: "Katılımcıyım — Standını Ayırt",
      visitorBtn: "Ziyaretçiyim — Davetiye Al",
    },
    filter: {
      sector: "Sektör",
      allSectors: "Tüm Sektörler",
      sectorsList: {
        industry: "Sanayi ve Makine",
        food: "Gıda ve Tarım",
        textile: "Tekstil ve Moda",
        building: "İnşaat ve Dekorasyon",
      },
      city: "Şehir",
      allCities: "Tüm Şehirler",
      citiesList: {
        istanbul: "İstanbul",
        bursa: "Bursa",
        izmir: "İzmir",
        antalya: "Antalya",
      },
      date: "Tarih",
      anyTime: "Herhangi Bir Zaman",
      datesList: {
        thisMonth: "Bu Ay İçinde",
        q1: "2027 1. Çeyrek",
        q2: "2027 2. Çeyrek",
      },
      searchBtn: "Ara",
    },
    card: {
      badge: "Öne Çıkan Fuarlarımız",
      allExpos: "Tüm Fuarlar",
      title: "İstanbul Uluslararası Sanayi ve Teknoloji Fuarı [Fuar Adı]",
      date: "[15 - 18 Ekim 2027]",
      venue: "[İstanbul Fuar Merkezi - İFM]",
    },
    countdown: {
      days: "Gün",
      hours: "Saat",
      minutes: "Dakika",
      seconds: "Saniye",
    },
    floorPlan: {
      title: "Salon Planı — Standınızı Seçin",
      available: "Müsait",
      booked: "Dolu",
      selected: "Seçiminiz",
      corridor: "Koridor",
      continueBooking: "Rezervasyona Devam Et",
      selectHint: "Ön rezervasyon için müsait bir standa tıklayın",
      selectedPrefix: "✓ Stand Seçildi",
      areaSize: "(Ölçü 3×3 m)",
      alertConfirmed: "Stand seçildi! Rezervasyon onay sayfasına yönlendiriliyorsunuz.",
    },
    stats: {
      exhibitionsCount: "+[120]",
      exhibitions: "Organize Edilen Fuar",
      exhibitorsCount: "+[850]",
      exhibitors: "Katılımcı Firma",
      visitorsCount: "+[45000]",
      visitors: "Ticaret Heyeti Ziyaretçisi",
      countriesCount: "[32]",
      countries: "Ülke",
    },
    newsletter: {
      title: "Gelecek Fuarlar İçin Davetiye Alın",
      description:
        "E-postanızı bırakın, fuar takvimi ve özel VIP davetiyeleri ilk siz alın.",
      placeholder: "E-posta Adresiniz",
      button: "Abone Ol",
      success:
        "✓ Teşekkürler! E-postanız kaydedildi, gelecek fuar davetiyeleri gönderilecektir.",
    },
    footer: {
      description:
        "Türkiye ve Arap bölgesinde fuar ve etkinlik organizasyonunda uzman, planlamadan uygulamaya kadar uçtan uca hizmet sunan şirket.",
      exhibitionsTitle: "Fuarlar",
      exhibitionsList: [
        "Fuar Takvimi",
        "Gelecek Fuarlar",
        "Geçmiş Fuarlar",
        "Sektörler",
        "Fuar Merkezleri",
      ],
      servicesTitle: "Hizmetlerimiz",
      servicesList: [
        "Stand Tasarımı & Kiralama",
        "Ticari Heyetler",
        "B2B Eşleştirme",
        "Etkinlik Yönetimi",
        "Seyahat ve Konaklama",
      ],
      companyTitle: "Şirket",
      companyList: [
        "Hakkımızda",
        "Haberler",
        "Fotoğraf Galerisi",
        "İş Ortaklarımız",
        "İletişim",
      ],
      officesTitle: "Ofislerimiz",
      istanbulHeadquarters: "İstanbul - Merkez Ofis",
      istanbulAddress: "[Detaylı Adres] - İstanbul",
      regionalOfficeTitle: "[Bölge Ofisi]",
      regionalOfficeDetail: "[Şehir - Telefon]",
      partners: "Üyelikler ve Akreditasyonlar:",
      rights: "Hala Group. Tüm hakları saklıdır.",
      privacy: "Gizlilik Politikası",
      kvkk: "KVKK",
      cookies: "Çerez Politikası",
      terms: "Kullanım Şartları",
    },
    visitorProgram: {
      title: "Uluslararası Ziyaretçi Programı",
      subtitle: "Bu fuar kapsamında uluslararası heyetler ve ziyaretçiler için sunulan hizmetler",
      heroLabel: "Uluslararası Ziyaretçi Programı",
    },
  },
};
