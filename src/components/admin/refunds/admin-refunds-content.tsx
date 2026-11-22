"use client";

import { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import {
  AlertCircle,
  ArrowDownLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  Filter,
  Loader2,
  Percent,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  Ticket,
  Users,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/admin/shared/page-header";
import { SearchInput } from "@/components/admin/shared/search-input";
import { StatusBadge } from "@/components/admin/shared/status-badge";
import { PaginationControls } from "@/components/admin/shared/pagination-controls";
import { fetchAdminRefunds, type FetchAdminRefundsParams } from "@/lib/refund-api";
import type { AdminRefund, RefundStatus, RefundType } from "@/lib/refund-types";
import type { PaginationMeta } from "@/lib/admin-types";
import { AdminRefundReviewModal } from "./admin-refund-review-modal";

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

const statusFilters: { label: string; value: RefundStatus | "ALL" }[] = [
  { label: "Semua", value: "ALL" },
  { label: "Menunggu", value: "PENDING_APPROVAL" },
  { label: "Disetujui", value: "APPROVED" },
  { label: "Diproses", value: "PROCESSING" },
  { label: "Selesai", value: "SUCCEEDED" },
  { label: "Ditolak", value: "REJECTED" },
];

export function AdminRefundsContent() {
  const [refunds, setRefunds] = useState<AdminRefund[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
  });
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<RefundStatus | "ALL">("ALL");
  const [selectedType, setSelectedType] = useState<RefundType | "ALL">("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Global metrics across all refunds
  const [stats, setStats] = useState({
    totalRefunded: 0,
    pendingCount: 0,
    totalDeduction: 0,
    totalRequests: 0,
  });

  // Review modal state
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [activeReviewId, setActiveReviewId] = useState<string | null>(null);

  // Load paginated refunds
  const loadData = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const queryParams: FetchAdminRefundsParams = {
          page,
          limit: 10,
        };
        if (selectedStatus !== "ALL") queryParams.status = selectedStatus;
        if (selectedType !== "ALL") queryParams.type = selectedType;
        if (search.trim()) queryParams.search = search.trim();

        const response = await fetchAdminRefunds(queryParams);
        setRefunds(response.data);
        setMeta(response.meta);
      } catch (err: any) {
        setError(err.message || "Gagal memuat data refund.");
      } finally {
        setLoading(false);
      }
    },
    [selectedStatus, selectedType, search]
  );

  // Load global stats
  const loadStats = useCallback(async () => {
    try {
      // Fetch larger set to compute overall summaries
      const allRes = await fetchAdminRefunds({ limit: 100 });
      let refunded = 0;
      let pending = 0;
      let deduction = 0;

      allRes.data.forEach((r) => {
        if (r.status === "SUCCEEDED" || r.status === "APPROVED") {
          refunded += Number(r.amount || 0);
          deduction += Number(r.deductionAmount || r.deduction || 0);
        }
        if (r.status === "PENDING_APPROVAL" || r.status === "PENDING") {
          pending += 1;
        }
      });

      setStats({
        totalRefunded: refunded,
        pendingCount: pending,
        totalDeduction: deduction,
        totalRequests: allRes.meta.total,
      });
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadData(1);
  }, [loadData]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const handleOpenReview = (refundId: string) => {
    setActiveReviewId(refundId);
    setReviewModalOpen(true);
  };

  const handleReviewSuccess = () => {
    loadData(meta.page);
    loadStats();
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Page Header */}
      <PageHeader
        title="Refund Management"
        description="Kelola dan verifikasi pengajuan pengembalian dana tiket dari pengguna secara transparan."
      >
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            loadData(meta.page);
            loadStats();
          }}
          disabled={loading}
          className="rounded-xl gap-2 text-xs"
        >
          <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
          Perbarui
        </Button>
      </PageHeader>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Pending Review (Critical) */}
        <div className="rounded-3xl border bg-card p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Menunggu Review
            </span>
            <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Clock className="size-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="font-heading text-2xl font-bold text-foreground">
              {stats.pendingCount} Pengajuan
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Perlu ditinjau dan disetujui / ditolak admin
          </p>
        </div>

        {/* Total Succeeded Refund Value */}
        <div className="rounded-3xl border bg-card p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Dana Dikembalikan
            </span>
            <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="font-heading text-2xl font-bold text-foreground">
              {formatIDR(stats.totalRefunded)}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Total nominal bersih refund yang disetujui
          </p>
        </div>

        {/* Platform Deductions (5% Fee) */}
        <div className="rounded-3xl border bg-card p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Potongan Platform (5%)
            </span>
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Percent className="size-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="font-heading text-2xl font-bold text-foreground">
              {formatIDR(stats.totalDeduction)}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Biaya layanan platform dari refund disetujui
          </p>
        </div>

        {/* Total Requests */}
        <div className="rounded-3xl border bg-card p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Total Seluruh Pengajuan
            </span>
            <div className="flex size-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <RotateCcw className="size-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="font-heading text-2xl font-bold text-foreground">
              {stats.totalRequests} Kasus
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Kumulatif permintaan pembeli & pembatalan event
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-sm">
          <SearchInput
            placeholder="Cari ID refund, order, nama, atau email..."
            value={search}
            onChange={setSearch}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status buttons */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border bg-card p-1">
            {statusFilters.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setSelectedStatus(f.value)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                  selectedStatus === f.value
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Type selector */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value as any)}
            className="rounded-2xl border border-input bg-card px-3 py-1.5 text-xs font-medium focus:border-primary focus:outline-none"
          >
            <option value="ALL">Semua Tipe</option>
            <option value="CUSTOMER_REQUEST">Permintaan Pembeli</option>
            <option value="EVENT_CANCELLATION">Pembatalan Event</option>
          </select>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="rounded-2xl border border-destructive/20 bg-destructive/10 p-4 text-xs text-destructive flex items-center gap-2">
          <AlertCircle className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Table Card */}
      <div className="overflow-hidden rounded-3xl border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[140px] text-xs font-bold uppercase tracking-wider">
                ID & Tanggal
              </TableHead>
              <TableHead className="text-xs font-bold uppercase tracking-wider">
                Pengguna
              </TableHead>
              <TableHead className="text-xs font-bold uppercase tracking-wider">
                Event
              </TableHead>
              <TableHead className="text-xs font-bold uppercase tracking-wider">
                Nilai Tiket
              </TableHead>
              <TableHead className="text-xs font-bold uppercase tracking-wider">
                Potongan (5%)
              </TableHead>
              <TableHead className="text-xs font-bold uppercase tracking-wider">
                Nilai Bersih
              </TableHead>
              <TableHead className="text-xs font-bold uppercase tracking-wider">
                Tipe
              </TableHead>
              <TableHead className="text-xs font-bold uppercase tracking-wider">
                Status
              </TableHead>
              <TableHead className="text-right text-xs font-bold uppercase tracking-wider">
                Aksi
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell>
                    <Skeleton className="h-4 w-24 mb-1" />
                    <Skeleton className="h-3 w-16" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-28 mb-1" />
                    <Skeleton className="h-3 w-36" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-32" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-20" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-16" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-20" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-5 w-24 rounded-full" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-5 w-20 rounded-full" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Skeleton className="h-8 w-20 rounded-xl ml-auto" />
                  </TableCell>
                </TableRow>
              ))
            ) : refunds.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="h-48 text-center text-muted-foreground">
                  <div className="flex flex-col items-center justify-center">
                    <RotateCcw className="size-8 text-muted-foreground/60 mb-2" />
                    <p className="text-sm font-semibold">Tidak ada data refund ditemukan</p>
                    <p className="text-xs mt-1">Coba sesuaikan kata kunci pencarian atau filter status Anda.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              refunds.map((refund) => (
                <TableRow key={refund.id} className="hover:bg-muted/40 transition-colors">
                  {/* ID & Date */}
                  <TableCell className="font-sans">
                    <div className="font-mono text-xs font-semibold text-foreground">
                      #{refund.id.slice(0, 8)}
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      {formatDate(refund.createdAt)}
                    </div>
                  </TableCell>

                  {/* Customer */}
                  <TableCell>
                    <div className="font-semibold text-xs text-foreground">
                      {refund.requestedBy?.fullName || refund.user?.fullName || "Pengguna Festix"}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {refund.requestedBy?.email || refund.user?.email || "-"}
                    </div>
                  </TableCell>

                  {/* Event */}
                  <TableCell>
                    <div className="font-medium text-xs text-foreground max-w-[180px] truncate" title={refund.event?.title}>
                      {refund.event?.title || "Event"}
                    </div>
                    <div className="font-mono text-[10px] text-muted-foreground">
                      Order: #{refund.order?.orderNumber || refund.orderId.slice(0, 8)}
                    </div>
                  </TableCell>

                  {/* Amount */}
                  <TableCell className="text-xs font-medium">
                    {formatIDR(refund.originalAmount || refund.amount)}
                  </TableCell>

                  {/* Deduction */}
                  <TableCell className="text-xs text-rose-500 font-medium">
                    -{formatIDR(refund.deductionAmount || refund.deduction || 0)}
                  </TableCell>

                  {/* Final Amount */}
                  <TableCell className="text-xs font-bold text-primary">
                    {formatIDR(refund.amount)}
                  </TableCell>

                  {/* Type */}
                  <TableCell>
                    <span className="inline-block text-[11px] rounded-lg bg-muted px-2 py-0.5 font-medium text-muted-foreground">
                      {refund.type === "EVENT_CANCELLATION" ? "Batal Event" : "Permintaan"}
                    </span>
                  </TableCell>

                  {/* Status */}
                  <TableCell>
                    <StatusBadge status={refund.status} />
                  </TableCell>

                  {/* Action */}
                  <TableCell className="text-right">
                    <Button
                      variant={refund.status === "PENDING_APPROVAL" ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleOpenReview(refund.id)}
                      className="rounded-xl text-xs gap-1.5 font-medium"
                    >
                      <Eye className="size-3.5" />
                      <span>{refund.status === "PENDING_APPROVAL" ? "Tinjau" : "Detail"}</span>
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {/* Pagination */}
        <PaginationControls
          meta={meta}
          onPageChange={(page) => loadData(page)}
        />
      </div>

      {/* Review Modal */}
      <AdminRefundReviewModal
        refundId={activeReviewId}
        open={reviewModalOpen}
        onOpenChange={setReviewModalOpen}
        onSuccess={handleReviewSuccess}
      />
    </div>
  );
}
