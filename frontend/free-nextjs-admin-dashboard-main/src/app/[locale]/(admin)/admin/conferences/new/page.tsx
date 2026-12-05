import { AdminEventFormClient } from "@/components/admin/events/AdminEventFormClient";
import { ExhibitionType } from "@/types/adminExhibitions";

export default function NewConferencePage() {
  return <AdminEventFormClient mode="create" eventType={ExhibitionType.Conference} />;
}
