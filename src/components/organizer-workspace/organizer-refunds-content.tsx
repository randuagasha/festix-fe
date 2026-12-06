"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock,
  Eye,
  Info,
  RefreshCw,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SearchInput } from "@/components/admin/shared/search-input";
import { PaginationControls } from "@/components/admin/shared/pagination-controls";
import { organizerFetch, type OrganizerEvent } from "@/lib/organizer-api";
import {
  fetchOrganizerRefundStats,
  fetchOrganizerRefunds,
  type FetchOrganizerRefundsParams,
} from "@/lib/refund-api";
import type {
  OrganizerRefund,
  OrganizerRefundStats,
  RefundStatus,
  RefundType,
} from "@/lib/refund-types";
import type { PaginationMeta } from "@/lib/admin-types";
import { RefundStatusBadge } from "./refund-status-badge";
import { OrganizerRefundDetailDialog } from "./organizer-refund-detail-dialog";

function formatIDR(amount: number | string): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(num) || num === 0) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

function formatDate(dateStr?: string | null): string {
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

const STATUS_FILTERS: { label: string; value: RefundStatus | "ALL" }[] = [
  { label: "All", value: "ALL" },
  { label: "Pending Approval", value: "PENDING_APPROVAL" },
  { label: "Approved", value: "APPROVED" },
  { label: "Processing", value: "PROCESSING" },
  { label: "Succeeded", value: "SUCCEEDED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Failed", value: "FAILED" },
];

export function OrganizerRefundsContent() {
  const [refunds, setRefunds] = useState<OrganizerRefund[]>([]);
  const [stats, setStats] = useState<OrganizerRefundStats>({
    totalRequests: 0,
    pendingCount: 0,
    pendingApprovalCount: 0,
    approvedCount: 0,
    processingCount: 0,
    succeededCount: 0,
    rejectedCount: 0,
    failedCount: 0,
    rejectedOrFailedCount: 0,
    successfulRefundedAmount: 0,
    successfulOriginalAmount: 0,
    successfulDeductionAmount: 0,
    pendingRefundAmount: 0,
  });
  const [events, setEvents] = useState<OrganizerEvent[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
  });

  const [selectedStatus, setSelectedStatus] = useState<RefundStatus | "ALL">(
    "ALL",
  );
  const [selectedType, setSelectedType] = useState<RefundType | "ALL">("ALL");
  const [selectedEventId, setSelectedEventId] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [detailOpen, setDetailOpen] = useState(false);
  const [activeRefund, setActiveRefund] = useState<OrganizerRefund | null>(
    null,
  );

  const loadEvents = useCallback(async () => {
    try {
      const res = await organizerFetch<{ data: OrganizerEvent[] }>(
        "/events/organizer/my-events?limit=100",
      );
      setEvents(res.data || []);
    } catch {
      // non-fatal for dropdown
    }
  }, []);

  const loadStats = useCallback(async () => {
    try {
      const res = await fetchOrganizerRefundStats(
        selectedEventId === "ALL" ? undefined : selectedEventId,
      );
      setStats(res);
    } catch {
      // keep existing stats on transient error
    }
  }, [selectedEventId]);

  const loadRefunds = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const params: FetchOrganizerRefundsParams = {
          page,
          limit: 10,
        };
        if (selectedStatus !== "ALL") params.status = selectedStatus;
        if (selectedType !== "ALL") params.type = selectedType;
        if (selectedEventId !== "ALL") params.eventId = selectedEventId;
        if (search.trim()) params.search = search.trim();

        const res = await fetchOrganizerRefunds(params);
        setRefunds(res.data);
        setMeta(res.meta);
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load refund records",
        );
      } finally {
        setLoading(false);
      }
    },
    [selectedStatus, selectedType, selectedEventId, search],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadEvents();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadEvents]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadStats();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadStats]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadRefunds(1);
    }, 0);
    return () => clearTimeout(timer);
  }, [loadRefunds]);

  function handleOpenDetail(refund: OrganizerRefund) {
    setActiveRefund(refund);
    setDetailOpen(true);
  }

  return (
    <div className="space-y-6 pb-16 font-sans">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Organizer Refund Center
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            Monitor customer refund requests and cancellation refunds across your
            events. Realized net revenue only deducts refunds with status{" "}
            <strong className="font-semibold text-foreground">SUCCEEDED</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <Button
            nativeButton={false}
            variant="outline"
            size="sm"
            render={<Link href="/organizer/analytics" />}
            className="gap-1.5 rounded-xl text-xs font-semibold"
          >
            <BarChart3 className="size-3.5" />
            Financial Analytics
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => {
              void loadStats();
              void loadRefunds(meta.page);
            }}
            className="gap-1.5 rounded-xl text-xs font-semibold"
          >
            <RefreshCw
              className={`size-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>
      </div>

      {/* Monitoring-only banner */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" />
        <span>
          <strong className="font-semibold text-foreground">
            Read-Only Monitoring:
          </strong>{" "}
          This workspace provides visibility into refund activity and financial
          impact for your events. Approvals, rejections, and payment gateway
          refund disbursements are managed by Platform Admin.
        </span>
      </div>

      {/* 4 Refund Overview KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="rounded-2xl border border-border bg-card shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Total Refund Requests
            </CardTitle>
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <RotateCcw className="size-4.5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="font-heading text-2xl font-bold text-foreground">
              {stats.totalRequests}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {stats.succeededCount} succeeded across{" "}
              {selectedEventId === "ALL" ? "all your events" : "selected event"}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-border bg-card shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Pending &amp; Processing
            </CardTitle>
            <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Clock className="size-4.5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="font-heading text-2xl font-bold text-foreground">
              {stats.pendingCount}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatIDR(stats.pendingRefundAmount)} upcoming (not deducted yet)
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-border bg-card shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Successfully Refunded
            </CardTitle>
            <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-4.5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="font-heading text-2xl font-bold text-foreground">
              {formatIDR(stats.successfulRefundedAmount)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {stats.successfulDeductionAmount > 0
                ? `Net payout (${formatIDR(stats.successfulOriginalAmount)} ticket value minus ${formatIDR(stats.successfulDeductionAmount)} 5% fee)`
                : "Actual SUCCEEDED refund total deducted from Net Revenue"}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-border bg-card shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Rejected / Failed
            </CardTitle>
            <div className="flex size-9 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <XCircle className="size-4.5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="font-heading text-2xl font-bold text-foreground">
              {stats.rejectedOrFailedCount}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {stats.rejectedCount} rejected · {stats.failedCount} failed (no
              deduction)
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Filters & Search */}
      <div className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="w-full lg:max-w-sm">
            <SearchInput
              placeholder="Search customer, order #, event, or refund ID..."
              value={search}
              onChange={setSearch}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by event"
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="h-9 max-w-[230px] rounded-xl border border-input bg-background px-3 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
            >
              <option value="ALL">All Events</option>
              {events.map((evt) => (
                <option key={evt.id} value={evt.id}>
                  {evt.title}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by refund type"
              value={selectedType}
              onChange={(e) =>
                setSelectedType(e.target.value as RefundType | "ALL")
              }
              className="h-9 rounded-xl border border-input bg-background px-3 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
            >
              <option value="ALL">All Types</option>
              <option value="CUSTOMER_REQUEST">Customer Request</option>
              <option value="EVENT_CANCELLATION">Event Cancellation</option>
            </select>
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-3">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setSelectedStatus(f.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                selectedStatus === f.value
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-destructive/20 bg-destructive/10 p-4 text-xs text-destructive">
          <div className="flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadRefunds(1)}
            className="h-7 rounded-lg text-[11px]"
          >
            Retry
          </Button>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-20 w-full rounded-2xl" />
          ))}
        </div>
      ) : refunds.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center">
          <RotateCcw className="mx-auto size-10 text-muted-foreground/50" />
          <h3 className="mt-3 font-heading text-base font-bold text-foreground">
            No refund records found
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {search ||
            selectedStatus !== "ALL" ||
            selectedType !== "ALL" ||
            selectedEventId !== "ALL"
              ? "Try adjusting your search query or filters."
              : "Refund requests and cancellation refunds for your events will appear here."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-border bg-card shadow-xs lg:block">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/35 hover:bg-muted/35">
                  <TableHead className="text-[11px] font-bold uppercase tracking-wider">
                    Refund &amp; Dates
                  </TableHead>
                  <TableHead className="text-[11px] font-bold uppercase tracking-wider">
                    Customer &amp; Order
                  </TableHead>
                  <TableHead className="text-[11px] font-bold uppercase tracking-wider">
                    Event &amp; Type
                  </TableHead>
                  <TableHead className="text-[11px] font-bold uppercase tracking-wider">
                    Reason
                  </TableHead>
                  <TableHead className="text-[11px] font-bold uppercase tracking-wider text-right">
                    Refund Payout
                  </TableHead>
                  <TableHead className="text-[11px] font-bold uppercase tracking-wider">
                    Status
                  </TableHead>
                  <TableHead className="text-[11px] font-bold uppercase tracking-wider text-right">
                    Details
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {refunds.map((refund) => (
                  <TableRow
                    key={refund.id}
                    className="hover:bg-muted/25 transition-colors"
                  >
                    <TableCell className="align-top py-4">
                      <span className="font-mono text-xs font-semibold text-foreground">
                        {refund.id.slice(0, 8)}...
                      </span>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Req: {formatDate(refund.createdAt)}
                      </p>
                      <p className="text-[11px] text-muted-foreground/80">
                        Upd: {formatDate(refund.updatedAt)}
                      </p>
                    </TableCell>

                    <TableCell className="align-top py-4">
                      <p className="text-xs font-semibold text-foreground">
                        {refund.requestedBy.fullName}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                        {refund.order.orderNumber}
                      </p>
                    </TableCell>

                    <TableCell className="align-top py-4 max-w-[220px]">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {refund.event.title}
                      </p>
                      <span className="mt-1 inline-block rounded-md border border-border bg-muted/50 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                        {refund.type === "EVENT_CANCELLATION"
                          ? "Event Cancellation"
                          : "Customer Request"}
                      </span>
                    </TableCell>

                    <TableCell className="align-top py-4 max-w-[220px]">
                      <p className="line-clamp-2 text-xs text-muted-foreground">
                        {refund.reason || "-"}
                      </p>
                    </TableCell>

                    <TableCell className="align-top py-4 text-right whitespace-nowrap">
                      <span className="font-heading text-sm font-bold text-foreground">
                        {formatIDR(refund.amount)}
                      </span>
                      <p className="mt-0.5 text-[10px] text-muted-foreground">
                        Orig: {formatIDR(refund.originalAmount)}
                        {Number(refund.deductionAmount) > 0
                          ? ` (-${formatIDR(refund.deductionAmount)})`
                          : ""}
                      </p>
                    </TableCell>

                    <TableCell className="align-top py-4">
                      <RefundStatusBadge status={refund.status} />
                    </TableCell>

                    <TableCell className="align-top py-4 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenDetail(refund)}
                        className="h-8 gap-1.5 rounded-xl text-xs font-semibold"
                      >
                        <Eye className="size-3.5" />
                        Inspect
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile & Tablet Cards */}
          <div className="space-y-3 lg:hidden">
            {refunds.map((refund) => (
              <div
                key={refund.id}
                className="rounded-2xl border border-border bg-card p-4 shadow-xs space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-primary">
                      {refund.order.orderNumber}
                    </span>
                    <span className="ml-2 font-mono text-[11px] text-muted-foreground">
                      #{refund.id.slice(0, 8)}
                    </span>
                  </div>
                  <RefundStatusBadge status={refund.status} />
                </div>

                <div>
                  <h3 className="font-heading text-sm font-bold text-foreground">
                    {refund.event.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Customer: {refund.requestedBy.fullName} ·{" "}
                    {refund.type === "EVENT_CANCELLATION"
                      ? "Event Cancellation"
                      : "Customer Request"}
                  </p>
                  <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">
                    {refund.reason || "-"}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-border/60 pt-3">
                  <div>
                    <p className="font-heading text-sm font-bold text-foreground">
                      {formatIDR(refund.amount)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Req {formatDate(refund.createdAt)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenDetail(refund)}
                    className="gap-1.5 rounded-xl text-xs font-semibold"
                  >
                    <Eye className="size-3.5" />
                    Inspect
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <PaginationControls
            meta={meta}
            onPageChange={(page) => void loadRefunds(page)}
          />
        </div>
      )}

      <OrganizerRefundDetailDialog
        refund={activeRefund}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
    </div>
  );
}
