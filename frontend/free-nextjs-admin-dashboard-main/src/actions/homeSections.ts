"use server";

import { revalidatePath, revalidateTag } from "next/cache";

export async function revalidateHomeSectionTagAction(
  sectionTag: "home-services" | "home-testimonials" | "home-gallery" | "home-stats" | "home-cta"
) {
  revalidateTag(sectionTag);
  revalidateTag("home-sections");
  revalidatePath("/[locale]/(site)", "page");
}
