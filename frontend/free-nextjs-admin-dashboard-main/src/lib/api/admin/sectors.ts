import { apiFetch } from "../config";
import { Sector } from "@/types/entities";
import { PagedResult } from "@/types/adminExhibitions";

export interface AdminSectorPagedParams {
  search?: string;
  localeFilter?: string;
  pageNumber?: number;
  pageSize?: number;
}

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

export async function getAdminSectorsPaged(
  params: AdminSectorPagedParams = {},
  locale: string = "ar",
  token?: string
): Promise<PagedResult<Sector>> {
  return apiFetch<PagedResult<Sector>>("/api/v1/admin/sectors/paged", {
    params: {
      search: params.search?.trim() || undefined,
      localeFilter: params.localeFilter || undefined,
      pageNumber: params.pageNumber || 1,
      pageSize: params.pageSize || 10,
    },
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
