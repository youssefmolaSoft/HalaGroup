export enum ExhibitionType {
  Exhibition = 1,
  Conference = 2
}

export enum ExhibitionStatus {
  Draft = 0,
  Published = 1,
  Archived = 2
}

export enum TemporalStatus {
  Upcoming = 0,
  Ongoing = 1,
  Past = 2
}

export interface AdminExhibitionTranslation {
  locale: 'ar' | 'en' | 'tr';
  name: string;
  slug: string;
  shortDescription?: string;
  description?: string;
  seoTitle?: string;
  seoDescription?: string;
}

export interface AdminExhibitionListItem {
  id: string;
  type?: ExhibitionType;
  defaultName: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  timeZoneId: string;
  status: ExhibitionStatus;
  isFeatured: boolean;
  editionYear: number;
  venueName: string;
  venueCity?: string;
  venueCountry?: string;
  locales: string[]; // ['ar', 'en', 'tr']
  createdAtUtc: string;
}

export interface AdminExhibitionDetail {
  id: string;
  type?: ExhibitionType;
  startDate: string;
  endDate: string;
  timeZoneId: string;
  openingHours?: string;
  editionYear: number;
  editionNumber?: number;
  status: ExhibitionStatus;
  isFeatured: boolean;
  venueId: string;
  sectorIds: string[];
  visitorServiceIds?: string[];
  coverImageUrl?: string;
  gallery: string[];
  brochureUrl?: string;
  officialWebsiteUrl?: string;
  organizerName?: string;
  contactPersonName?: string;
  contactPhone?: string;
  registrationWhatsAppNumber?: string;
  translations: AdminExhibitionTranslation[];
  createdAtUtc: string;
  lastModifiedAtUtc?: string;
}

export interface CreateExhibitionPayload {
  type?: ExhibitionType;
  startDate: string;
  endDate: string;
  timeZoneId: string;
  openingHours?: string;
  editionNumber?: number;
  isFeatured: boolean;
  venueId: string;
  sectorIds: string[];
  visitorServiceIds?: string[];
  coverImageUrl?: string;
  gallery: string[];
  brochureUrl?: string;
  officialWebsiteUrl?: string;
  organizerName?: string;
  contactPersonName?: string;
  contactPhone?: string;
  registrationWhatsAppNumber?: string;
  translations: AdminExhibitionTranslation[];
}

export interface PagedResult<T> {
  items: T[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  errors?: Record<string, string[]>;
}
