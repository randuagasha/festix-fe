import { use } from "react";
import { AdminSupportDetail } from "@/components/admin/support/admin-support-detail";

export default function AdminSupportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return <AdminSupportDetail ticketId={id} />;
}
