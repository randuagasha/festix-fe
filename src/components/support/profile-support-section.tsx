"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  LifeBuoy,
  MessageSquare,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SupportStatusBadge } from "@/components/support/support-status-badge";
import { CreateSupportTicketDialog } from "@/components/support/create-support-ticket-dialog";
import { SupportGuidelinesAlert } from "@/components/support/support-guidelines-alert";
import {
  fetchMySupportTickets,
  SUPPORT_UPDATED_EVENT,
} from "@/lib/support-api";
import type { SupportTicketItem } from "@/lib/support-types";

function formatShortDate(dateStr: string): string {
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

export function ProfileSupportSection() {
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const loadTickets = useCallback(async () => {
    try {
      const res = await fetchMySupportTickets({ page: 1, limit: 4 });
      setTickets(res.data);
      setTotal(res.meta.total);
    } catch {
      // ignore; profile page handles auth
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadTickets();
    }, 0);

    function handleUpdate() {
      void loadTickets();
    }

    window.addEventListener(SUPPORT_UPDATED_EVENT, handleUpdate);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(SUPPORT_UPDATED_EVENT, handleUpdate);
    };
  }, [loadTickets]);

  const activeTickets = tickets.filter(
    (t) => t.status === "OPEN" || t.status === "IN_PROGRESS",
  );
  const resolvedTickets = tickets.filter((t) => t.status === "RESOLVED");

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-heading text-xl font-bold text-foreground">
            Support Tickets
          </h2>
          <p className="mt-1 font-sans text-sm text-muted-foreground">
            Laporkan kendala dan berkomunikasi langsung dengan tim admin Tixora.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          {total > 0 && (
            <Button
              nativeButton={false}
              variant="outline"
              size="sm"
              render={<Link href="/profile/support" />}
              className="gap-1.5 rounded-xl font-sans text-xs font-semibold"
            >
              View All ({total})
              <ArrowRight className="size-3.5" />
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            onClick={() => setCreateOpen(true)}
            className="gap-1.5 rounded-xl bg-primary font-sans text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="size-3.5" />
            New Ticket
          </Button>
        </div>
      </div>

      <SupportGuidelinesAlert compact />

      {loading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="h-32 animate-pulse rounded-2xl border bg-card" />
          <div className="h-32 animate-pulse rounded-2xl border bg-card" />
        </div>
      ) : tickets.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card p-8 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <LifeBuoy className="size-6" />
          </div>
          <h3 className="mt-3 font-heading text-sm font-bold text-foreground">
            No support tickets yet
          </h3>
          <p className="mt-1 font-sans text-xs text-muted-foreground">
            Have an issue with an order, e-ticket, refund, or event management?
            Open a support ticket anytime.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {activeTickets.length > 0 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {activeTickets.map((ticket) => (
                <Link
                  key={ticket.id}
                  href={`/profile/support/${ticket.id}`}
                  className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-4 shadow-xs transition-all hover:border-primary/40 hover:shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-primary">
                        {ticket.ticketNumber}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {ticket.unreadCount > 0 && (
                          <span className="rounded-full bg-destructive px-2 py-0.5 font-sans text-[10px] font-bold text-white">
                            {ticket.unreadCount} new
                          </span>
                        )}
                        <SupportStatusBadge status={ticket.status} />
                      </div>
                    </div>

                    <h3 className="mt-2 font-heading text-sm font-bold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                      {ticket.title}
                    </h3>
                    <p className="mt-1 font-sans text-xs text-muted-foreground line-clamp-2">
                      {ticket.lastMessage?.message || ticket.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-2.5 font-sans text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MessageSquare className="size-3" />
                      {formatShortDate(ticket.lastMessageAt)}
                    </span>
                    <ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </div>
                </Link>
              ))}
            </div>
          )}

          {resolvedTickets.length > 0 && (
            <div className="space-y-2">
              <p className="font-sans text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Recently Resolved
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {resolvedTickets.map((ticket) => (
                  <Link
                    key={ticket.id}
                    href={`/profile/support/${ticket.id}`}
                    className="group flex flex-col justify-between rounded-2xl border border-border bg-muted/40 p-4 opacity-75 transition-all hover:opacity-100"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                          {ticket.ticketNumber}
                        </span>
                        <SupportStatusBadge status={ticket.status} />
                      </div>

                      <h3 className="mt-2 font-heading text-sm font-semibold text-foreground/85 line-clamp-1">
                        {ticket.title}
                      </h3>
                      <p className="mt-1 font-sans text-xs text-muted-foreground line-clamp-1">
                        {ticket.description}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5 font-sans text-[11px] text-muted-foreground">
                      <span>{formatShortDate(ticket.lastMessageAt)}</span>
                      <ChevronRight className="size-3.5" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <CreateSupportTicketDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={() => {
          void loadTickets();
        }}
      />
    </section>
  );
}
