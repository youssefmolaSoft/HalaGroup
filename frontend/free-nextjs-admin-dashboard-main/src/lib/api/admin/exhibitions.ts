import { apiFetch } from "../config";
import {
  AdminExhibitionDetail,
  AdminExhibitionListItem,
  ExhibitionType,
  PagedResult,
} from "@/types/adminExhibitions";

export interface AdminExhibitionFilterParams {
  type?: ExhibitionType;
  sectorId?: string;
  pageNumber?: number;
  pageSize?: number;
  status?: number;
  venueId?: string;
  year?: number;
  search?: string;
  country?: string;
  city?: string;
  startDate?: string;
  endDate?: string;
  lang?: string;
}

/**
 * Dashboard Exhibition Queries - ALWAYS 'no-store' for real-time fresh admin data
 */
export async function getAdminExhibitions(
  params: AdminExhibitionFilterParams = {},
  locale: string = "ar",
  token?: string
): Promise<PagedResult<AdminExhibitionListItem>> {
  return apiFetch<PagedResult<AdminExhibitionListItem>>(
    "/api/v1/admin/exhibitions",
    {
      params: {
        type: params.type,
        sectorId: params.sectorId,
        pageNumber: params.pageNumber,
        pageSize: params.pageSize,
        status: params.status,
        venueId: params.venueId,
        year: params.year,
        search: params.search,
        country: params.country,
        city: params.city,
        startDate: params.startDate,
        endDate: params.endDate,
      },
      lang: params.lang || locale,
      token,
      cache: "no-store",
    }
  );
}

export async function getAdminExhibitionById(
  id: string,
  locale: string = "ar",
  token?: string
): Promise<AdminExhibitionDetail> {
  return apiFetch<AdminExhibitionDetail>(`/api/v1/admin/exhibitions/${id}`, {
    lang: locale,
    token,
    cache: "no-store",
  });
}
