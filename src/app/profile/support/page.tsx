"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  LifeBuoy,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import { HomeNavbar } from "@/components/home/home-navbar";
import { HomeFooter } from "@/components/home/home-footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PaginationControls } from "@/components/admin/shared/pagination-controls";
import { SupportStatusBadge } from "@/components/support/support-status-badge";
import { CreateSupportTicketDialog } from "@/components/support/create-support-ticket-dialog";
import { SupportGuidelinesAlert } from "@/components/support/support-guidelines-alert";
import {
  fetchMySupportTickets,
  SUPPORT_UPDATED_EVENT,
} from "@/lib/support-api";
import type {
  SupportTicketItem,
  SupportTicketStatus,
} from "@/lib/support-types";
import type { PaginationMeta } from "@/lib/admin-types";

function formatDate(dateStr: string): string {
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

const STATUS_TABS: { label: string; value: SupportTicketStatus | "ALL" }[] = [
  { label: "All", value: "ALL" },
  { label: "Open", value: "OPEN" },
  { label: "In Progress", value: "IN_PROGRESS" },
  { label: "Resolved", value: "RESOLVED" },
];

export default function ProfileSupportTicketsPage() {
  const router = useRouter();
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
  });
  const [status, setStatus] = useState<SupportTicketStatus | "ALL">("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const loadTickets = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchMySupportTickets({
          page,
          limit: 10,
          status: status === "ALL" ? undefined : status,
          search: search.trim() || undefined,
        });
        setTickets(res.data);
        setMeta(res.meta);
      } catch (err: unknown) {
        if (err instanceof Error && err.message === "UNAUTHENTICATED") {
          router.push("/auth/login");
          return;
        }
        setError(
          err instanceof Error ? err.message : "Failed to load support tickets",
        );
      } finally {
        setLoading(false);
      }
    },
    [status, search, router],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadTickets(1);
    }, 180);
    return () => clearTimeout(timer);
  }, [loadTickets]);

  useEffect(() => {
    function handleUpdate() {
      void loadTickets(meta.page);
    }

    window.addEventListener(SUPPORT_UPDATED_EVENT, handleUpdate);
    return () => {
      window.removeEventListener(SUPPORT_UPDATED_EVENT, handleUpdate);
    };
  }, [loadTickets, meta.page]);

  return (
    <div className="min-h-svh bg-background flex flex-col justify-between">
      <div>
        <HomeNavbar />

        <main className="mx-auto max-w-5xl px-6 py-8 lg:px-8 lg:py-10 space-y-6">
          <Link
            href="/profile"
            className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronLeft className="size-4" />
            Back to Profile
          </Link>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Support Tickets
              </h1>
              <p className="mt-1 font-sans text-sm text-muted-foreground">
                Track active issues and review past conversations with Festix
                Support.
              </p>
            </div>

            <div className="flex items-center gap-2.5 self-start sm:self-auto">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void loadTickets(meta.page)}
                disabled={loading}
                className="gap-1.5 rounded-xl font-sans text-xs font-semibold"
              >
                <RefreshCw
                  className={`size-3.5 ${loading ? "animate-spin" : ""}`}
                />
                Refresh
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => setCreateOpen(true)}
                className="gap-1.5 rounded-xl bg-primary font-sans text-xs font-semibold text-primary-foreground hover:bg-primary/90"
              >
                <Plus className="size-3.5" />
                New Support Ticket
              </Button>
            </div>
          </div>

          <SupportGuidelinesAlert />

          {/* Filter Tabs & Search */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-card p-1">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setStatus(tab.value)}
                  className={`rounded-lg px-3 py-1.5 font-sans text-xs font-semibold transition-colors ${
                    status === tab.value
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ticket number or title..."
                className="h-9 rounded-xl pl-8 pr-3 font-sans text-xs"
              />
            </div>
          </div>

          {/* Ticket Cards List */}
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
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
              <h2 className="mt-3 font-heading text-base font-bold text-foreground">
                No support tickets found
              </h2>
              <p className="mt-1 font-sans text-xs text-muted-foreground">
                {search || status !== "ALL"
                  ? "Try clearing your search query or switching status filter."
                  : "Create a new support ticket whenever you need help from our team."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {tickets.map((ticket) => {
                const isResolved = ticket.status === "RESOLVED";
                return (
                  <Link
                    key={ticket.id}
                    href={`/profile/support/${ticket.id}`}
                    className={`group flex flex-col gap-3 rounded-2xl border p-5 transition-all sm:flex-row sm:items-center sm:justify-between ${
                      isResolved
                        ? "border-border bg-muted/40 opacity-75 hover:opacity-100"
                        : "border-border bg-card shadow-xs hover:border-primary/40 hover:shadow-sm"
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`font-mono text-xs font-bold ${
                            isResolved ? "text-muted-foreground" : "text-primary"
                          }`}
                        >
                          {ticket.ticketNumber}
                        </span>
                        <SupportStatusBadge status={ticket.status} />
                        {ticket.unreadCount > 0 && (
                          <span className="rounded-full bg-destructive px-2 py-0.5 font-sans text-[10px] font-bold text-white">
                            {ticket.unreadCount} unread reply
                          </span>
                        )}
                      </div>

                      <h3 className="font-heading text-base font-bold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                        {ticket.title}
                      </h3>

                      <p className="font-sans text-xs text-muted-foreground line-clamp-2">
                        {ticket.lastMessage
                          ? `${ticket.lastMessage.sender.fullName}: ${ticket.lastMessage.message}`
                          : ticket.description}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-4 border-t border-border/60 pt-3 font-sans text-xs text-muted-foreground sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                      <span className="flex items-center gap-1.5">
                        <MessageSquare className="size-3.5" />
                        {ticket.messageCount} replies
                      </span>
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <span>{formatDate(ticket.lastMessageAt)}</span>
                        <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                      </div>
                    </div>
                  </Link>
                );
              })}

              <PaginationControls
                meta={meta}
                onPageChange={(page) => void loadTickets(page)}
              />
            </div>
          )}
        </main>
      </div>

      <HomeFooter />

      <CreateSupportTicketDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={() => {
          void loadTickets(1);
        }}
      />
    </div>
  );
}
