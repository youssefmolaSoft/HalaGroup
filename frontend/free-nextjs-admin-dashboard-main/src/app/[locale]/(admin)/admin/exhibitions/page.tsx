import { AdminEventsListClient } from "@/components/admin/events/AdminEventsListClient";
import { ExhibitionType } from "@/types/adminExhibitions";

export default function AdminExhibitionsPage() {
  return <AdminEventsListClient eventType={ExhibitionType.Exhibition} />;
}
