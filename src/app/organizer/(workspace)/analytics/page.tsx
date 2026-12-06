"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Calendar,
  Clock,
  DollarSign,
  Info,
  RefreshCw,
  RotateCcw,
  Ticket,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  organizerFetch,
  type OrganizerAnalyticsData,
} from "@/lib/organizer-api";

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatCompactIDR(amount: number): string {
  if (amount >= 1_000_000_000) return `Rp ${(amount / 1_000_000_000).toFixed(1)}B`;
  if (amount >= 1_000_000) return `Rp ${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `Rp ${(amount / 1_000).toFixed(0)}K`;
  return `Rp ${amount}`;
}

function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  if (isNaN(date.getTime())) return monthKey;
  return date.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
}

const financialChartConfig: ChartConfig = {
  grossRevenue: {
    label: "Gross Revenue",
    color: "var(--color-chart-1)",
  },
  successfulRefunds: {
    label: "Successful Refunds",
    color: "#e11d48",
  },
  netRevenue: {
    label: "Net Revenue",
    color: "#10b981",
  },
};

export default function OrganizerAnalyticsPage() {
  const [analytics, setAnalytics] = useState<OrganizerAnalyticsData | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await organizerFetch<OrganizerAnalyticsData>(
        "/organizer/analytics",
      );
      setAnalytics(data);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to load analytics data",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 rounded-3xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="rounded-3xl border border-destructive/20 bg-destructive/5 p-8 text-center">
        <AlertCircle className="mx-auto size-10 text-destructive" />
        <h2 className="mt-2 font-heading text-lg font-bold">
          Failed to load analytics
        </h2>
        <p className="mt-1 font-sans text-xs text-muted-foreground">
          {error}
        </p>
        <Button
          onClick={() => void loadData()}
          variant="outline"
          className="mt-4 gap-2 rounded-xl text-xs"
        >
          <RefreshCw className="size-3.5" /> Try Again
        </Button>
      </div>
    );
  }

  const { metrics, monthlySeries, eventBreakdown, organizationName } = analytics;

  const totalCapacity = eventBreakdown.reduce(
    (acc, evt) => acc + evt.totalQuota,
    0,
  );
  const totalAvailable = eventBreakdown.reduce(
    (acc, evt) => acc + evt.availableQuota,
    0,
  );
  const netQuotaSold = Math.max(0, totalCapacity - totalAvailable);
  const overallCapacityRate =
    totalCapacity > 0 ? Math.round((netQuotaSold / totalCapacity) * 100) : 0;

  const chartData = monthlySeries.map((pt) => ({
    month: formatMonthLabel(pt.month),
    grossRevenue: pt.grossRevenue,
    successfulRefunds: pt.successfulRefunds,
    netRevenue: pt.netRevenue,
  }));

  return (
    <div className="space-y-7 pb-16">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Performance &amp; Financial Analytics
          </h1>
          <p className="font-sans text-xs text-muted-foreground sm:text-sm">
            Audited gross sales, realized refund deductions, net revenue, and
            attendance metrics for {organizationName}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <Button
            nativeButton={false}
            variant="outline"
            size="sm"
            render={<Link href="/organizer/refunds" />}
            className="gap-1.5 rounded-xl font-sans text-xs font-semibold"
          >
            <RotateCcw className="size-3.5" /> Refund Center
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadData()}
            className="gap-1.5 rounded-xl font-sans text-xs font-semibold"
          >
            <RefreshCw className="size-3.5" /> Refresh Metrics
          </Button>
        </div>
      </div>

      {/* 4 Primary Financial Metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="font-sans text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Gross Revenue
            </span>
            <div className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <DollarSign className="size-4" />
            </div>
          </div>
          <div className="mt-2 font-heading text-2xl font-bold text-foreground">
            {formatCurrency(metrics.grossRevenue)}
          </div>
          <span className="mt-1 block font-sans text-[11px] text-muted-foreground">
            From {metrics.paidOrdersCount} paid orders before refunds
          </span>
        </Card>

        <Card className="rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="font-sans text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Successful Refunds
            </span>
            <div className="flex size-8 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <RotateCcw className="size-4" />
            </div>
          </div>
          <div className="mt-2 font-heading text-2xl font-bold text-rose-600 dark:text-rose-400">
            {metrics.successfulRefunds > 0
              ? `− ${formatCurrency(metrics.successfulRefunds)}`
              : formatCurrency(0)}
          </div>
          <span className="mt-1 block font-sans text-[11px] text-muted-foreground">
            {metrics.succeededRefundsCount} SUCCEEDED refund(s)
            {metrics.successfulRefundsDeduction > 0
              ? ` (${formatCurrency(metrics.successfulRefundsDeduction)} 5% fee kept)`
              : ""}
          </span>
        </Card>

        <Card className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.03] p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="font-sans text-xs font-medium uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Net Revenue
            </span>
            <div className="flex size-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="size-4" />
            </div>
          </div>
          <div className="mt-2 font-heading text-2xl font-bold text-foreground">
            {formatCurrency(metrics.netRevenue)}
          </div>
          <span className="mt-1 block font-sans text-[11px] text-muted-foreground">
            Gross Revenue minus SUCCEEDED refunds
          </span>
        </Card>

        <Card className="rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="font-sans text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Active Tickets Sold
            </span>
            <div className="flex size-8 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Ticket className="size-4" />
            </div>
          </div>
          <div className="mt-2 font-heading text-2xl font-bold text-foreground">
            {metrics.totalTicketsSold.toLocaleString()}
          </div>
          <span className="mt-1 block font-sans text-[11px] text-muted-foreground">
            {metrics.refundedTicketsCount > 0
              ? `${metrics.grossTicketsSold} issued · ${metrics.refundedTicketsCount} refunded · ${metrics.checkedInAttendees} checked in`
              : `${metrics.checkedInAttendees} checked in · ${overallCapacityRate}% capacity`}
          </span>
        </Card>
      </section>

      {/* Refund Pipeline & Calculation Notes */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs lg:col-span-2">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="space-y-1 font-sans text-xs text-muted-foreground">
            <p className="font-semibold text-foreground">
              How Net Revenue &amp; Refunds Are Calculated
            </p>
            <p className="leading-relaxed">
              <strong>Gross Revenue</strong> counts ticket sales from{" "}
              <code className="rounded bg-muted px-1">PAID</code> orders across
              your events. <strong>Net Revenue</strong> deducts only refunds with
              status <code className="rounded bg-muted px-1">SUCCEEDED</code>{" "}
              using the actual refunded customer payout (respecting the 5%
              customer deduction fee on customer requests vs. 100% on event
              cancellations). This reporting figure does not represent settled
              bank payouts.
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-amber-500/25 bg-amber-500/5 p-4 font-sans">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
              <Clock className="size-3.5" />
              Upcoming / Pending Refunds
            </span>
            <span className="font-heading text-sm font-bold text-foreground">
              {formatCurrency(metrics.pendingRefundsAmount)}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            {metrics.pendingRefundsCount} request(s) currently pending or
            processing ({metrics.rejectedOrFailedRefundsCount} rejected/failed).
            Not deducted until SUCCEEDED.
          </p>
          <Link
            href="/organizer/refunds"
            className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            Inspect in Refund Center
            <ArrowRight className="size-3" />
          </Link>
        </div>
      </section>

      {/* Revenue & Refunds Monthly Chart */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 font-heading text-base font-bold text-foreground">
              <BarChart3 className="size-4 text-primary" />
              Monthly Gross Revenue, Refunds &amp; Net Revenue
            </h2>
            <p className="font-sans text-xs text-muted-foreground">
              Last 6 months based on paid order totals and SUCCEEDED refunds.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-sans text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Users className="size-3.5 text-violet-500" />
              {metrics.checkedInAttendees.toLocaleString()} total check-ins
            </span>
            <span>
              Capacity filled: <strong>{overallCapacityRate}%</strong> (
              {netQuotaSold}/{totalCapacity})
            </span>
          </div>
        </div>

        <ChartContainer config={financialChartConfig} className="h-64 w-full font-sans">
          <BarChart
            data={chartData}
            margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
          >
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              fontSize={11}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={64}
              fontSize={11}
              tickFormatter={(val: number) => formatCompactIDR(val)}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  formatter={(value, name) => (
                    <span className="font-medium">
                      {name}: {formatCurrency(Number(value))}
                    </span>
                  )}
                />
              }
            />
            <Bar
              dataKey="grossRevenue"
              name="Gross Revenue"
              fill="var(--color-grossRevenue)"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="successfulRefunds"
              name="Successful Refunds"
              fill="var(--color-successfulRefunds)"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="netRevenue"
              name="Net Revenue"
              fill="var(--color-netRevenue)"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ChartContainer>
      </section>

      {/* Event Financial & Quota Breakdown Table */}
      <section className="space-y-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-foreground">
            Event Financial &amp; Quota Breakdown
          </h2>
          <p className="font-sans text-xs text-muted-foreground">
            Event-scoped gross revenue, realized SUCCEEDED refunds, and net
            revenue across all your events.
          </p>
        </div>

        {eventBreakdown.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-10 text-center">
            <Calendar className="mx-auto size-8 text-muted-foreground/60" />
            <p className="mt-2 font-sans text-xs text-muted-foreground">
              No event performance data available yet.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
            <table className="w-full text-left font-sans text-xs">
              <thead className="border-b bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="p-4">Event Name</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Active Sold / Quota</th>
                  <th className="p-4 text-right">Gross Revenue</th>
                  <th className="p-4 text-right">Successful Refunds</th>
                  <th className="p-4 text-right">Net Revenue</th>
                  <th className="p-4 text-right">Workspace</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {eventBreakdown.map((evt) => {
                  const activeSold = evt.activeTicketsSold;
                  const evtPercent =
                    evt.totalQuota > 0
                      ? Math.round((activeSold / evt.totalQuota) * 100)
                      : 0;

                  return (
                    <tr
                      key={evt.id}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <td className="p-4">
                        <span className="block max-w-[240px] truncate font-bold text-foreground">
                          {evt.title}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {evt.category}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">
                          {evt.status}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="font-medium text-foreground">
                          {activeSold} / {evt.totalQuota} ({evtPercent}%)
                        </div>
                        {evt.refundedTicketsCount > 0 && (
                          <span className="text-[10px] text-rose-600 dark:text-rose-400">
                            {evt.refundedTicketsCount} refunded
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-right font-medium text-foreground whitespace-nowrap">
                        {formatCurrency(evt.grossRevenue)}
                      </td>
                      <td className="p-4 text-right whitespace-nowrap">
                        <span
                          className={
                            evt.successfulRefunds > 0
                              ? "font-medium text-rose-600 dark:text-rose-400"
                              : "text-muted-foreground"
                          }
                        >
                          {evt.successfulRefunds > 0
                            ? `− ${formatCurrency(evt.successfulRefunds)}`
                            : formatCurrency(0)}
                        </span>
                        {evt.pendingRefundsAmount > 0 && (
                          <p className="text-[10px] text-amber-600 dark:text-amber-400">
                            {formatCurrency(evt.pendingRefundsAmount)} pending
                          </p>
                        )}
                      </td>
                      <td className="p-4 text-right font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        {formatCurrency(evt.netRevenue)}
                      </td>
                      <td className="p-4 text-right">
                        <Link
                          href={`/organizer/events/${evt.id}`}
                          className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                        >
                          Manage <ArrowRight className="size-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
