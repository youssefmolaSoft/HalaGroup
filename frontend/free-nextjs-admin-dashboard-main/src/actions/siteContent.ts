"use server";

import { revalidatePath, revalidateTag } from "next/cache";

export async function revalidateSiteHeroAction() {
  revalidateTag("site-hero");
  revalidatePath("/", "layout");
}
