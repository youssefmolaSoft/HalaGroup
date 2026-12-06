import { apiFetch } from "../config";
import { Venue } from "@/types/entities";
import { PagedResult } from "@/types/adminExhibitions";

export interface AdminVenuePagedParams {
  search?: string;
  country?: string;
  city?: string;
  pageNumber?: number;
  pageSize?: number;
}

export interface AdminVenueFilterOptions {
  countries: string[];
  cities: string[];
}

/**
 * Dashboard Venues Queries - ALWAYS 'no-store'
 */
export async function getAdminVenues(
  locale: string = "ar",
  token?: string
): Promise<Venue[]> {
  return apiFetch<Venue[]>("/api/v1/admin/venues", {
    lang: locale,
    token,
    cache: "no-store",
  });
}

export async function getAdminVenuesPaged(
  params: AdminVenuePagedParams = {},
  locale: string = "ar",
  token?: string
): Promise<PagedResult<Venue>> {
  return apiFetch<PagedResult<Venue>>("/api/v1/admin/venues/paged", {
    params: {
      search: params.search?.trim() || undefined,
      country: params.country || undefined,
      city: params.city || undefined,
      pageNumber: params.pageNumber || 1,
      pageSize: params.pageSize || 10,
    },
    lang: locale,
    token,
    cache: "no-store",
  });
}

export async function getAdminVenueFilters(
  country?: string,
  locale: string = "ar",
  token?: string
): Promise<AdminVenueFilterOptions> {
  return apiFetch<AdminVenueFilterOptions>("/api/v1/admin/venues/filters", {
    params: {
      country: country || undefined,
    },
    lang: locale,
    token,
    cache: "no-store",
  });
}

export async function getAdminVenueById(
  id: string,
  locale: string = "ar",
  token?: string
): Promise<Venue> {
  return apiFetch<Venue>(`/api/v1/admin/venues/${id}`, {
    lang: locale,
    token,
    cache: "no-store",
  });
}
