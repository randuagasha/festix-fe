"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ChevronLeft, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { HomeNavbar } from "@/components/home/home-navbar";
import { HomeFooter } from "@/components/home/home-footer";
import { Button } from "@/components/ui/button";
import { SupportConversationView } from "@/components/support/support-conversation-view";
import {
  fetchMySupportTicketDetail,
  markMySupportTicketRead,
  sendMySupportMessage,
} from "@/lib/support-api";
import type { SupportTicketDetail } from "@/lib/support-types";

export default function UserSupportTicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: ticketId } = use(params);
  const router = useRouter();
  const [ticket, setTicket] = useState<SupportTicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTicket = useCallback(
    async (markRead = false) => {
      try {
        const data = await fetchMySupportTicketDetail(ticketId);
        setTicket(data);
        setError(null);

        if (markRead && data.unreadCount > 0) {
          await markMySupportTicketRead(ticketId);
          setTicket((prev) =>
            prev ? { ...prev, unreadCount: 0 } : prev,
          );
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.message === "UNAUTHENTICATED") {
          router.push("/auth/login");
          return;
        }
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load support conversation",
        );
      } finally {
        setLoading(false);
      }
    },
    [ticketId, router],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadTicket(true);
    }, 0);
    return () => clearTimeout(timer);
  }, [loadTicket]);

  // Poll active tickets periodically so incoming admin replies appear automatically
  useEffect(() => {
    if (
      !ticket ||
      ticket.status === "RESOLVED" ||
      ticket.status === "SPAM" ||
      ticket.status === "TRASHED"
    ) {
      return;
    }

    const intervalId = setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadTicket(true);
      }
    }, 10000);

    return () => clearInterval(intervalId);
  }, [ticket, loadTicket]);

  async function handleSendMessage(message: string) {
    try {
      const res = await sendMySupportMessage(ticketId, message);
      setTicket((prev) =>
        prev
          ? {
              ...prev,
              lastMessageAt: res.data.createdAt,
              messages: [...prev.messages, res.data],
            }
          : prev,
      );
      toast.success("Message sent");
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to send message";
      toast.error(msg);
      throw err;
    }
  }

  return (
    <div className="min-h-svh bg-background flex flex-col justify-between">
      <div>
        <HomeNavbar />

        <main className="mx-auto max-w-4xl px-6 py-8 lg:px-8 lg:py-10 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <Link
              href="/profile/support"
              className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
            >
              <ChevronLeft className="size-4" />
              Back to Support Tickets
            </Link>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadTicket(true)}
              className="gap-1.5 rounded-xl font-sans text-xs font-semibold"
            >
              <RefreshCw className="size-3.5" />
              Refresh
            </Button>
          </div>

          {loading ? (
            <div className="space-y-4">
              <div className="h-44 animate-pulse rounded-2xl border bg-card" />
              <div className="h-80 animate-pulse rounded-2xl border bg-card" />
            </div>
          ) : error || !ticket ? (
            <div className="rounded-3xl border border-destructive/20 bg-destructive/5 p-8 text-center">
              <AlertCircle className="mx-auto size-8 text-destructive" />
              <h2 className="mt-2 font-heading text-base font-bold text-foreground">
                Unable to load support ticket
              </h2>
              <p className="mt-1 font-sans text-xs text-muted-foreground">
                {error || "Ticket not found or access denied."}
              </p>
              <Button
                nativeButton={false}
                variant="outline"
                size="sm"
                render={<Link href="/profile/support" />}
                className="mt-4 rounded-xl font-sans text-xs"
              >
                Return to Support Inbox
              </Button>
            </div>
          ) : (
            <SupportConversationView
              ticket={ticket}
              mode="user"
              onSendMessage={handleSendMessage}
            />
          )}
        </main>
      </div>

      <HomeFooter />
    </div>
  );
}
