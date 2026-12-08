"use client";

import { useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  MapPin,
  RotateCcw,
  Sparkles,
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
import { toast } from "sonner";
import { createCustomerRefund } from "@/lib/refund-api";
import type { CustomerTransaction } from "./transactions-types";

interface RefundRequestModalProps {
  transaction: CustomerTransaction | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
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

function formatEventDate(dateString?: string) {
  if (!dateString) return "-";
  try {
    const d = new Date(dateString);
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(d) + " WIB";
  } catch {
    return dateString;
  }
}

const REASON_PRESETS = [
  "Perubahan rencana mendadak",
  "Berhalangan hadir karena kesehatan",
  "Salah membeli kategori tiket",
  "Jadwal bentrok dengan acara lain",
];

export function RefundRequestModal({
  transaction,
  open,
  onOpenChange,
  onSuccess,
}: RefundRequestModalProps) {
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!transaction) return null;

  const firstItem = transaction.orderItems[0];
  const event = firstItem?.ticketType?.event;

  // Calculate 5% deduction
  const originalAmount = Number(transaction.totalAmount) || 0;
  const deductionAmount = Math.round(originalAmount * 0.05);
  const estimatedRefundAmount = Math.max(0, originalAmount - deductionAmount);

  // Refund deadline is 24 hours before event start
  const deadlineDate = event?.startDatetime
    ? new Date(new Date(event.startDatetime).getTime() - 24 * 60 * 60 * 1000)
    : null;

  const totalTickets = transaction.orderItems.reduce(
    (acc, item) => acc + item.quantity,
    0
  );

  const trimmedReason = reason.trim();
  const isValidReason = trimmedReason.length >= 10 && trimmedReason.length <= 500;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!transaction || !isValidReason || submitting) return;

    setSubmitting(true);
    setError(null);

    try {
      await createCustomerRefund({
        orderId: transaction.id,
        reason: trimmedReason,
      });

      toast.success("Pengajuan refund berhasil dikirim untuk ditinjau oleh Admin", {
        position: "top-center",
      });
      setReason("");
      onOpenChange(false);
      onSuccess();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal mengajukan refund";
      setError(msg);
      toast.error(msg, { position: "top-center" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="w-[94vw] max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl p-0 border-border bg-card">
        <div className="relative">
          <DialogClose className="absolute right-4 top-4 z-20 flex size-9 items-center justify-center rounded-full bg-background/80 backdrop-blur-sm border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
            <X className="size-4" />
          </DialogClose>

          <form onSubmit={handleSubmit} className="p-6 sm:p-7 space-y-6">
            {/* Header */}
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary">
                  <RotateCcw className="size-3.5" />
                  Pengajuan Pengembalian Dana
                </span>
                <span className="font-mono text-xs font-semibold text-muted-foreground">
                  #{transaction.orderNumber}
                </span>
              </div>
              <DialogTitle className="font-heading text-xl font-bold text-foreground">
                Ajukan Refund Tiket
              </DialogTitle>
              <DialogDescription className="font-sans text-xs text-muted-foreground mt-1">
                Isi alasan pengajuan refund Anda. Permintaan akan ditinjau secara teliti oleh admin Festix.
              </DialogDescription>
            </div>

            {/* Event Summary Card */}
            {event && (
              <div className="flex gap-4 p-3.5 rounded-2xl bg-secondary/30 border border-border/70">
                {event.coverImageUrl ? (
                  <div className="relative size-18 rounded-xl overflow-hidden shrink-0 border border-border/50">
                    <Image
                      src={event.coverImageUrl}
                      alt={event.title}
                      fill
                      sizes="72px"
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex size-18 rounded-xl bg-primary/10 items-center justify-center shrink-0 border border-primary/20">
                    <Ticket className="size-7 text-primary" />
                  </div>
                )}
                <div className="flex flex-col justify-center min-w-0 flex-1">
                  <h4 className="font-heading text-sm font-bold text-foreground line-clamp-1">
                    {event.title}
                  </h4>
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Calendar className="size-3.5 text-primary shrink-0" />
                    <span className="truncate">
                      {formatEventDate(event.startDatetime)}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Ticket className="size-3.5 text-primary shrink-0" />
                    <span className="truncate">
                      {totalTickets} Tiket ({transaction.orderItems.map((i) => i.ticketType?.name).join(", ")})
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Refund Transparency Breakdown */}
            <div className="rounded-2xl border border-border/70 bg-secondary/15 p-4 space-y-2.5 font-sans text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-foreground text-xs pb-1 border-b border-border/60">
                <Sparkles className="size-3.5 text-primary" />
                Rincian Estimasi Pengembalian Dana
              </div>

              <div className="flex justify-between text-muted-foreground">
                <span>Total Pembayaran Asli</span>
                <span className="font-medium text-foreground">
                  {formatIDR(originalAmount)}
                </span>
              </div>

              <div className="flex justify-between text-muted-foreground">
                <span className="flex items-center gap-1">
                  Potongan Platform (5%)
                  <Info className="size-3 text-muted-foreground/60" />
                </span>
                <span className="font-medium text-destructive">
                  - {formatIDR(deductionAmount)}
                </span>
              </div>

              <div className="border-t border-border/60 pt-2 flex justify-between items-center">
                <span className="font-semibold text-foreground text-sm">
                  Estimasi Dana Diterima
                </span>
                <span className="font-heading text-base font-bold text-emerald-600">
                  {formatIDR(estimatedRefundAmount)}
                </span>
              </div>

              {deadlineDate && (
                <div className="mt-2 pt-2 border-t border-border/50 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Clock className="size-3 text-amber-500 shrink-0" />
                  <span>
                    Batas waktu pengajuan refund: <strong>{formatEventDate(deadlineDate.toISOString())}</strong> (24 jam sebelum acara).
                  </span>
                </div>
              )}
            </div>

            {/* Platform Deduction Notice */}
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-[11px] font-sans text-amber-700 dark:text-amber-400 space-y-1">
              <p className="font-semibold flex items-center gap-1">
                <AlertCircle className="size-3.5 shrink-0" />
                Ketentuan Pengembalian Dana:
              </p>
              <p className="leading-relaxed">
                Refund dikenakan potongan biaya platform sebesar 5%. Nilai pengembalian dana final akan dikonfirmasi dan diproses setelah permohonan disetujui oleh admin Festix.
              </p>
            </div>

            {/* Reason Textarea */}
            <div className="space-y-2">
              <label className="block font-sans text-xs font-semibold text-foreground">
                Alasan Pengajuan Refund <span className="text-destructive">*</span>
              </label>

              {/* Quick Preset Pills */}
              <div className="flex flex-wrap gap-1.5 pb-1">
                {REASON_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setReason(preset)}
                    className="text-[11px] px-2.5 py-1 rounded-lg border border-border/70 bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                maxLength={500}
                placeholder="Jelaskan secara singkat alasan Anda mengajukan pengembalian dana tiket ini (minimal 10 karakter)..."
                className="w-full rounded-xl border border-border bg-card p-3 font-sans text-xs text-foreground placeholder:text-muted-foreground/60 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all resize-none"
              />

              <div className="flex justify-between items-center text-[11px] font-sans text-muted-foreground">
                <span>Minimal 10 karakter</span>
                <span
                  className={
                    trimmedReason.length > 500
                      ? "text-destructive font-semibold"
                      : trimmedReason.length >= 10
                      ? "text-emerald-600"
                      : "text-muted-foreground"
                  }
                >
                  {trimmedReason.length} / 500 karakter
                </span>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
                {error}
              </div>
            )}

            {/* Form Actions */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                type="submit"
                disabled={!isValidReason || submitting}
                className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-xl h-10 gap-2 shadow-xs"
              >
                {submitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Mengirim Pengajuan...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-4" />
                    Kirim Permintaan Refund
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => onOpenChange(false)}
                className="rounded-xl h-10 font-medium border-border"
              >
                Batal
              </Button>
            </div>
          </form>
        </div>
      </DialogPopup>
    </Dialog>
  );
}
