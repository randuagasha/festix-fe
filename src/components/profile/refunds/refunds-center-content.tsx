"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import Cookies from "js-cookie";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  History,
  Info,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Ticket,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  fetchCustomerRefunds,
  getSimulatedWithdrawals,
  calculateRefundBalance,
} from "@/lib/refund-api";
import type { CustomerRefund, RefundStatus, SimulatedWithdrawal } from "@/lib/refund-types";
import { RefundDetailModal } from "./refund-detail-modal";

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

export function RefundsCenterContent() {
  const [refunds, setRefunds] = useState<CustomerRefund[]>([]);
  const [withdrawals, setWithdrawals] = useState<SimulatedWithdrawal[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"refunds" | "withdrawals">("refunds");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selectedRefund, setSelectedRefund] = useState<CustomerRefund | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  // Read current user ID if stored
  const [userId, setUserId] = useState<string>("user");

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetchCustomerRefunds({ page: 1, limit: 100 });
      setRefunds(res.data);
      if (res.data.length > 0) {
        const uId = res.data[0].requestedById || res.data[0].userId;
        if (uId) setUserId(uId);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    // Load withdrawals from local simulation
    const items = getSimulatedWithdrawals(userId);
    setWithdrawals(items);
  }, [userId]);

  const balance = calculateRefundBalance(refunds, withdrawals);

  const pendingCount = refunds.filter(
    (r) => r.status === "PENDING_APPROVAL" || r.status === "PENDING" || r.status === "PROCESSING" || r.status === "APPROVED"
  ).length;

  const filteredRefunds = refunds.filter((r) => {
    if (statusFilter === "ALL") return true;
    if (statusFilter === "PENDING") {
      return (
        r.status === "PENDING_APPROVAL" ||
        r.status === "PENDING" ||
        r.status === "PROCESSING" ||
        r.status === "APPROVED"
      );
    }
    if (statusFilter === "SUCCEEDED") return r.status === "SUCCEEDED";
    if (statusFilter === "REJECTED") return r.status === "REJECTED" || r.status === "FAILED";
    return true;
  });

  return (
    <div className="min-h-screen bg-background pb-16 pt-8 font-sans">
      <div className="container mx-auto max-w-5xl px-4 sm:px-6">
        {/* Navigation & Breadcrumb */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/profile"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            <span>Kembali ke Pengaturan Profil</span>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            onClick={loadData}
            disabled={loading}
            className="rounded-xl gap-2 text-xs"
          >
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            Perbarui
          </Button>
        </div>

        {/* Page Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <RotateCcw className="size-6" />
            </div>
            <div>
              <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
                Pusat Refund & Saldo
              </h1>
              <p className="mt-1 font-sans text-sm text-muted-foreground">
                Kelola saldo pengembalian dana tiket, pantau riwayat pengajuan, dan lakukan penarikan saldo.
              </p>
            </div>
          </div>
        </div>

        {/* Summary Balance Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          {/* Main Available Balance Card */}
          <div className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-5 sm:p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Saldo Tersedia
              </span>
              <div className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Wallet className="size-4" />
              </div>
            </div>
            <div className="mt-3">
              <span className="font-heading text-2xl sm:text-3xl font-extrabold text-foreground">
                {formatIDR(balance.availableBalance)}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Dana bersih dari refund berhasil yang dapat ditarik
            </p>
            <div className="mt-4">
              {balance.availableBalance > 0 ? (
                <Link
                  href="/profile/refunds/withdraw"
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
                >
                  <ArrowDownLeft className="size-4" />
                  <span>Tarik Saldo</span>
                </Link>
              ) : (
                <Button
                  disabled
                  className="w-full rounded-2xl font-semibold gap-2 shadow-sm"
                >
                  <ArrowDownLeft className="size-4" />
                  <span>Tarik Saldo</span>
                </Button>
              )}
            </div>
          </div>

          {/* Succeeded Total Card */}
          <div className="rounded-3xl border bg-card p-5 sm:p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Total Refund Berhasil
              </span>
              <div className="flex size-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="size-4" />
              </div>
            </div>
            <div className="mt-3">
              <span className="font-heading text-xl sm:text-2xl font-bold text-foreground">
                {formatIDR(balance.totalRefunded)}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Total kumulatif dari seluruh tiket yang disetujui
            </p>
          </div>

          {/* Withdrawn Total Card */}
          <div className="rounded-3xl border bg-card p-5 sm:p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Total Ditarik (Simulasi)
              </span>
              <div className="flex size-8 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                <ArrowUpRight className="size-4" />
              </div>
            </div>
            <div className="mt-3">
              <span className="font-heading text-xl sm:text-2xl font-bold text-foreground">
                {formatIDR(balance.totalWithdrawn)}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {withdrawals.length} kali penarikan telah dilakukan
            </p>
          </div>

          {/* Pending Process Card */}
          <div className="rounded-3xl border bg-card p-5 sm:p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Sedang Diproses
              </span>
              <div className="flex size-8 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <Clock className="size-4" />
              </div>
            </div>
            <div className="mt-3">
              <span className="font-heading text-xl sm:text-2xl font-bold text-foreground">
                {pendingCount} Pengajuan
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Menunggu peninjauan admin / proses bank
            </p>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="mb-6 flex items-center justify-between border-b pb-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("refunds")}
              className={`rounded-2xl px-4 py-2 font-heading text-sm font-semibold transition-colors ${
                activeTab === "refunds"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              Riwayat Pengajuan ({refunds.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("withdrawals")}
              className={`rounded-2xl px-4 py-2 font-heading text-sm font-semibold transition-colors ${
                activeTab === "withdrawals"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              Riwayat Penarikan ({withdrawals.length})
            </button>
          </div>

          {activeTab === "refunds" && (
            <div className="flex items-center gap-1.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setStatusFilter("ALL")}
                className={`rounded-xl px-2.5 py-1 transition-colors ${
                  statusFilter === "ALL"
                    ? "bg-muted font-bold text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Semua
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("PENDING")}
                className={`rounded-xl px-2.5 py-1 transition-colors ${
                  statusFilter === "PENDING"
                    ? "bg-amber-500/15 font-bold text-amber-600 dark:text-amber-400"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Diproses
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("SUCCEEDED")}
                className={`rounded-xl px-2.5 py-1 transition-colors ${
                  statusFilter === "SUCCEEDED"
                    ? "bg-emerald-500/15 font-bold text-emerald-600 dark:text-emerald-400"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Selesai
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("REJECTED")}
                className={`rounded-xl px-2.5 py-1 transition-colors ${
                  statusFilter === "REJECTED"
                    ? "bg-rose-500/15 font-bold text-rose-600 dark:text-rose-400"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Ditolak
              </button>
            </div>
          )}
        </div>

        {/* Tab Content */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="size-8 animate-spin text-primary mb-3" />
            <p className="text-sm">Memuat data refund...</p>
          </div>
        ) : activeTab === "refunds" ? (
          <div>
            {filteredRefunds.length === 0 ? (
              <div className="rounded-3xl border border-dashed p-12 text-center">
                <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground mb-4">
                  <RotateCcw className="size-7" />
                </div>
                <h3 className="font-heading text-lg font-bold">Belum Ada Pengajuan Refund</h3>
                <p className="mt-1 font-sans text-sm text-muted-foreground max-w-md mx-auto">
                  Anda belum pernah mengajukan refund untuk tiket event Anda. Pengajuan refund dapat dilakukan melalui menu opsi pada transaksi Anda.
                </p>
                <div className="mt-6">
                  <Link
                    href="/customers/transactions"
                    className="inline-flex items-center justify-center rounded-2xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
                  >
                    Lihat Daftar Transaksi
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredRefunds.map((item) => {
                  const isRejected = item.status === "REJECTED";
                  const isSucceeded = item.status === "SUCCEEDED";
                  const isPending =
                    item.status === "PENDING_APPROVAL" ||
                    item.status === "PENDING" ||
                    item.status === "PROCESSING" ||
                    item.status === "APPROVED";

                  return (
                    <div
                      key={item.id}
                      className="group rounded-3xl border bg-card p-5 sm:p-6 transition-all hover:border-primary/40 hover:shadow-md"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        {/* Event & Basic Info */}
                        <div className="flex items-start gap-4">
                          {(item.event?.coverImageUrl || item.event?.posterUrl) ? (
                            <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl border">
                              <Image
                                src={item.event.coverImageUrl || item.event.posterUrl!}
                                alt={item.event.title}
                                fill
                                sizes="64px"
                                className="object-cover"
                              />
                            </div>
                          ) : (
                            <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                              <Ticket className="size-7" />
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                                  isSucceeded
                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                    : isRejected
                                    ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                                    : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                                }`}
                              >
                                {isSucceeded
                                  ? "Berhasil"
                                  : isRejected
                                  ? "Ditolak"
                                  : "Menunggu Persetujuan"}
                              </span>
                              <span className="font-mono text-xs text-muted-foreground">
                                #{item.id.slice(0, 8)}
                              </span>
                            </div>

                            <h3 className="font-heading text-base font-bold text-foreground mt-1 group-hover:text-primary transition-colors">
                              {item.event?.title || "Event Festix"}
                            </h3>

                            <p className="mt-1 text-xs text-muted-foreground flex items-center gap-1.5">
                              <Calendar className="size-3.5" />
                              <span>Diajukan pada {formatDate(item.createdAt)}</span>
                            </p>
                          </div>
                        </div>

                        {/* Amount & Action */}
                        <div className="flex items-center justify-between sm:flex-col sm:items-end gap-2 border-t pt-3 sm:border-0 sm:pt-0">
                          <div>
                            <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold block text-left sm:text-right">
                              Nominal Refund (Bersih)
                            </span>
                            <span className="font-heading text-lg font-bold text-foreground block text-left sm:text-right">
                              {formatIDR(item.amount)}
                            </span>
                            <span className="text-[11px] text-muted-foreground block text-left sm:text-right">
                              (Potongan 5%: {formatIDR(item.deductionAmount || item.deduction || 0)})
                            </span>
                          </div>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedRefund(item);
                              setDetailOpen(true);
                            }}
                            className="rounded-xl text-xs gap-1.5 font-medium"
                          >
                            <span>Lihat Rincian</span>
                            <ExternalLink className="size-3.5" />
                          </Button>
                        </div>
                      </div>

                      {/* Rejection notice banner if rejected */}
                      {isRejected && (item.adminReason || item.rejectionReason) && (
                        <div className="mt-4 rounded-2xl border border-rose-500/25 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                          <ShieldAlert className="size-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                          <div>
                            <span className="font-semibold">Alasan Penolakan: </span>
                            <span>{item.adminReason || item.rejectionReason}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Withdrawals Tab */
          <div>
            <div className="mb-4 rounded-2xl border border-blue-500/20 bg-blue-500/5 p-4 text-xs text-muted-foreground flex items-start gap-3">
              <Info className="size-4 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-foreground">Catatan Penarikan Saldo</p>
                <p className="mt-0.5 leading-relaxed">
                  Penarikan dana dari saldo refund diproses sebagai pencairan simulasi ke rekening bank atau dompet digital tujuan Anda.
                </p>
              </div>
            </div>

            {withdrawals.length === 0 ? (
              <div className="rounded-3xl border border-dashed p-12 text-center">
                <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground mb-4">
                  <Wallet className="size-7" />
                </div>
                <h3 className="font-heading text-lg font-bold">Belum Ada Riwayat Penarikan</h3>
                <p className="mt-1 font-sans text-sm text-muted-foreground max-w-md mx-auto">
                  Anda belum pernah melakukan penarikan saldo refund. Jika memiliki saldo tersedia, Anda dapat mencairkannya ke rekening Anda.
                </p>
                {balance.availableBalance > 0 && (
                  <div className="mt-6">
                    <Link
                      href="/profile/refunds/withdraw"
                      className="inline-flex items-center justify-center rounded-2xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
                    >
                      Tarik Saldo Sekarang
                    </Link>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {withdrawals.map((w) => (
                  <div
                    key={w.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border bg-card p-5 sm:p-6"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        <ArrowDownLeft className="size-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-heading text-base font-bold text-foreground">
                            {w.destinationName}
                          </span>
                          <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                            Berhasil Ditransfer
                          </span>
                        </div>
                        <p className="font-sans text-xs text-muted-foreground mt-0.5">
                          {w.accountNumber} a.n. <span className="font-medium text-foreground">{w.accountHolderName || w.accountHolder}</span>
                        </p>
                        <p className="font-mono text-[11px] text-muted-foreground mt-1">
                          ID: {w.id} • {formatDate(w.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="text-left sm:text-right border-t pt-3 sm:border-0 sm:pt-0">
                      <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold block">
                        Nominal Ditarik
                      </span>
                      <span className="font-heading text-lg font-bold text-foreground">
                        {formatIDR(w.amount)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Refund Detail Modal */}
      <RefundDetailModal
        refund={selectedRefund}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
    </div>
  );
}
