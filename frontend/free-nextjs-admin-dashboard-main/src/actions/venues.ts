"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { apiFetch, ApiError } from "@/lib/api/config";
import { CreateVenuePayload, Venue } from "@/types/entities";
import { ActionResult } from "./exhibitions";

export async function createVenueAction(
  payload: CreateVenuePayload,
  locale: string = "ar",
  token?: string
): Promise<ActionResult<Venue>> {
  try {
    const data = await apiFetch<Venue>("/api/v1/admin/venues", {
      method: "POST",
      body: JSON.stringify(payload),
      lang: locale,
      token,
    });

    revalidateTag("venues");
    revalidateTag("exhibitions");
    revalidateTag("conferences");
    revalidateTag("featured-exhibition");
    revalidateTag("featured-conference");
    revalidateTag("upcoming-exhibitions");
    revalidateTag("upcoming-conferences");
    revalidatePath(`/${locale}/admin/venues`);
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
      error: err instanceof Error ? err.message : "Failed to create venue",
    };
  }
}

export async function updateVenueAction(
  id: string,
  payload: CreateVenuePayload,
  locale: string = "ar",
  token?: string
): Promise<ActionResult<Venue>> {
  try {
    const data = await apiFetch<Venue>(`/api/v1/admin/venues/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
      lang: locale,
      token,
    });

    revalidateTag("venues");
    revalidateTag("exhibitions");
    revalidateTag("conferences");
    revalidateTag("featured-exhibition");
    revalidateTag("featured-conference");
    revalidateTag("upcoming-exhibitions");
    revalidateTag("upcoming-conferences");
    revalidatePath(`/${locale}/admin/venues`);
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
      error: err instanceof Error ? err.message : "Failed to update venue",
    };
  }
}

export async function deleteVenueAction(
  id: string,
  locale: string = "ar",
  token?: string
): Promise<ActionResult<{ message?: string }>> {
  try {
    await apiFetch(`/api/v1/admin/venues/${id}`, {
      method: "DELETE",
      lang: locale,
      token,
    });

    revalidateTag("venues");
    revalidateTag("exhibitions");
    revalidateTag("conferences");
    revalidateTag("featured-exhibition");
    revalidateTag("featured-conference");
    revalidateTag("upcoming-exhibitions");
    revalidateTag("upcoming-conferences");
    revalidatePath(`/${locale}/admin/venues`);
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
      error: err instanceof Error ? err.message : "Failed to delete venue",
    };
  }
}
