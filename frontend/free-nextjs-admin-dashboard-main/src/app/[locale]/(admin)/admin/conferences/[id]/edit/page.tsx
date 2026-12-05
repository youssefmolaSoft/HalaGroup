import { use } from "react";
import { AdminEventFormClient } from "@/components/admin/events/AdminEventFormClient";
import { ExhibitionType } from "@/types/adminExhibitions";

export default function EditConferencePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return <AdminEventFormClient mode="edit" eventType={ExhibitionType.Conference} eventId={id} />;
}
