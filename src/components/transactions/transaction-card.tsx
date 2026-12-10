"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Calendar,
  Clock,
  Ticket,
  Receipt,
  CheckCircle2,
  Clock3,
  AlertCircle,
  XCircle,
  ExternalLink,
  ChevronRight,
  Eye,
  RotateCcw,
  MoreVertical,
  HelpCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { CustomerTransaction } from "./transactions-types";
import type { CustomerRefund } from "@/lib/refund-types";
import {
  PaymentCountdown,
  parseExpiresAt,
  useNowTick,
} from "./payment-countdown";

interface TransactionCardProps {
  transaction: CustomerTransaction;
  onViewDetails: (tx: CustomerTransaction) => void;
  onRequestRefund?: (tx: CustomerTransaction) => void;
  onExpired?: () => void;
  refund?: CustomerRefund | null;
  hasTickets?: boolean;
}

function formatIDR(amount: number | string): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(num) || num === 0) return "Gratis";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

function formatDate(dateString: string) {
  try {
    const d = new Date(dateString);
    if (Number.isNaN(d.getTime())) return "Tanggal tidak valid";
    return (
      new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(d) + " WIB"
    );
  } catch {
    return dateString;
  }
}

export function TransactionCard({
  transaction,
  onViewDetails,
  onRequestRefund,
  onExpired,
  refund,
  hasTickets = false,
}: TransactionCardProps) {
  const firstItem = transaction.orderItems[0];
  const event = firstItem?.ticketType?.event;

  const totalTickets = transaction.orderItems.reduce(
    (acc, item) => acc + item.quantity,
    0
  );

  const expiresAtMs = parseExpiresAt(transaction.expiresAt);
  const nowTick = useNowTick(
    transaction.paymentStatus === "PENDING" && expiresAtMs !== null
  );

  const isExpired =
    transaction.paymentStatus === "EXPIRED" ||
    (transaction.paymentStatus === "PENDING" &&
      expiresAtMs !== null &&
      nowTick > 0 &&
      expiresAtMs <= nowTick);

  const effectiveStatus = isExpired ? "EXPIRED" : transaction.paymentStatus;
  const canContinuePayment =
    transaction.paymentStatus === "PENDING" &&
    !isExpired &&
    Boolean(transaction.paymentUrl);

  // Refund Eligibility Calculation
  const now = Date.now();
  const eventStartTime = event?.startDatetime
    ? new Date(event.startDatetime).getTime()
    : 0;
  const refundDeadline = eventStartTime - 24 * 60 * 60 * 1000;

  const isPaid = transaction.paymentStatus === "PAID";
  const isRefundableEvent = Boolean(event?.isRefundable);
  const isEventNotStarted = eventStartTime > now;
  const isWithinDeadline = now <= refundDeadline;
  const hasExistingRefund = Boolean(refund);

  let refundIneligibleReason: string | null = null;
  if (!isPaid) {
    refundIneligibleReason = "Hanya pesanan lunas yang dapat diajukan refund.";
  } else if (hasExistingRefund) {
    refundIneligibleReason = "Permintaan refund untuk pesanan ini sudah terdaftar.";
  } else if (!isRefundableEvent) {
    refundIneligibleReason = "Event ini tidak mendukung pengembalian dana (non-refundable).";
  } else if (!isEventNotStarted) {
    refundIneligibleReason = "Event telah berlangsung atau telah selesai.";
  } else if (!isWithinDeadline) {
    refundIneligibleReason =
      "Batas waktu refund telah berakhir (maksimal 24 jam sebelum acara dimulai).";
  }

  const isRefundEligible = isPaid && !refundIneligibleReason;

  return (
    <div className="group relative flex flex-col md:flex-row items-stretch justify-between rounded-2xl border border-border/80 bg-card p-4 sm:p-5 transition-all duration-200 hover:border-primary/40 hover:shadow-sm">
      <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 flex-1 min-w-0">
        {/* Event Thumbnail */}
        {event?.coverImageUrl ? (
          <div className="relative h-32 sm:h-28 sm:w-36 rounded-xl overflow-hidden shrink-0 border border-border/50 bg-muted">
            <Image
              src={event.coverImageUrl}
              alt={event.title}
              fill
              sizes="(max-width: 640px) 100vw, 144px"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>
        ) : (
          <div className="flex h-32 sm:h-28 sm:w-36 rounded-xl bg-primary/10 items-center justify-center shrink-0 border border-primary/20">
            <Ticket className="size-8 text-primary" />
          </div>
        )}

        {/* Transaction Content */}
        <div className="flex flex-col justify-between flex-1 min-w-0 py-0.5">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="font-mono text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                <Receipt className="size-3 text-muted-foreground/70" />
                #{transaction.orderNumber}
              </span>
              <span className="text-[11px] text-muted-foreground/60">•</span>
              <span className="text-[11px] text-muted-foreground">
                {formatDate(transaction.createdAt)}
              </span>
            </div>

            <h3 className="font-heading text-base font-bold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
              {event?.title || "Pesanan Tiket"}
            </h3>

            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Ticket className="size-3.5 text-primary" />
                {totalTickets} Tiket ({transaction.orderItems.map((i) => i.ticketType?.name).filter(Boolean).join(", ")})
              </span>
            </div>

            {transaction.paymentStatus === "PENDING" && (
              <div className="mt-2">
                <PaymentCountdown
                  expiresAt={transaction.expiresAt}
                  paymentStatus={transaction.paymentStatus}
                  onExpire={onExpired}
                />
              </div>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium block">
                Total Transaksi
              </span>
              <span className="font-heading text-sm sm:text-base font-bold text-foreground">
                {formatIDR(transaction.totalAmount)}
              </span>
            </div>

            {/* Display Refund Badge if Refund Request Exists */}
            {refund && (
              <div className="border-l border-border/70 pl-3">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium block">
                  Status Refund
                </span>
                {refund.status === "PENDING_APPROVAL" && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                    <Clock3 className="size-3.5" />
                    Menunggu Review Admin
                  </span>
                )}
                {refund.status === "APPROVED" && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600">
                    <CheckCircle2 className="size-3.5" />
                    Refund Disetujui
                  </span>
                )}
                {refund.status === "PROCESSING" && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-purple-600">
                    <RotateCcw className="size-3.5 animate-spin" />
                    Sedang Diproses Gateway
                  </span>
                )}
                {refund.status === "SUCCEEDED" && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                    <CheckCircle2 className="size-3.5" />
                    Dana Berhasil Dikembalikan ({formatIDR(refund.amount)})
                  </span>
                )}
                {refund.status === "REJECTED" && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-destructive">
                    <XCircle className="size-3.5" />
                    Refund Ditolak
                  </span>
                )}
                {refund.status === "FAILED" && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-destructive">
                    <AlertCircle className="size-3.5" />
                    Refund Gagal
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Rejection notice if refund was rejected */}
          {refund?.status === "REJECTED" && refund.adminReason && (
            <div className="mt-2.5 rounded-xl border border-destructive/20 bg-destructive/5 p-2 px-3 text-[11px] font-sans text-destructive">
              <strong>Alasan Penolakan:</strong> {refund.adminReason}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Status & Actions */}
      <div className="mt-4 md:mt-0 md:ml-6 flex flex-row md:flex-col items-center md:items-end justify-between md:justify-center gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-border/60 shrink-0">
        {/* Payment Status Badge */}
        <div>
          {effectiveStatus === "PAID" && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
              <CheckCircle2 className="size-3.5" />
              Lunas
            </span>
          )}
          {effectiveStatus === "PENDING" && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 border border-amber-500/20">
              <Clock3 className="size-3.5" />
              Menunggu Bayar
            </span>
          )}
          {effectiveStatus === "EXPIRED" && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-muted text-muted-foreground border border-border">
              <AlertCircle className="size-3.5" />
              Kadaluarsa
            </span>
          )}
          {effectiveStatus === "FAILED" && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-destructive/10 text-destructive border border-destructive/20">
              <XCircle className="size-3.5" />
              Gagal
            </span>
          )}
        </div>

        {/* Action Buttons & 3-Dot Menu */}
        <div className="flex items-center gap-2">
          {effectiveStatus === "PAID" && !refund?.status && (
            <Link href={`/customers/my-tickets?orderId=${transaction.id}`}>
              <Button
                size="sm"
                className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold rounded-xl h-8.5 px-3.5 gap-1.5 shadow-2xs"
              >
                <Ticket className="size-3.5" />
                Lihat Tiket
              </Button>
            </Link>
          )}

          {canContinuePayment && (
            <Button
              size="sm"
              onClick={() => {
                if (transaction.paymentUrl) {
                  window.open(transaction.paymentUrl, "_blank", "noopener,noreferrer");
                }
              }}
              className="bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold rounded-xl h-8.5 px-3.5 gap-1.5 shadow-2xs"
            >
              <ExternalLink className="size-3.5" />
              Bayar Sekarang
            </Button>
          )}

          <Button
            size="sm"
            variant="outline"
            onClick={() => onViewDetails(transaction)}
            className="text-xs font-medium rounded-xl h-8.5 px-3 border-border hover:bg-muted"
          >
            <Eye className="size-3.5" />
            <span className="hidden sm:inline">Detail</span>
          </Button>

          {/* 3-Dot Action Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger
              className="flex size-8.5 cursor-pointer items-center justify-center rounded-xl border border-border/60 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus:outline-none"
              aria-label="Pilihan aksi transaksi"
            >
              <MoreVertical className="size-4" />
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-56 rounded-xl p-1.5 font-sans">
              <DropdownMenuItem
                onClick={() => onViewDetails(transaction)}
                className="cursor-pointer gap-2 rounded-lg text-xs"
              >
                <Eye className="size-3.5 text-muted-foreground" />
                <span>Lihat Detail Transaksi</span>
              </DropdownMenuItem>

              <DropdownMenuSeparator className="my-1" />

              {/* Request Refund Action */}
              {isRefundEligible ? (
                <DropdownMenuItem
                  onClick={() => onRequestRefund?.(transaction)}
                  className="cursor-pointer gap-2 rounded-lg text-xs font-medium text-amber-600 focus:text-amber-700 focus:bg-amber-50"
                >
                  <RotateCcw className="size-3.5 text-amber-600" />
                  <span>Ajukan Refund</span>
                </DropdownMenuItem>
              ) : (
                <div className="px-2 py-2">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground/80 font-medium">
                    <RotateCcw className="size-3.5 text-muted-foreground/60" />
                    <span>Ajukan Refund (Tidak Tersedia)</span>
                  </div>
                  <p className="mt-1 text-[10px] leading-tight text-muted-foreground">
                    {refundIneligibleReason}
                  </p>
                </div>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}
