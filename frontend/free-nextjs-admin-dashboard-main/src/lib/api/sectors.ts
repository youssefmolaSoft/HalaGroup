import { apiFetch } from "./config";
import { Sector } from "@/types/entities";

/**
 * Public Sectors Read Queries with ISR Caching and Tags
 */
export async function getPublicSectors(locale: string = "ar"): Promise<Sector[]> {
  return apiFetch<Sector[]>("/api/v1/sectors", {
    lang: locale,
    tags: ["sectors"],
    revalidate: 3600,
  });
}

export async function getPublicSectorById(
  id: string,
  locale: string = "ar"
): Promise<Sector> {
  return apiFetch<Sector>(`/api/v1/sectors/${id}`, {
    lang: locale,
    tags: ["sectors", id],
    revalidate: 3600,
  });
}
