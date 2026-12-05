import { apiFetch } from "./config";
import { PublicVisitorService } from "@/types/entities";

/**
 * Public Visitor Services Read Queries with ISR Caching and Tags
 */
export async function getPublicVisitorServices(
  locale: string = "ar"
): Promise<PublicVisitorService[]> {
  return apiFetch<PublicVisitorService[]>("/api/v1/visitor-services", {
    lang: locale,
    tags: ["visitor-services"],
    revalidate: 3600,
  });
}
