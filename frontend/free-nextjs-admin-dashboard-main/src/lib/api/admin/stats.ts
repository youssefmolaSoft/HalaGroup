import { authFetch } from "@/lib/api/auth";
import { AdminStatsOverview, StatsTypeFilter } from "@/types/adminStats";

export interface GetAdminStatsOverviewParams {
  year?: number;
  type?: StatsTypeFilter;
  lang?: string;
}

export async function getAdminStatsOverview(
  params: GetAdminStatsOverviewParams = {}
): Promise<AdminStatsOverview> {
  const query = new URLSearchParams();
  if (params.year !== undefined) {
    query.set("year", String(params.year));
  }
  if (params.type && params.type !== "all") {
    query.set("type", params.type);
  }
  if (params.lang) {
    query.set("lang", params.lang);
  }

  const qs = query.toString();
  const endpoint = `/api/v1/admin/stats/overview${qs ? `?${qs}` : ""}`;

  return authFetch<AdminStatsOverview>(endpoint, {
    headers: params.lang ? { "Accept-Language": params.lang } : undefined,
    cache: "no-store",
  });
}
