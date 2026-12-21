"use server";

import { revalidatePath, revalidateTag } from "next/cache";

export async function revalidateSiteHeroAction() {
  revalidateTag("site-hero");
  revalidateTag("hero-exhibition");
  revalidateTag("featured-exhibition");
  revalidateTag("exhibitions");
  revalidatePath("/[locale]/(site)", "page");
  revalidatePath("/", "layout");
}
