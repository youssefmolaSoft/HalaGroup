"use server";

import { revalidatePath, revalidateTag } from "next/cache";

export async function revalidateAboutPageAction() {
  revalidateTag("about-page");
  revalidatePath("/about", "page");
  revalidatePath("/ar/about", "page");
  revalidatePath("/en/about", "page");
  revalidatePath("/tr/about", "page");
  revalidatePath("/", "layout");
}
