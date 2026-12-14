"use server";

import { revalidatePath, revalidateTag } from "next/cache";

export async function revalidateSiteSettingsAction() {
  revalidateTag("site-settings");
  revalidateTag("exhibitions");
  revalidateTag("conferences");
  revalidateTag("featured-exhibition");
  revalidateTag("featured-exhibitions");
  revalidateTag("featured-conference");
  revalidateTag("upcoming-exhibitions");
  revalidateTag("upcoming-conferences");
  revalidateTag("home-cta");
  revalidateTag("home-sections");
  revalidatePath("/", "layout");
  revalidatePath("/[locale]", "layout");
  revalidatePath("/[locale]/(site)", "layout");
  revalidatePath("/sitemap.xml");
}
