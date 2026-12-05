import { AdminEventFormClient } from "@/components/admin/events/AdminEventFormClient";
import { ExhibitionType } from "@/types/adminExhibitions";

export default function NewExhibitionPage() {
  return <AdminEventFormClient mode="create" eventType={ExhibitionType.Exhibition} />;
}
