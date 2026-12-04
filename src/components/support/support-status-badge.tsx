import {
  CheckCircle2,
  CircleDot,
  Clock,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import type { SupportTicketStatus } from "@/lib/support-types";

const STATUS_STYLES: Record<
  SupportTicketStatus,
  { label: string; className: string; icon: typeof CircleDot }
> = {
  OPEN: {
    label: "Open",
    className:
      "border-primary/25 bg-primary/10 text-primary",
    icon: CircleDot,
  },
  IN_PROGRESS: {
    label: "In Progress",
    className:
      "border-amber-500/30 bg-amber-500/12 text-amber-700 dark:text-amber-400",
    icon: Clock,
  },
  RESOLVED: {
    label: "Resolved",
    className:
      "border-border bg-muted text-muted-foreground",
    icon: CheckCircle2,
  },
  SPAM: {
    label: "Spam",
    className:
      "border-amber-500/35 bg-amber-500/15 text-amber-800 dark:text-amber-300",
    icon: ShieldAlert,
  },
  TRASHED: {
    label: "Trashed",
    className:
      "border-destructive/30 bg-destructive/10 text-destructive",
    icon: Trash2,
  },
};

export function SupportStatusBadge({
  status,
  className = "",
}: {
  status: SupportTicketStatus;
  className?: string;
}) {
  const config = STATUS_STYLES[status] ?? STATUS_STYLES.OPEN;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-sans text-[11px] font-semibold ${config.className} ${className}`.trim()}
    >
      <Icon className="size-3 shrink-0" />
      {config.label}
    </span>
  );
}
