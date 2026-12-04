"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock,
  Inbox,
  LifeBuoy,
  Mail,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/admin/shared/page-header";
import { SearchInput } from "@/components/admin/shared/search-input";
import { PaginationControls } from "@/components/admin/shared/pagination-controls";
import { SupportStatusBadge } from "@/components/support/support-status-badge";
import {
  ADMIN_SUPPORT_UPDATED_EVENT,
  dismissAdminPotentialSpam,
  fetchAdminSupportStats,
  fetchAdminSupportTickets,
  moveAdminTicketToSpam,
  trashAdminSupportTicket,
} from "@/lib/support-api";
import type {
  SupportAdminStats,
  SupportTicketItem,
  SupportTicketStatus,
} from "@/lib/support-types";
import type { PaginationMeta } from "@/lib/admin-types";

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

const STATUS_FILTERS: { label: string; value: SupportTicketStatus | "ALL" }[] = [
  { label: "All", value: "ALL" },
  { label: "Open", value: "OPEN" },
  { label: "In Progress", value: "IN_PROGRESS" },
  { label: "Resolved", value: "RESOLVED" },
  { label: "Spam", value: "SPAM" },
  { label: "Trashed", value: "TRASHED" },
];

export function AdminSupportInbox() {
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [stats, setStats] = useState<SupportAdminStats>({
    totalTickets: 0,
    openTickets: 0,
    inProgressTickets: 0,
    resolvedTickets: 0,
    spamTickets: 0,
    trashedTickets: 0,
    unreadTickets: 0,
    unreadMessages: 0,
  });
  const [meta, setMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
  });
  const [selectedStatus, setSelectedStatus] = useState<
    SupportTicketStatus | "ALL"
  >("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionTicketId, setActionTicketId] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    try {
      const data = await fetchAdminSupportStats();
      setStats(data);
    } catch {
      // ignore background stats failure
    }
  }, []);

  const loadTickets = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchAdminSupportTickets({
          page,
          limit: 10,
          status: selectedStatus === "ALL" ? undefined : selectedStatus,
          search: search.trim() || undefined,
        });
        setTickets(res.data);
        setMeta(res.meta);
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load support tickets",
        );
      } finally {
        setLoading(false);
      }
    },
    [selectedStatus, search],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadStats();
      void loadTickets(1);
    }, 0);
    return () => clearTimeout(timer);
  }, [loadStats, loadTickets]);

  useEffect(() => {
    function handleUpdate() {
      void loadStats();
      void loadTickets(meta.page);
    }

    window.addEventListener(ADMIN_SUPPORT_UPDATED_EVENT, handleUpdate);
    return () => {
      window.removeEventListener(ADMIN_SUPPORT_UPDATED_EVENT, handleUpdate);
    };
  }, [loadStats, loadTickets, meta.page]);

  const statItems = [
    {
      label: "Active Inbox",
      value: stats.totalTickets,
      icon: Inbox,
      tone: "bg-primary/10 text-primary",
    },
    {
      label: "Open",
      value: stats.openTickets,
      icon: LifeBuoy,
      tone: "bg-sky-500/12 text-sky-700 dark:text-sky-400",
    },
    {
      label: "In Progress",
      value: stats.inProgressTickets,
      icon: Clock,
      tone: "bg-amber-500/12 text-amber-700 dark:text-amber-400",
    },
    {
      label: "Resolved",
      value: stats.resolvedTickets,
      icon: CheckCircle2,
      tone: "bg-muted text-muted-foreground",
    },
    {
      label: "Unread Tickets",
      value: stats.unreadTickets,
      icon: Mail,
      tone: "bg-destructive/10 text-destructive",
    },
    {
      label: "Spam Queue",
      value: stats.spamTickets,
      icon: ShieldAlert,
      tone: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
    },
  ];

  async function handleDismissPotentialSpam(ticketId: string) {
    if (actionTicketId) return;
    setActionTicketId(ticketId);
    try {
      await dismissAdminPotentialSpam(ticketId);
      setTickets((prev) =>
        prev.map((item) =>
          item.id === ticketId
            ? { ...item, isPotentialSpam: false, potentialSpamLabel: null }
            : item,
        ),
      );
      toast.success("Potential spam label dismissed");
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to dismiss spam label",
      );
    } finally {
      setActionTicketId(null);
    }
  }

  async function handleQuickMoveToSpam(ticketId: string) {
    if (actionTicketId) return;
    setActionTicketId(ticketId);
    try {
      await moveAdminTicketToSpam(ticketId);
      toast.success("Ticket moved to spam");
      void loadStats();
      void loadTickets(meta.page);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to move ticket to spam",
      );
    } finally {
      setActionTicketId(null);
    }
  }

  async function handleQuickTrash(ticketId: string) {
    if (actionTicketId) return;
    setActionTicketId(ticketId);
    try {
      await trashAdminSupportTicket(ticketId);
      toast.success("Ticket moved to trash");
      void loadStats();
      void loadTickets(meta.page);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to trash ticket",
      );
    } finally {
      setActionTicketId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Support Tickets"
        description="Manage customer and organizer inquiries, respond in conversation threads, and resolve issues."
      >
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            void loadStats();
            void loadTickets(meta.page);
          }}
          disabled={loading}
          className="gap-1.5 rounded-xl font-sans text-xs font-semibold"
        >
          <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </PageHeader>

      {/* Overview Statistics */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
        {statItems.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="flex items-center gap-3.5 rounded-2xl border border-border bg-card p-4 shadow-xs"
            >
              <div
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${item.tone}`}
              >
                <Icon className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-sans text-xs text-muted-foreground">
                  {item.label}
                </p>
                <p className="font-heading text-xl font-bold text-foreground">
                  {item.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-card p-1">
          {STATUS_FILTERS.map((filter) => {
            const countBadge =
              filter.value === "SPAM" && stats.spamTickets > 0
                ? stats.spamTickets
                : filter.value === "TRASHED" && stats.trashedTickets > 0
                  ? stats.trashedTickets
                  : null;
            return (
              <button
                key={filter.value}
                type="button"
                onClick={() => setSelectedStatus(filter.value)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-sans text-xs font-semibold transition-colors ${
                  selectedStatus === filter.value
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {filter.label}
                {countBadge !== null && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                      selectedStatus === filter.value
                        ? "bg-white/20 text-white"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {countBadge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <SearchInput
          placeholder="Search ticket #, title, or user..."
          value={search}
          onChange={setSearch}
        />
      </div>

      {/* Ticket List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border bg-card"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-3xl border border-destructive/20 bg-destructive/5 p-8 text-center">
          <AlertCircle className="mx-auto size-8 text-destructive" />
          <p className="mt-2 font-heading text-sm font-semibold text-foreground">
            {error}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadTickets(1)}
            className="mt-4 rounded-xl font-sans text-xs"
          >
            Try Again
          </Button>
        </div>
      ) : tickets.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center">
          <LifeBuoy className="mx-auto size-10 text-muted-foreground/60" />
          <h3 className="mt-3 font-heading text-base font-bold text-foreground">
            No support tickets match this view
          </h3>
          <p className="mt-1 font-sans text-xs text-muted-foreground">
            {search || selectedStatus !== "ALL"
              ? "Adjust your search or status filter to view other tickets."
              : "Incoming user and organizer support tickets will appear here."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map((ticket) => {
            const isClosed =
              ticket.status === "RESOLVED" ||
              ticket.status === "SPAM" ||
              ticket.status === "TRASHED";
            const isUnread = Boolean(ticket.hasUnread && !isClosed);
            const isOrganizer = ticket.user?.isOrganizer;
            const isBusy = actionTicketId === ticket.id;

            return (
              <div
                key={ticket.id}
                className={`group flex flex-col gap-4 rounded-2xl border p-5 transition-all lg:flex-row lg:items-center lg:justify-between ${
                  isClosed
                    ? "border-border bg-muted/40 opacity-85 hover:opacity-100"
                    : isUnread
                      ? "border-primary/40 bg-primary/[0.03] shadow-xs hover:border-primary/60 hover:shadow-sm"
                      : "border-border bg-card shadow-xs hover:border-primary/40 hover:shadow-sm"
                }`}
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {isUnread && (
                      <span
                        className="size-2 rounded-full bg-primary"
                        aria-label="Unread activity"
                      />
                    )}
                    <span
                      className={`font-mono text-xs font-bold ${
                        isClosed ? "text-muted-foreground" : "text-primary"
                      }`}
                    >
                      {ticket.ticketNumber}
                    </span>
                    <SupportStatusBadge status={ticket.status} />
                    {ticket.isPotentialSpam && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-destructive/30 bg-destructive/10 py-0.5 pl-2.5 pr-1 font-sans text-[10px] font-bold text-destructive">
                        <ShieldAlert className="size-3 shrink-0" />
                        <span>
                          Potential{" "}
                          {ticket.potentialSpamLabel === "TROLL"
                            ? "Troll / Spam"
                            : "Spam"}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void handleDismissPotentialSpam(ticket.id)
                          }
                          disabled={isBusy}
                          aria-label="Dismiss potential spam label"
                          title="Dismiss potential spam warning"
                          className="ml-0.5 inline-flex size-4 items-center justify-center rounded-full hover:bg-destructive/20 disabled:opacity-50"
                        >
                          <X className="size-2.5" />
                        </button>
                      </span>
                    )}
                    {isUnread && (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-sans text-[10px] font-bold text-amber-700 dark:text-amber-400">
                        {ticket.unreadCount > 1
                          ? `${ticket.unreadCount} unread`
                          : "Needs attention"}
                      </span>
                    )}
                  </div>

                  <Link
                    href={`/admin/support/${ticket.id}`}
                    className="block space-y-1.5"
                  >
                    <h3 className="font-heading text-base font-bold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                      {ticket.title}
                    </h3>

                    <p className="font-sans text-xs text-muted-foreground line-clamp-2">
                      {ticket.lastMessage
                        ? `${ticket.lastMessage.sender.fullName}: ${ticket.lastMessage.message}`
                        : ticket.description}
                    </p>
                  </Link>

                  {ticket.user && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 font-sans text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        {ticket.user.fullName}
                      </span>
                      <span>{ticket.user.email}</span>
                      {isOrganizer ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                          <Building2 className="size-3" />
                          Organizer
                          {ticket.user.organizationName
                            ? ` · ${ticket.user.organizationName}`
                            : ""}
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full border border-border bg-white px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                          Regular User
                        </span>
                      )}
                      {ticket.user.supportFlagLabel && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/12 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                          User Flag:{" "}
                          {ticket.user.supportFlagLabel === "TROLL"
                            ? "Troll"
                            : "Spam"}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3 font-sans text-xs text-muted-foreground lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1.5">
                      <MessageSquare className="size-3.5" />
                      {ticket.messageCount} messages
                    </span>
                    <span className="text-[11px]">
                      {formatDate(ticket.lastMessageAt)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {ticket.status !== "SPAM" &&
                      ticket.status !== "TRASHED" && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => void handleQuickMoveToSpam(ticket.id)}
                          className="h-7 gap-1 rounded-lg px-2 text-[11px] font-semibold text-amber-700 hover:bg-amber-500/10 hover:text-amber-800"
                        >
                          <ShieldAlert className="size-3" />
                          Spam
                        </Button>
                      )}
                    {ticket.status !== "TRASHED" && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => void handleQuickTrash(ticket.id)}
                        className="h-7 gap-1 rounded-lg px-2 text-[11px] font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-3" />
                        Trash
                      </Button>
                    )}
                    <Button
                      nativeButton={false}
                      variant="outline"
                      size="sm"
                      render={<Link href={`/admin/support/${ticket.id}`} />}
                      className="h-7 gap-1 rounded-lg px-2.5 text-[11px] font-semibold"
                    >
                      Open
                      <ChevronRight className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}

          <PaginationControls
            meta={meta}
            onPageChange={(page) => void loadTickets(page)}
          />
        </div>
      )}
    </div>
  );
}
