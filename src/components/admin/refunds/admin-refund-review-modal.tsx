"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  Mail,
  MapPin,
  RotateCcw,
  ShieldAlert,
  Ticket,
  User,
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
import { StatusBadge } from "@/components/admin/shared/status-badge";
import { toast } from "sonner";
import {
  fetchAdminRefundDetail,
  fetchAdminRefunds,
  approveAdminRefund,
  rejectAdminRefund,
} from "@/lib/refund-api";
import type { AdminRefundDetail, AdminRefund } from "@/lib/refund-types";

interface AdminRefundReviewModalProps {
  refundId: string | null;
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

export function AdminRefundReviewModal({
  refundId,
  open,
  onOpenChange,
  onSuccess,
}: AdminRefundReviewModalProps) {
  const [detail, setDetail] = useState<AdminRefundDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [userRefundHistory, setUserRefundHistory] = useState<AdminRefund[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Action states
  const [actionType, setActionType] = useState<"NONE" | "APPROVE" | "REJECT">("NONE");
  const [rejectionReason, setRejectionReason] = useState("");
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!open || !refundId) {
      setDetail(null);
      setUserRefundHistory([]);
      setActionType("NONE");
      setRejectionReason("");
      return;
    }

    setLoading(true);
    fetchAdminRefundDetail(refundId)
      .then(async (data) => {
        setDetail(data);
        if (data?.requestedBy?.email) {
          setHistoryLoading(true);
          try {
            const hist = await fetchAdminRefunds({
              search: data.requestedBy.email,
              limit: 20,
            });
            setUserRefundHistory(hist.data);
          } catch {
            // ignore
          } finally {
            setHistoryLoading(false);
          }
        }
      })
      .catch((err) => {
        toast.error(err.message || "Gagal memuat detail refund");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [open, refundId]);

  if (!open || !refundId) return null;

  // Check potential abuse: >= 3 refunds in last 6 months
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const recentRefundsCount = userRefundHistory.filter((r) => {
    try {
      return new Date(r.createdAt).getTime() >= sixMonthsAgo.getTime();
    } catch {
      return false;
    }
  }).length;

  const isFrequentRefunder = recentRefundsCount >= 3;

  const handleApprove = async () => {
    if (!detail) return;
    setProcessing(true);
    try {
      await approveAdminRefund(detail.id);
      toast.success("Refund berhasil disetujui!");
      onSuccess();
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err.message || "Gagal menyetujui refund.");
      fetchAdminRefundDetail(detail.id).then((updated) => {
        if (updated) setDetail(updated);
      });
      onSuccess();
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!detail) return;
    if (!rejectionReason.trim() || rejectionReason.trim().length < 3) {
      toast.error("Alasan penolakan wajib diisi (minimal 3 karakter).");
      return;
    }

    setProcessing(true);
    try {
      await rejectAdminRefund(detail.id, rejectionReason.trim());
      toast.success("Permintaan refund berhasil ditolak.");
      onSuccess();
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err.message || "Gagal menolak refund.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="w-full max-w-2xl max-h-[90vh] overflow-y-auto p-0 rounded-3xl border bg-card shadow-2xl">
        {/* Modal Header */}
        <div className="relative border-b p-6 sm:p-7">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <RotateCcw className="size-5" />
            </div>
            <div>
              <DialogTitle className="font-heading text-lg font-bold sm:text-xl">
                Peninjauan Pengajuan Refund
              </DialogTitle>
              <DialogDescription className="font-sans text-xs text-muted-foreground mt-0.5">
                ID Refund: <span className="font-mono">{refundId}</span>
              </DialogDescription>
            </div>
          </div>
          <DialogClose className="absolute right-6 top-6 rounded-xl p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
            <X className="size-5" />
          </DialogClose>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="size-8 animate-spin text-primary mb-3" />
            <p className="text-sm">Memuat detail refund...</p>
          </div>
        ) : !detail ? (
          <div className="p-10 text-center text-muted-foreground">
            <AlertCircle className="size-8 mx-auto mb-2 text-rose-500" />
            <p className="text-sm">Data refund tidak ditemukan.</p>
          </div>
        ) : (
          <div className="p-6 sm:p-7 space-y-6">
            {/* Status & Type Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border bg-muted/20">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-muted-foreground">Status:</span>
                <StatusBadge status={detail.status} />
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>Tipe:</span>
                <span className="font-medium text-foreground">
                  {detail.type === "EVENT_CANCELLATION" ? "Pembatalan Event" : "Permintaan Pembeli"}
                </span>
                <span>•</span>
                <span>Diajukan: {formatDate(detail.createdAt)}</span>
              </div>
            </div>

            {/* Potential Abuse Warning Banner (>= 3 refunds in 6 months) */}
            {isFrequentRefunder && (
              <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="size-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-heading text-sm font-bold text-amber-800 dark:text-amber-200">
                      Peringatan Frekuensi Pengajuan (Potensi Penyalahgunaan)
                    </h4>
                    <p className="mt-1 font-sans text-xs text-amber-700/90 dark:text-amber-300/90 leading-relaxed">
                      Pengguna ini memiliki <strong>{recentRefundsCount} kali pengajuan refund</strong> dalam 6 bulan terakhir. Mohon periksa keabsahan alasan pengajuan dan periksa apakah ada indikasi spekulasi tiket sebelum mengambil keputusan.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Customer Information Card */}
            <div className="rounded-2xl border bg-card p-5 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-sans flex items-center gap-2">
                <User className="size-3.5" />
                <span>Informasi Pengaju</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-sans">
                <div>
                  <span className="text-muted-foreground block">Nama Lengkap</span>
                  <span className="font-semibold text-sm text-foreground">
                    {detail.requestedBy?.fullName || "-"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Email</span>
                  <span className="font-medium text-foreground flex items-center gap-1.5 mt-0.5">
                    <Mail className="size-3 text-muted-foreground" />
                    {detail.requestedBy?.email || "-"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">User ID</span>
                  <span className="font-mono text-muted-foreground">{detail.userId || detail.requestedBy?.id}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Riwayat Refund Terdaftar</span>
                  <span className="font-medium text-foreground">
                    {historyLoading ? "Memeriksa..." : `${userRefundHistory.length} total pengajuan`}
                  </span>
                </div>
              </div>
            </div>

            {/* Event & Order Details */}
            <div className="rounded-2xl border bg-card p-5 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-sans flex items-center gap-2">
                <Ticket className="size-3.5" />
                <span>Event & Transaksi</span>
              </h4>

              <div className="flex items-start gap-3 pt-1">
                {(detail.event?.coverImageUrl || detail.event?.posterUrl) ? (
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-xl border">
                    <Image
                      src={detail.event.coverImageUrl || detail.event.posterUrl!}
                      alt={detail.event.title}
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
                  <h5 className="font-heading text-sm font-bold text-foreground">
                    {detail.event?.title || "Event"}
                  </h5>
                  {detail.event?.startDatetime && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-1">
                      <Calendar className="size-3.5" />
                      <span>{formatDate(detail.event.startDatetime)}</span>
                    </p>
                  )}
                  {detail.event?.location && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                      <MapPin className="size-3.5" />
                      <span>{detail.event.location}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="border-t pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-muted-foreground block">Nomor Order / Transaksi</span>
                  <span className="font-mono font-medium text-foreground">
                    {detail.order?.orderNumber || detail.orderId}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Status Pembayaran Tiket</span>
                  <span className="font-semibold text-emerald-600">
                    {detail.order?.paymentStatus || "PAID"}
                  </span>
                </div>
              </div>

              {/* Order Items breakdown if present */}
              {detail.order?.orderItems && detail.order.orderItems.length > 0 && (
                <div className="border-t pt-3">
                  <span className="text-muted-foreground text-xs block mb-2">Item Pembelian:</span>
                  <div className="space-y-1.5 text-xs">
                    {detail.order.orderItems.map((item) => (
                      <div key={item.id} className="flex justify-between py-1 bg-muted/20 px-3 rounded-lg">
                        <span>
                          {item.ticketType?.name || "Tiket"} x {item.quantity}
                        </span>
                        <span className="font-medium">
                          {formatIDR(item.subtotal ?? (Number(item.price) * item.quantity))}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Financial Calculation Breakdown */}
            <div className="rounded-2xl border bg-muted/20 p-5 space-y-3">
              <h4 className="font-sans text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Rincian Perhitungan Refund
              </h4>
              <div className="space-y-2 text-xs font-sans">
                <div className="flex justify-between py-1">
                  <span className="text-muted-foreground">Nominal Tiket yang Direfund</span>
                  <span className="font-medium">{formatIDR(detail.originalAmount || detail.amount)}</span>
                </div>
                <div className="flex justify-between py-1 text-rose-500">
                  <span>Potongan Biaya Layanan Platform (5%)</span>
                  <span className="font-medium">- {formatIDR(detail.deductionAmount || detail.deduction || 0)}</span>
                </div>
                <div className="border-t pt-2.5 flex justify-between items-baseline">
                  <span className="font-semibold text-sm">Nominal Bersih yang Diterima Customer</span>
                  <span className="font-heading text-base font-bold text-primary">
                    {formatIDR(detail.amount || detail.finalAmount || 0)}
                  </span>
                </div>
              </div>
            </div>

            {/* Customer Reason */}
            <div className="space-y-1.5">
              <h4 className="font-sans text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Alasan Pengajuan Customer
              </h4>
              <div className="p-4 rounded-2xl border bg-card text-xs font-sans leading-relaxed whitespace-pre-wrap">
                {detail.reason || "-"}
              </div>
            </div>

            {/* Rejection Reason if already REJECTED */}
            {detail.status === "REJECTED" && (
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="size-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-semibold text-xs text-rose-700 dark:text-rose-300">
                      Alasan Penolakan Oleh Admin
                    </h5>
                    <p className="mt-1 text-xs text-rose-600/90 dark:text-rose-400/90 font-sans">
                      {detail.adminReason || detail.rejectionReason || "Tidak ada catatan alasan penolakan."}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Failure Reason if FAILED + Retry */}
            {detail.status === "FAILED" && (
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <AlertCircle className="size-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-semibold text-xs text-rose-700 dark:text-rose-300">
                      Refund Gagal Diproses oleh Payment Gateway
                    </h5>
                    <p className="mt-1 text-xs text-rose-600/90 dark:text-rose-400/90 font-sans">
                      {detail.failureReason || "Terjadi kesalahan pada gateway pembayaran (Xendit)."}
                    </p>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button
                    size="sm"
                    onClick={handleApprove}
                    disabled={processing}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-1.5 text-xs"
                  >
                    {processing ? <Loader2 className="size-3.5 animate-spin" /> : <RotateCcw className="size-3.5" />}
                    <span>Coba Proses Ulang Refund</span>
                  </Button>
                </div>
              </div>
            )}

            {/* Approval / Rejection Interaction Area */}
            {detail.status === "PENDING_APPROVAL" && (
              <div className="rounded-2xl border bg-card p-5 space-y-4">
                <h4 className="font-sans text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Tindakan Peninjauan
                </h4>

                {actionType === "NONE" && (
                  <div className="flex flex-col sm:flex-row items-center gap-3">
                    <Button
                      onClick={() => setActionType("APPROVE")}
                      className="w-full sm:flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-2"
                    >
                      <CheckCircle2 className="size-4" />
                      <span>Setujui Pengajuan Refund</span>
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setActionType("REJECT")}
                      className="w-full sm:flex-1 rounded-xl border-rose-500/30 text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 font-semibold gap-2"
                    >
                      <ShieldAlert className="size-4" />
                      <span>Tolak Pengajuan Refund</span>
                    </Button>
                  </div>
                )}

                {/* Approve Confirmation Form */}
                {actionType === "APPROVE" && (
                  <div className="space-y-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
                    <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 text-sm font-semibold">
                      <CheckCircle2 className="size-4" />
                      <span>Konfirmasi Persetujuan Refund</span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Menyetujui pengajuan ini akan mengubah status refund menjadi disetujui, menambahkan nominal bersih sebesar <strong>{formatIDR(detail.amount || detail.finalAmount || 0)}</strong> ke Saldo Refund pengguna, dan membatalkan tiket terkait.
                    </p>
                    <div className="flex items-center justify-end gap-2 pt-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setActionType("NONE")}
                        disabled={processing}
                        className="rounded-xl"
                      >
                        Batal
                      </Button>
                      <Button
                        size="sm"
                        onClick={handleApprove}
                        disabled={processing}
                        className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-1.5"
                      >
                        {processing ? <Loader2 className="size-3.5 animate-spin" /> : null}
                        <span>Ya, Setujui Refund</span>
                      </Button>
                    </div>
                  </div>
                )}

                {/* Reject Confirmation Form */}
                {actionType === "REJECT" && (
                  <div className="space-y-3 rounded-xl border border-rose-500/30 bg-rose-500/5 p-4">
                    <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 text-sm font-semibold">
                      <ShieldAlert className="size-4" />
                      <span>Konfirmasi Penolakan Refund</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Tuliskan alasan penolakan secara jelas. Alasan ini akan ditampilkan secara langsung kepada customer pada halaman detail transaksi dan pusat refund mereka.
                    </p>
                    <textarea
                      placeholder="Contoh: Pengajuan melebihi batas waktu 24 jam sebelum acara dimulai sesuai syarat dan ketentuan."
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      rows={3}
                      className="w-full rounded-2xl border border-input bg-background p-3 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setActionType("NONE")}
                        disabled={processing}
                        className="rounded-xl"
                      >
                        Batal
                      </Button>
                      <Button
                        size="sm"
                        onClick={handleReject}
                        disabled={processing || rejectionReason.trim().length < 3}
                        className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold gap-1.5"
                      >
                        {processing ? <Loader2 className="size-3.5 animate-spin" /> : null}
                        <span>Tolak Pengajuan</span>
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Modal Footer */}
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
