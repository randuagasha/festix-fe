"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Info,
  Loader2,
  MapPin,
  RotateCcw,
  ShieldAlert,
  Ticket,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogPopup,
  DialogClose,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { fetchCustomerRefundDetail } from "@/lib/refund-api";
import type { CustomerRefund, CustomerRefundDetail, RefundStatus } from "@/lib/refund-types";

interface RefundDetailModalProps {
  refund: CustomerRefund | null;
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

function formatDate(dateStr?: string | null) {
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

function getStatusBadge(status: RefundStatus) {
  switch (status) {
    case "PENDING_APPROVAL":
    case "PENDING":
      return {
        label: "Menunggu Persetujuan",
        className: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
        icon: Clock,
      };
    case "APPROVED":
      return {
        label: "Disetujui Admin",
        className: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
        icon: CheckCircle2,
      };
    case "PROCESSING":
      return {
        label: "Sedang Diproses",
        className: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
        icon: Loader2,
      };
    case "SUCCEEDED":
      return {
        label: "Refund Berhasil",
        className: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
        icon: CheckCircle2,
      };
    case "REJECTED":
      return {
        label: "Ditolak",
        className: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
        icon: ShieldAlert,
      };
    case "FAILED":
      return {
        label: "Gagal",
        className: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
        icon: AlertCircle,
      };
    default:
      return {
        label: status,
        className: "bg-muted text-muted-foreground border-border",
        icon: Info,
      };
  }
}

export function RefundDetailModal({ refund, open, onOpenChange }: RefundDetailModalProps) {
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<CustomerRefundDetail | null>(null);

  useEffect(() => {
    if (!open || !refund) {
      setDetail(null);
      return;
    }

    setDetail(refund as CustomerRefundDetail);
    setLoading(true);

    fetchCustomerRefundDetail(refund.id)
      .then((data) => {
        if (data) setDetail(data);
      })
      .finally(() => setLoading(false));
  }, [open, refund]);

  if (!refund) return null;

  const currentRefund = detail || refund;
  const statusInfo = getStatusBadge(currentRefund.status);
  const StatusIcon = statusInfo.icon;
  const isRejected = currentRefund.status === "REJECTED";
  const isSucceeded = currentRefund.status === "SUCCEEDED";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="w-full max-w-xl max-h-[90vh] overflow-y-auto p-0 rounded-3xl border bg-card shadow-2xl">
        {/* Header */}
        <div className="relative border-b p-6 sm:p-7">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <RotateCcw className="size-5" />
            </div>
            <div>
              <DialogTitle className="font-heading text-lg font-bold sm:text-xl">
                Rincian Refund
              </DialogTitle>
              <DialogDescription className="font-sans text-xs text-muted-foreground mt-0.5">
                ID Refund: <span className="font-mono">{currentRefund.id}</span>
              </DialogDescription>
            </div>
          </div>
          <DialogClose className="absolute right-6 top-6 rounded-xl p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
            <X className="size-5" />
          </DialogClose>
        </div>

        <div className="p-6 sm:p-7 space-y-6">
          {/* Status Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border bg-muted/30">
            <div className="flex items-center gap-3">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${statusInfo.className}`}
              >
                <StatusIcon className="size-3.5" />
                {statusInfo.label}
              </span>
              <span className="text-xs text-muted-foreground font-sans">
                Tipe: <span className="font-medium text-foreground">{currentRefund.type === "EVENT_CANCELLATION" ? "Pembatalan Event" : "Permintaan Pembeli"}</span>
              </span>
            </div>
            <span className="text-xs text-muted-foreground font-sans">
              Diajukan: {formatDate(currentRefund.createdAt)}
            </span>
          </div>

          {/* Rejection Alert if Rejected */}
          {isRejected && (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4">
              <div className="flex items-start gap-3">
                <ShieldAlert className="size-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-sans text-sm font-semibold text-rose-700 dark:text-rose-300">
                    Permintaan Refund Ditolak oleh Admin
                  </h4>
                  <p className="font-sans text-xs text-rose-600/90 dark:text-rose-400/90">
                    Alasan:{" "}
                    <span className="font-medium text-foreground">
                      {currentRefund.adminReason || currentRefund.rejectionReason || "Tidak memenuhi ketentuan refund platform."}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Succeeded Banner */}
          {isSucceeded && (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-sans text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                    Dana Telah Masuk ke Saldo Refund
                  </h4>
                  <p className="font-sans text-xs text-emerald-600/90 dark:text-emerald-400/90">
                    Sebesar {formatIDR(currentRefund.amount)} telah ditambahkan ke Saldo Refund Anda dan siap ditarik melalui simulasi penarikan.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Event Preview */}
          {currentRefund.event && (
            <div className="rounded-2xl border bg-card p-4 space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground font-sans">
                Informasi Event
              </h4>
              <div className="flex items-center gap-3">
                {(currentRefund.event.coverImageUrl || currentRefund.event.posterUrl) ? (
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-xl border">
                    <Image
                      src={currentRefund.event.coverImageUrl || currentRefund.event.posterUrl!}
                      alt={currentRefund.event.title}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                    <Ticket className="size-6" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h5 className="font-heading text-sm font-bold truncate">
                    {currentRefund.event.title}
                  </h5>
                  {currentRefund.event.startDatetime && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
                      <Calendar className="size-3.5" />
                      <span>{formatDate(currentRefund.event.startDatetime)}</span>
                    </div>
                  )}
                  {(currentRefund.event.location || currentRefund.event.venue) && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                      <MapPin className="size-3.5" />
                      <span className="truncate">{currentRefund.event.location || currentRefund.event.venue}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Breakdown Perhitungan */}
          <div className="rounded-2xl border bg-muted/20 p-5 space-y-3">
            <h4 className="font-sans text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Rincian Pengembalian Dana
            </h4>
            <div className="space-y-2 text-xs font-sans">
              <div className="flex justify-between py-1">
                <span className="text-muted-foreground">Total Nilai Tiket Diajukan</span>
                <span className="font-medium">{formatIDR(currentRefund.originalAmount || currentRefund.amount)}</span>
              </div>
              <div className="flex justify-between py-1 text-rose-500">
                <span className="flex items-center gap-1">
                  Biaya Platform (5%)
                </span>
                <span className="font-medium">- {formatIDR(currentRefund.deductionAmount || currentRefund.deduction || 0)}</span>
              </div>
              <div className="border-t pt-2.5 flex justify-between items-baseline">
                <span className="font-semibold text-sm">Nominal Bersih Refund</span>
                <span className="font-heading text-base font-bold text-primary">
                  {formatIDR(currentRefund.amount)}
                </span>
              </div>
            </div>
          </div>

          {/* Customer Reason */}
          <div className="space-y-1.5">
            <h4 className="font-sans text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Alasan Pengajuan
            </h4>
            <div className="p-4 rounded-2xl border bg-card text-xs font-sans text-foreground/90 whitespace-pre-wrap leading-relaxed">
              {currentRefund.reason || "-"}
            </div>
          </div>

          {/* Issued Tickets / Order Items if available */}
          {detail?.order?.orderItems && detail.order.orderItems.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-sans text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Item Tiket Terkait
              </h4>
              <div className="divide-y rounded-2xl border bg-card overflow-hidden">
                {detail.order.orderItems.map((item) => (
                  <div key={item.id} className="p-3.5 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-medium">{item.ticketType?.name || "Tiket"}</span>
                      <p className="text-muted-foreground">Jumlah: {item.quantity}</p>
                    </div>
                    <span className="text-xs font-semibold">
                      {formatIDR(item.subtotal ?? (Number(item.price) * item.quantity))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Status Timeline */}
          <div className="space-y-2">
            <h4 className="font-sans text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Riwayat Status
            </h4>
            <div className="space-y-3 pl-2 border-l-2 border-muted">
              <div className="relative pl-4">
                <div className="absolute -left-[9px] top-1.5 size-3 rounded-full bg-primary" />
                <p className="text-xs font-semibold">Pengajuan Diterima</p>
                <p className="text-[11px] text-muted-foreground">{formatDate(currentRefund.createdAt)}</p>
              </div>
              {currentRefund.status !== "PENDING_APPROVAL" && currentRefund.status !== "PENDING" && (
                <div className="relative pl-4">
                  <div
                    className={`absolute -left-[9px] top-1.5 size-3 rounded-full ${
                      isRejected ? "bg-rose-500" : "bg-primary"
                    }`}
                  />
                  <p className="text-xs font-semibold">
                    {isRejected ? "Ditolak oleh Admin" : "Disetujui Admin / Diproses"}
                  </p>
                  <p className="text-[11px] text-muted-foreground">{formatDate(currentRefund.updatedAt)}</p>
                </div>
              )}
              {isSucceeded && (
                <div className="relative pl-4">
                  <div className="absolute -left-[9px] top-1.5 size-3 rounded-full bg-emerald-500" />
                  <p className="text-xs font-semibold text-emerald-600">Selesai (Saldo Masuk)</p>
                  <p className="text-[11px] text-muted-foreground">{formatDate(currentRefund.updatedAt)}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t p-4 sm:p-5 flex justify-end">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-xl px-5"
          >
            Tutup
          </Button>
        </div>
      </DialogPopup>
    </Dialog>
  );
}
