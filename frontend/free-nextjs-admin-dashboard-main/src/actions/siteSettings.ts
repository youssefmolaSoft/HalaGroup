"use server";

import { revalidatePath, revalidateTag } from "next/cache";

export async function revalidateSiteSettingsAction() {
  revalidateTag("site-settings");
  revalidateTag("exhibitions");
  revalidateTag("featured-exhibition");
  revalidateTag("featured-exhibitions");
  revalidateTag("home-cta");
  revalidateTag("home-sections");
  revalidatePath("/", "layout");
}
