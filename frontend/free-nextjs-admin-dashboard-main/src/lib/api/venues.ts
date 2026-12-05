import { apiFetch } from "./config";
import { Venue } from "@/types/entities";

/**
 * Public Venues Read Queries with ISR Caching and Tags
 */
export async function getPublicVenues(locale: string = "ar"): Promise<Venue[]> {
  return apiFetch<Venue[]>("/api/v1/venues", {
    lang: locale,
    tags: ["venues"],
    revalidate: 3600,
  });
}

export async function getPublicVenueById(
  id: string,
  locale: string = "ar"
): Promise<Venue> {
  return apiFetch<Venue>(`/api/v1/venues/${id}`, {
    lang: locale,
    tags: ["venues", id],
    revalidate: 3600,
  });
}
