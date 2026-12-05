"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { apiFetch, ApiError } from "@/lib/api/config";
import {
  AdminVisitorService,
  CreateVisitorServicePayload,
  UpdateVisitorServicePayload,
} from "@/types/entities";
import { ActionResult } from "./exhibitions";

export async function revalidateVisitorServicesCache(locale: string = "ar") {
  revalidateTag("visitor-services");
  revalidateTag("exhibitions");
  revalidateTag("conferences");
  revalidateTag("featured-exhibition");
  revalidateTag("featured-conference");
  revalidateTag("upcoming-exhibitions");
  revalidateTag("upcoming-conferences");
  revalidatePath(`/${locale}/admin/visitor-services`);
  revalidatePath(`/${locale}/admin/exhibitions`);
  revalidatePath(`/${locale}/admin/conferences`);
  revalidatePath(`/${locale}/exhibitions`);
  revalidatePath(`/${locale}/conferences`);
  revalidatePath("/", "layout");
}

export async function createVisitorServiceAction(
  payload: CreateVisitorServicePayload,
  locale: string = "ar",
  token?: string
): Promise<ActionResult<AdminVisitorService>> {
  try {
    const data = await apiFetch<AdminVisitorService>("/api/v1/admin/visitor-services", {
      method: "POST",
      body: JSON.stringify(payload),
      lang: locale,
      token,
    });

    await revalidateVisitorServicesCache(locale);
    return { success: true, data };
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      return { success: false, error: err.message, fieldErrors: err.errors };
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create visitor service",
    };
  }
}

export async function updateVisitorServiceAction(
  id: string,
  payload: UpdateVisitorServicePayload,
  locale: string = "ar",
  token?: string
): Promise<ActionResult<AdminVisitorService>> {
  try {
    const data = await apiFetch<AdminVisitorService>(`/api/v1/admin/visitor-services/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
      lang: locale,
      token,
    });

    await revalidateVisitorServicesCache(locale);
    return { success: true, data };
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      return { success: false, error: err.message, fieldErrors: err.errors };
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update visitor service",
    };
  }
}

export async function deleteVisitorServiceAction(
  id: string,
  locale: string = "ar",
  token?: string
): Promise<ActionResult<{ message?: string; status?: number }>> {
  try {
    await apiFetch(`/api/v1/admin/visitor-services/${id}`, {
      method: "DELETE",
      lang: locale,
      token,
    });

    await revalidateVisitorServicesCache(locale);
    return { success: true };
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      return {
        success: false,
        error: err.message,
        data: { status: err.status },
      };
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete visitor service",
    };
  }
}
