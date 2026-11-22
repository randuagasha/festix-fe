import { Suspense } from "react";
import { AdminRefundsContent } from "@/components/admin/refunds/admin-refunds-content";

export default function AdminRefundsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="h-10 w-48 rounded-xl bg-muted animate-pulse" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="h-28 rounded-3xl bg-muted animate-pulse" />
            <div className="h-28 rounded-3xl bg-muted animate-pulse" />
            <div className="h-28 rounded-3xl bg-muted animate-pulse" />
            <div className="h-28 rounded-3xl bg-muted animate-pulse" />
          </div>
          <div className="h-96 rounded-3xl bg-muted animate-pulse" />
        </div>
      }
    >
      <AdminRefundsContent />
    </Suspense>
  );
}
