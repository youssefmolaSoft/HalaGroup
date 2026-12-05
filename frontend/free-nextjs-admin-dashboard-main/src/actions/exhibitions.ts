"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { apiFetch, ApiError } from "@/lib/api/config";
import {
  AdminExhibitionDetail,
  CreateExhibitionPayload,
} from "@/types/adminExhibitions";

export interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>;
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

    // Invalidate public and admin caches
    revalidateTag("exhibitions");
    revalidateTag("featured-exhibition");
    revalidateTag("featured-exhibitions");
    revalidateTag("upcoming-exhibitions");
    revalidatePath(`/${locale}/admin/exhibitions`);
    revalidatePath(`/${locale}/exhibitions`);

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
      error: err instanceof Error ? err.message : "Failed to create exhibition",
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

    revalidateTag("exhibitions");
    revalidateTag("featured-exhibition");
    revalidateTag("featured-exhibitions");
    revalidateTag("upcoming-exhibitions");
    revalidatePath(`/${locale}/admin/exhibitions`);
    revalidatePath(`/${locale}/admin/exhibitions/${id}/edit`);
    revalidatePath(`/${locale}/exhibitions`);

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
      error: err instanceof Error ? err.message : "Failed to update exhibition",
    };
  }
}

export async function publishExhibitionAction(
  id: string,
  locale: string = "ar",
  token?: string
): Promise<ActionResult<{ message: string }>> {
  try {
    const data = await apiFetch<{ message: string }>(
      `/api/v1/admin/exhibitions/${id}/publish`,
      {
        method: "POST",
        lang: locale,
        token,
      }
    );

    revalidateTag("exhibitions");
    revalidateTag("featured-exhibition");
    revalidateTag("featured-exhibitions");
    revalidateTag("upcoming-exhibitions");
    revalidatePath(`/${locale}/admin/exhibitions`);
    revalidatePath(`/${locale}/exhibitions`);

    return { success: true, data };
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      return { success: false, error: err.message, fieldErrors: err.errors };
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to publish exhibition",
    };
  }
}

export async function archiveExhibitionAction(
  id: string,
  locale: string = "ar",
  token?: string
): Promise<ActionResult<{ message: string }>> {
  try {
    const data = await apiFetch<{ message: string }>(
      `/api/v1/admin/exhibitions/${id}/archive`,
      {
        method: "POST",
        lang: locale,
        token,
      }
    );

    revalidateTag("exhibitions");
    revalidateTag("featured-exhibition");
    revalidateTag("featured-exhibitions");
    revalidateTag("upcoming-exhibitions");
    revalidatePath(`/${locale}/admin/exhibitions`);
    revalidatePath(`/${locale}/exhibitions`);

    return { success: true, data };
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      return { success: false, error: err.message };
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to archive exhibition",
    };
  }
}

export async function deleteExhibitionAction(
  id: string,
  locale: string = "ar",
  token?: string
): Promise<ActionResult<{ message?: string }>> {
  try {
    await apiFetch(`/api/v1/admin/exhibitions/${id}`, {
      method: "DELETE",
      lang: locale,
      token,
    });

    revalidateTag("exhibitions");
    revalidateTag("featured-exhibition");
    revalidateTag("featured-exhibitions");
    revalidateTag("upcoming-exhibitions");
    revalidatePath(`/${locale}/admin/exhibitions`);
    revalidatePath(`/${locale}/exhibitions`);

    return { success: true };
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      return { success: false, error: err.message };
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete exhibition",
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
