"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { apiFetch, ApiError } from "@/lib/api/config";
import {
  AdminExhibitionDetail,
  CreateExhibitionPayload,
  ExhibitionType,
} from "@/types/adminExhibitions";

export interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>;
}

function resolveType(rawType?: ExhibitionType | number): ExhibitionType {
  return rawType === ExhibitionType.Conference
    ? ExhibitionType.Conference
    : ExhibitionType.Exhibition;
}

function revalidateEventCaches(
  type: ExhibitionType,
  locale: string,
  id?: string
) {
  revalidatePath("/[locale]/(site)", "page");
  revalidatePath("/sitemap.xml");

  if (type === ExhibitionType.Conference) {
    revalidateTag("conferences");
    revalidateTag("featured-conference");
    revalidateTag("upcoming-conferences");
    revalidatePath(`/${locale}/admin/conferences`);
    revalidatePath(`/${locale}/conferences`);
    if (id) {
      revalidatePath(`/${locale}/admin/conferences/${id}`);
      revalidatePath(`/${locale}/admin/conferences/${id}/edit`);
    }
    return;
  }

  revalidateTag("exhibitions");
  revalidateTag("featured-exhibition");
  revalidateTag("featured-exhibitions");
  revalidateTag("upcoming-exhibitions");
  revalidatePath(`/${locale}/admin/exhibitions`);
  revalidatePath(`/${locale}/exhibitions`);
  if (id) {
    revalidatePath(`/${locale}/admin/exhibitions/${id}`);
    revalidatePath(`/${locale}/admin/exhibitions/${id}/edit`);
  }
}

export async function createExhibitionAction(
  payload: CreateExhibitionPayload,
  locale: string = "ar",
  token?: string
): Promise<ActionResult<AdminExhibitionDetail>> {
  try {
    const data = await apiFetch<AdminExhibitionDetail>("/api/v1/admin/exhibitions", {
      method: "POST",
      body: JSON.stringify(payload),
      lang: locale,
      token,
    });

    revalidateEventCaches(resolveType(data?.type ?? payload.type), locale);

    return { success: true, data };
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      return {
        success: false,
        error: err.message,
        fieldErrors: err.errors,
      };
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create event",
    };
  }
}

export async function updateExhibitionAction(
  id: string,
  payload: CreateExhibitionPayload,
  locale: string = "ar",
  token?: string
): Promise<ActionResult<AdminExhibitionDetail>> {
  try {
    const data = await apiFetch<AdminExhibitionDetail>(`/api/v1/admin/exhibitions/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
      lang: locale,
      token,
    });

    revalidateEventCaches(resolveType(data?.type ?? payload.type), locale, id);

    return { success: true, data };
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      return {
        success: false,
        error: err.message,
        fieldErrors: err.errors,
      };
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update event",
    };
  }
}

export async function publishExhibitionAction(
  id: string,
  locale: string = "ar",
  token?: string,
  eventType?: ExhibitionType
): Promise<ActionResult<{ message: string; type?: ExhibitionType }>> {
  try {
    const data = await apiFetch<{ message: string; type?: ExhibitionType }>(
      `/api/v1/admin/exhibitions/${id}/publish`,
      {
        method: "POST",
        lang: locale,
        token,
      }
    );

    revalidateEventCaches(resolveType(data?.type ?? eventType), locale, id);

    return { success: true, data };
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      return { success: false, error: err.message, fieldErrors: err.errors };
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to publish event",
    };
  }
}

export async function archiveExhibitionAction(
  id: string,
  locale: string = "ar",
  token?: string,
  eventType?: ExhibitionType
): Promise<ActionResult<{ message: string; type?: ExhibitionType }>> {
  try {
    const data = await apiFetch<{ message: string; type?: ExhibitionType }>(
      `/api/v1/admin/exhibitions/${id}/archive`,
      {
        method: "POST",
        lang: locale,
        token,
      }
    );

    revalidateEventCaches(resolveType(data?.type ?? eventType), locale, id);

    return { success: true, data };
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      return { success: false, error: err.message };
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to archive event",
    };
  }
}

export async function deleteExhibitionAction(
  id: string,
  locale: string = "ar",
  token?: string,
  eventType?: ExhibitionType
): Promise<ActionResult<{ message?: string; type?: ExhibitionType }>> {
  try {
    const data = await apiFetch<{ message?: string; type?: ExhibitionType }>(
      `/api/v1/admin/exhibitions/${id}`,
      {
        method: "DELETE",
        lang: locale,
        token,
      }
    );

    revalidateEventCaches(resolveType(data?.type ?? eventType), locale, id);

    return { success: true, data };
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      return { success: false, error: err.message };
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete event",
    };
  }
}

export async function seedExhibitionsAction(
  locale: string = "ar",
  token?: string
): Promise<ActionResult<{ message: string }>> {
  try {
    const data = await apiFetch<{ message: string }>(
      "/api/v1/admin/exhibitions/seed",
      {
        method: "POST",
        lang: locale,
        token,
      }
    );

    revalidateTag("exhibitions");
    revalidateTag("venues");
    revalidateTag("sectors");
    revalidatePath(`/${locale}/admin/exhibitions`);

    return { success: true, data };
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      return { success: false, error: err.message };
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to seed exhibitions",
    };
  }
}
