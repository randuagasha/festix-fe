"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  MapPin,
  Receipt,
  RotateCcw,
  ShieldAlert,
  Ticket,
  User,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { fetchOrganizerRefundDetail } from "@/lib/refund-api";
import type {
  OrganizerRefund,
  OrganizerRefundDetail,
} from "@/lib/refund-types";
import {
  REFUND_STATUS_CONFIG,
  RefundStatusBadge,
} from "./refund-status-badge";

interface OrganizerRefundDetailDialogProps {
  refund: OrganizerRefund | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function formatIDR(amount: number | string): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(num) || num === 0) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return "-";
  try {
    return new Date(dateStr).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
}

export function OrganizerRefundDetailDialog({
  refund,
  open,
  onOpenChange,
}: OrganizerRefundDetailDialogProps) {
  const [detail, setDetail] = useState<OrganizerRefundDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !refund) return;

    let active = true;
    const refundId = refund.id;
    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
      fetchOrganizerRefundDetail(refundId)
        .then((res) => {
          if (active) setDetail(res);
        })
        .catch((err: unknown) => {
          if (active) {
            setError(
              err instanceof Error
                ? err.message
                : "Failed to load refund details",
            );
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [open, refund]);

  if (!open || !refund) return null;

  const matchedDetail = detail?.id === refund.id ? detail : null;
  const activeData = matchedDetail ?? refund;
  const statusMeta = REFUND_STATUS_CONFIG[activeData.status];
  const isSucceeded = activeData.status === "SUCCEEDED";
  const isCancellation = activeData.type === "EVENT_CANCELLATION";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border bg-card p-0 shadow-2xl">
        {/* Header */}
        <div className="relative border-b p-6 sm:p-7">
          <div className="flex items-start gap-3 pr-8">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <RotateCcw className="size-5" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="font-heading text-lg font-bold text-foreground sm:text-xl">
                Refund Activity Details
              </DialogTitle>
              <DialogDescription className="mt-0.5 font-sans text-xs text-muted-foreground">
                Ref ID:{" "}
                <span className="font-mono text-foreground">
                  {activeData.id}
                </span>
              </DialogDescription>
            </div>
          </div>

          <DialogClose
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Close refund detail"
                className="absolute right-5 top-5 rounded-xl text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </Button>
            }
          />
        </div>

        <div className="space-y-5 p-6 sm:p-7 font-sans">
          {/* Read-only Monitoring Notice */}
          <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>
              <strong className="font-semibold text-foreground">
                Monitoring Only:
              </strong>{" "}
              Refund review, approval, rejection, and payment gateway settlement
              are handled exclusively by Platform Admin.
            </span>
          </div>

          {/* Status & Lifecycle Explanation */}
          <div className="rounded-2xl border border-border bg-card p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <RefundStatusBadge status={activeData.status} />
                <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
                  {isCancellation
                    ? "Event Cancellation (100%)"
                    : "Customer Request (5% Fee)"}
                </span>
              </div>
              <span className="text-[11px] text-muted-foreground">
                Updated {formatDateTime(activeData.updatedAt)}
              </span>
            </div>

            {statusMeta && (
              <p className="text-xs leading-relaxed text-muted-foreground">
                {statusMeta.description}
              </p>
            )}
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-2xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-xs text-destructive">
              <AlertCircle className="size-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Customer, Order & Event Summary */}
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2">
            <div className="space-y-1">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <User className="size-3.5" />
                Customer
              </span>
              <p className="text-sm font-semibold text-foreground">
                {activeData.requestedBy.fullName}
              </p>
            </div>

            <div className="space-y-1">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <Receipt className="size-3.5" />
                Order Reference
              </span>
              <p className="font-mono text-sm font-semibold text-foreground">
                {activeData.order.orderNumber}
              </p>
            </div>

            <div className="space-y-1 sm:col-span-2 border-t border-border/60 pt-3">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <Ticket className="size-3.5" />
                Event
              </span>
              <p className="font-heading text-sm font-bold text-foreground">
                {activeData.event.title}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Calendar className="size-3.5 text-primary" />
                  {formatDateTime(activeData.event.startDatetime)}
                </span>
                {activeData.event.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3.5 text-primary" />
                    {activeData.event.location}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Financial Breakdown */}
          <div className="rounded-2xl border border-border bg-muted/20 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Refund Financial Breakdown
              </h4>
              <span
                className={`text-[11px] font-semibold ${
                  isSucceeded
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-muted-foreground"
                }`}
              >
                {isSucceeded
                  ? "Deducted from Net Revenue"
                  : "Not deducted from Net Revenue"}
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  Original Ticket Value (Event Subtotal)
                </span>
                <span className="font-medium text-foreground">
                  {formatIDR(activeData.originalAmount)}
                </span>
              </div>

              <div className="flex items-center justify-between text-muted-foreground">
                <span>
                  {isCancellation
                    ? "Platform Cancellation Deduction (0%)"
                    : "Customer Refund Deduction Fee (5%)"}
                </span>
                <span className="font-medium">
                  - {formatIDR(activeData.deductionAmount)}
                </span>
              </div>

              <div className="flex items-baseline justify-between border-t border-border/70 pt-2.5">
                <span className="font-semibold text-foreground">
                  Actual Refund Amount (Customer Payout)
                </span>
                <span className="font-heading text-base font-bold text-primary">
                  {formatIDR(activeData.amount)}
                </span>
              </div>
            </div>
          </div>

          {/* Reason & Admin Note */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Refund Reason
              </h4>
              <div className="rounded-2xl border border-border bg-card p-4 text-xs leading-relaxed text-foreground whitespace-pre-wrap">
                {activeData.reason || "-"}
              </div>
            </div>

            {activeData.status === "REJECTED" && activeData.adminReason && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-rose-500/25 bg-rose-500/8 p-4 text-xs">
                <ShieldAlert className="mt-0.5 size-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <div>
                  <p className="font-semibold text-rose-700 dark:text-rose-300">
                    Admin Rejection Note
                  </p>
                  <p className="mt-1 text-rose-700/90 dark:text-rose-300/90">
                    {activeData.adminReason}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Event-Scoped Tickets */}
          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-dashed py-6 text-xs text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-primary" />
              Loading order ticket items & timeline...
            </div>
          ) : (
            <>
              {matchedDetail && matchedDetail.order.orderItems.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Affected Tickets ({activeData.event.title})
                  </h4>
                  <div className="space-y-2">
                    {matchedDetail.order.orderItems.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-border bg-muted/20 p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between font-semibold text-foreground">
                          <span>
                            {item.ticketType.name} x {item.quantity}
                          </span>
                          <span>
                            {formatIDR(Number(item.price) * item.quantity)}
                          </span>
                        </div>
                        {item.issuedTickets.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {item.issuedTickets.map((t) => (
                              <span
                                key={t.id}
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] ${
                                  t.isRefunded
                                    ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                    : "border-border bg-card text-muted-foreground"
                                }`}
                              >
                                {t.ticketCode}
                                {t.isRefunded ? " · Refunded" : ""}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Stored Timeline */}
              {matchedDetail && matchedDetail.timeline.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Status Timeline
                  </h4>
                  <ol className="space-y-2.5 rounded-2xl border border-border bg-card p-4">
                    {matchedDetail.timeline.map((step, index) => (
                      <li key={`${step.key}-${index}`} className="flex items-start gap-3 text-xs">
                        <div className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                          {step.key === "SUCCEEDED" ? (
                            <CheckCircle2 className="size-3.5 text-emerald-600" />
                          ) : (
                            <Clock className="size-3" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-foreground">
                              {step.label}
                            </span>
                            <span className="text-[11px] text-muted-foreground">
                              {formatDateTime(step.timestamp)}
                            </span>
                          </div>
                          {step.note && (
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              Note: {step.note}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </>
          )}
        </div>
      </DialogPopup>
    </Dialog>
  );
}
