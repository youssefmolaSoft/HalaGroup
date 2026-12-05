import { apiFetch } from "../config";
import { Sector } from "@/types/entities";

/**
 * Dashboard Sectors Queries - ALWAYS 'no-store'
 */
export async function getAdminSectors(
  locale: string = "ar",
  token?: string
): Promise<Sector[]> {
  return apiFetch<Sector[]>("/api/v1/admin/sectors", {
    lang: locale,
    token,
    cache: "no-store",
  });
}

export async function getAdminSectorById(
  id: string,
  locale: string = "ar",
  token?: string
): Promise<Sector> {
  return apiFetch<Sector>(`/api/v1/admin/sectors/${id}`, {
    lang: locale,
    token,
    cache: "no-store",
  });
}
