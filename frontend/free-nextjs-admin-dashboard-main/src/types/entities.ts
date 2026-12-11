export interface VenueTranslation {
  locale: 'ar' | 'en' | 'tr';
  name: string;
  address: string;
  city: string;
  country: string;
}

export interface Venue {
  id: string;
  name: string;
  address: string;
  city: string;
  country: string;
  websiteUrl?: string;
  latitude?: string;
  longitude?: string;
  translations: VenueTranslation[];
}

export interface CreateVenuePayload {
  websiteUrl?: string;
  latitude?: string;
  longitude?: string;
  translations: VenueTranslation[];
}

export interface SectorTranslation {
  locale: 'ar' | 'en' | 'tr';
  name: string;
  slug: string;
}

export interface Sector {
  id: string;
  name: string;
  slug: string;
  iconUrl?: string;
  eventCount?: number;
  translations: SectorTranslation[];
}

export interface CreateSectorPayload {
  iconUrl?: string;
  translations: SectorTranslation[];
}

export interface PublicExhibitionListItem {
  id: string;
  type?: number;
  slug: string;
  name: string;
  shortDescription?: string;
  coverImageUrl?: string;
  startDate: string;
  endDate: string;
  timeZoneId?: string;
  temporalStatus: number;
  isFeatured?: boolean;
  editionYear?: number;
  editionNumber?: number;
  venueId?: string;
  venueName?: string;
  venueCity?: string;
  city?: string;
  venueCountry?: string;
  country?: string;
  sectors?: Array<{
    id: string;
    name: string;
    slug: string;
    iconUrl?: string;
  }> | string[];
}

export interface PublicExhibitionDetail {
  id: string;
  type?: number;
  slug: string;
  name: string;
  shortDescription?: string;
  description?: string;
  coverImageUrl?: string;
  gallery: string[];
  brochureUrl?: string;
  officialWebsiteUrl?: string;
  organizerName?: string;
  registrationWhatsAppNumber?: string | null;
  startDate: string;
  endDate: string;
  timeZoneId: string;
  openingHours?: string;
  temporalStatus: number;
  editionYear: number;
  editionNumber?: number;
  seoTitle?: string;
  seoDescription?: string;
  resolvedLocale?: string;
  updatedAt?: string;
  alternates?: Array<{
    locale: string;
    slug: string;
  }>;
  venue: {
    id: string;
    name: string;
    address: string;
    city: string;
    country: string;
    countryCode?: string | null;
    websiteUrl?: string;
    latitude?: string;
    longitude?: string;
  };
  sectors: Array<{
    id: string;
    name: string;
    slug: string;
    iconUrl?: string;
  }>;
  visitorServices?: VisitorServiceBrief[];
  availableLocales: string[];
}

export interface VisitorServiceBrief {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  iconUrl?: string | null;
}

export interface VisitorServiceTranslation {
  locale: 'ar' | 'en' | 'tr';
  name: string;
  description?: string | null;
}

export interface PublicVisitorService {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  iconUrl?: string | null;
}

export interface AdminVisitorService {
  id: string;
  slug: string;
  iconUrl?: string | null;
  displayOrder: number;
  isActive: boolean;
  name: string;
  description?: string | null;
  translations: VisitorServiceTranslation[];
  createdAtUtc: string;
  lastModifiedAtUtc?: string | null;
}

export interface CreateVisitorServicePayload {
  slug?: string;
  iconUrl?: string;
  displayOrder: number;
  translations: VisitorServiceTranslation[];
}

export interface UpdateVisitorServicePayload {
  slug?: string;
  iconUrl?: string;
  displayOrder: number;
  isActive?: boolean;
  translations: VisitorServiceTranslation[];
}

export interface ReorderVisitorServiceItem {
  id: string;
  displayOrder: number;
}
