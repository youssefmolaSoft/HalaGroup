import { use } from "react";
import { AdminEventDetailClient } from "@/components/admin/events/AdminEventDetailClient";
import { ExhibitionType } from "@/types/adminExhibitions";

export default function AdminConferenceDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { id } = use(params);
  return <AdminEventDetailClient id={id} eventType={ExhibitionType.Conference} />;
}
