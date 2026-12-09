"use server";

import { revalidatePath, revalidateTag } from "next/cache";

export async function revalidateLegalPagesAction(slug?: string) {
  revalidateTag("legal-pages");
  if (slug) {
    revalidateTag(`legal-page-${slug.toLowerCase()}`);
  }
  revalidatePath("/", "layout");
  revalidatePath("/sitemap.xml");
}
