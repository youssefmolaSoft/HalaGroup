import { apiFetch } from "../config";
import { Venue } from "@/types/entities";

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
