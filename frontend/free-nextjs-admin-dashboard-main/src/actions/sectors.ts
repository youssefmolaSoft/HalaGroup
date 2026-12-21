"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { apiFetch, ApiError } from "@/lib/api/config";
import { CreateSectorPayload, Sector } from "@/types/entities";
import { ActionResult } from "./exhibitions";

export async function createSectorAction(
  payload: CreateSectorPayload,
  locale: string = "ar",
  token?: string
): Promise<ActionResult<Sector>> {
  try {
    const data = await apiFetch<Sector>("/api/v1/admin/sectors", {
      method: "POST",
      body: JSON.stringify(payload),
      lang: locale,
      token,
    });

    revalidateTag("sectors");
    revalidateTag("exhibitions");
    revalidateTag("conferences");
    revalidateTag("featured-exhibition");
    revalidateTag("featured-conference");
    revalidateTag("upcoming-exhibitions");
    revalidateTag("upcoming-conferences");
    revalidatePath(`/${locale}/admin/sectors`);
    revalidatePath(`/${locale}/admin/exhibitions`);
    revalidatePath(`/${locale}/admin/conferences`);
    revalidatePath(`/${locale}/exhibitions`);
    revalidatePath(`/${locale}/conferences`);
    revalidatePath("/[locale]/(site)", "page");

    return { success: true, data };
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      return { success: false, error: err.message, fieldErrors: err.errors };
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create sector",
    };
  }
}

export async function updateSectorAction(
  id: string,
  payload: CreateSectorPayload,
  locale: string = "ar",
  token?: string
): Promise<ActionResult<Sector>> {
  try {
    const data = await apiFetch<Sector>(`/api/v1/admin/sectors/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
      lang: locale,
      token,
    });

    revalidateTag("sectors");
    revalidateTag("exhibitions");
    revalidateTag("conferences");
    revalidateTag("featured-exhibition");
    revalidateTag("featured-conference");
    revalidateTag("upcoming-exhibitions");
    revalidateTag("upcoming-conferences");
    revalidatePath(`/${locale}/admin/sectors`);
    revalidatePath(`/${locale}/admin/exhibitions`);
    revalidatePath(`/${locale}/admin/conferences`);
    revalidatePath(`/${locale}/exhibitions`);
    revalidatePath(`/${locale}/conferences`);
    revalidatePath("/[locale]/(site)", "page");

    return { success: true, data };
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      return { success: false, error: err.message, fieldErrors: err.errors };
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update sector",
    };
  }
}

export async function deleteSectorAction(
  id: string,
  locale: string = "ar",
  token?: string
): Promise<ActionResult<{ message?: string }>> {
  try {
    await apiFetch(`/api/v1/admin/sectors/${id}`, {
      method: "DELETE",
      lang: locale,
      token,
    });

    revalidateTag("sectors");
    revalidateTag("exhibitions");
    revalidateTag("conferences");
    revalidateTag("featured-exhibition");
    revalidateTag("featured-conference");
    revalidateTag("upcoming-exhibitions");
    revalidateTag("upcoming-conferences");
    revalidatePath(`/${locale}/admin/sectors`);
    revalidatePath(`/${locale}/admin/exhibitions`);
    revalidatePath(`/${locale}/admin/conferences`);
    revalidatePath(`/${locale}/exhibitions`);
    revalidatePath(`/${locale}/conferences`);
    revalidatePath("/[locale]/(site)", "page");

    return { success: true };
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      return { success: false, error: err.message };
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete sector",
    };
  }
}
