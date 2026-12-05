import { AdminEventsListClient } from "@/components/admin/events/AdminEventsListClient";
import { ExhibitionType } from "@/types/adminExhibitions";

export default function AdminConferencesPage() {
  return <AdminEventsListClient eventType={ExhibitionType.Conference} />;
}
