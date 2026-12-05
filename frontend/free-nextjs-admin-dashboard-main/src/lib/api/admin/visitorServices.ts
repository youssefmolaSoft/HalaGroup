import { apiFetch } from "../config";
import {
  AdminVisitorService,
  ReorderVisitorServiceItem,
} from "@/types/entities";

/**
 * Dashboard Visitor Services Queries - ALWAYS 'no-store'
 */
export async function getAdminVisitorServices(
  locale: string = "ar",
  token?: string
): Promise<AdminVisitorService[]> {
  return apiFetch<AdminVisitorService[]>("/api/v1/admin/visitor-services", {
    lang: locale,
    token,
    cache: "no-store",
  });
}

export async function getAdminVisitorServiceById(
  id: string,
  locale: string = "ar",
  token?: string
): Promise<AdminVisitorService> {
  return apiFetch<AdminVisitorService>(`/api/v1/admin/visitor-services/${id}`, {
    lang: locale,
    token,
    cache: "no-store",
  });
}

export async function activateVisitorService(
  id: string
): Promise<AdminVisitorService> {
  return apiFetch<AdminVisitorService>(`/api/v1/admin/visitor-services/${id}/activate`, {
    method: "POST",
    headers: { "X-Requested-With": "XMLHttpRequest" },
  });
}

export async function deactivateVisitorService(
  id: string
): Promise<AdminVisitorService> {
  return apiFetch<AdminVisitorService>(`/api/v1/admin/visitor-services/${id}/deactivate`, {
    method: "POST",
    headers: { "X-Requested-With": "XMLHttpRequest" },
  });
}

export async function reorderVisitorServices(
  items: ReorderVisitorServiceItem[]
): Promise<void> {
  await apiFetch<void>("/api/v1/admin/visitor-services/reorder", {
    method: "PUT",
    body: JSON.stringify({ items }),
    headers: { "X-Requested-With": "XMLHttpRequest" },
  });
}
