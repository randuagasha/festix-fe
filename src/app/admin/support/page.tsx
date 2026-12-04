import { Suspense } from "react";
import { AdminSupportInbox } from "@/components/admin/support/admin-support-inbox";

export default function AdminSupportPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="h-10 w-48 animate-pulse rounded-xl bg-muted" />
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-5">
            <div className="h-20 animate-pulse rounded-2xl bg-muted" />
            <div className="h-20 animate-pulse rounded-2xl bg-muted" />
            <div className="h-20 animate-pulse rounded-2xl bg-muted" />
            <div className="h-20 animate-pulse rounded-2xl bg-muted" />
            <div className="h-20 animate-pulse rounded-2xl bg-muted" />
          </div>
          <div className="h-80 animate-pulse rounded-2xl bg-muted" />
        </div>
      }
    >
      <AdminSupportInbox />
    </Suspense>
  );
}
