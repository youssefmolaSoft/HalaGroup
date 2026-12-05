import { apiFetch } from "./config";
import { ExhibitionType } from "@/types/adminExhibitions";
import { Sector } from "@/types/entities";

export interface PublicSectorsQueryOptions {
  type?: ExhibitionType;
  onlyWithEvents?: boolean;
}

/**
 * Public Sectors Read Queries with ISR Caching and Tags
 */
export async function getPublicSectors(
  locale: string = "ar",
  options?: PublicSectorsQueryOptions
): Promise<Sector[]> {
  const tags = ["sectors"];
  if (options?.type === ExhibitionType.Conference) {
    tags.push("conferences");
  } else if (options?.type === ExhibitionType.Exhibition) {
    tags.push("exhibitions");
  }

  return apiFetch<Sector[]>("/api/v1/sectors", {
    params: options
      ? {
          type: options.type,
          onlyWithEvents: options.onlyWithEvents,
        }
      : undefined,
    lang: locale,
    tags,
    revalidate: 3600,
  });
}

export async function getPublicSectorById(
  id: string,
  locale: string = "ar"
): Promise<Sector> {
  return apiFetch<Sector>(`/api/v1/sectors/${id}`, {
    lang: locale,
    tags: ["sectors", id],
    revalidate: 3600,
  });
}
