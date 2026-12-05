import { use } from "react";
import { AdminEventFormClient } from "@/components/admin/events/AdminEventFormClient";
import { ExhibitionType } from "@/types/adminExhibitions";

export default function EditExhibitionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return <AdminEventFormClient mode="edit" eventType={ExhibitionType.Exhibition} eventId={id} />;
}
