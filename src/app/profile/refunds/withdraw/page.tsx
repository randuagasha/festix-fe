import { Suspense } from "react";
import { HomeNavbar } from "@/components/home/home-navbar";
import { HomeFooter } from "@/components/home/home-footer";
import { WithdrawContent } from "@/components/profile/refunds/withdraw-content";

export default function ProfileWithdrawRefundPage() {
  return (
    <div className="min-h-svh bg-background flex flex-col justify-between">
      <div>
        <HomeNavbar />
        <Suspense
          fallback={
            <div className="container mx-auto max-w-2xl px-4 py-12 animate-pulse space-y-6">
              <div className="h-8 w-40 rounded-xl bg-muted" />
              <div className="h-32 rounded-3xl bg-muted" />
              <div className="h-64 rounded-3xl bg-muted" />
            </div>
          }
        >
          <WithdrawContent />
        </Suspense>
      </div>
      <HomeFooter />
    </div>
  );
}
