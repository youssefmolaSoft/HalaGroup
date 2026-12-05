"use server";

import { revalidatePath, revalidateTag } from "next/cache";

export async function revalidateServicePagesAction(slug?: string) {
  revalidateTag("service-pages");
  if (slug) {
    revalidateTag(`service-page-${slug.toLowerCase()}`);
  }
  revalidateTag("home-services");
  revalidateTag("home-sections");
  revalidatePath("/", "layout");
}
