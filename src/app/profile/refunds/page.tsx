import { Suspense } from "react";
import { HomeNavbar } from "@/components/home/home-navbar";
import { HomeFooter } from "@/components/home/home-footer";
import { RefundsCenterContent } from "@/components/profile/refunds/refunds-center-content";

export default function ProfileRefundsPage() {
  return (
    <div className="min-h-svh bg-background flex flex-col justify-between">
      <div>
        <HomeNavbar />
        <Suspense
          fallback={
            <div className="container mx-auto max-w-5xl px-4 py-12 animate-pulse space-y-6">
              <div className="h-8 w-48 rounded-xl bg-muted" />
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="h-28 rounded-2xl bg-muted" />
                <div className="h-28 rounded-2xl bg-muted" />
                <div className="h-28 rounded-2xl bg-muted" />
                <div className="h-28 rounded-2xl bg-muted" />
              </div>
            </div>
          }
        >
          <RefundsCenterContent />
        </Suspense>
      </div>
      <HomeFooter />
    </div>
  );
}
