import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import type { RefundStatus } from "@/lib/refund-types";

export const REFUND_STATUS_CONFIG: Record<
  RefundStatus,
  {
    label: string;
    description: string;
    className: string;
    icon: typeof Clock;
  }
> = {
  PENDING: {
    label: "Requested",
    description: "Refund requested and queued for admin review. Not deducted from Net Revenue.",
    className:
      "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    icon: Clock,
  },
  PENDING_APPROVAL: {
    label: "Pending Approval",
    description: "Awaiting platform admin approval. Not deducted from Net Revenue.",
    className:
      "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    icon: Clock,
  },
  APPROVED: {
    label: "Approved",
    description: "Approved by platform admin and queued for gateway processing. Not yet finalized.",
    className:
      "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-400",
    icon: CheckCircle2,
  },
  PROCESSING: {
    label: "Processing",
    description: "Payment gateway payout is currently in progress. Deducted only once succeeded.",
    className:
      "border-indigo-500/25 bg-indigo-500/10 text-indigo-700 dark:text-indigo-400",
    icon: Loader2,
  },
  SUCCEEDED: {
    label: "Succeeded",
    description: "Refund completed and credited to customer. Deducted from realized Net Revenue.",
    className:
      "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    icon: CheckCircle2,
  },
  REJECTED: {
    label: "Rejected",
    description: "Declined by platform admin. No funds refunded and no revenue deduction.",
    className:
      "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400",
    icon: XCircle,
  },
  FAILED: {
    label: "Failed",
    description: "Gateway processing failed. No funds settled and no revenue deduction.",
    className:
      "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400",
    icon: AlertCircle,
  },
};

export function RefundStatusBadge({
  status,
  className = "",
}: {
  status: RefundStatus;
  className?: string;
}) {
  const config = REFUND_STATUS_CONFIG[status] ?? {
    label: status,
    description: "",
    className: "border-border bg-muted text-muted-foreground",
    icon: ShieldAlert,
  };
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-sans text-[11px] font-semibold whitespace-nowrap ${config.className} ${className}`.trim()}
    >
      <Icon
        className={`size-3 shrink-0 ${status === "PROCESSING" ? "animate-spin" : ""}`}
      />
      {config.label}
    </span>
  );
}
