"use client";

import { useEffect, useRef, useState } from "react";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  MessageSquare,
  Send,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SupportStatusBadge } from "@/components/support/support-status-badge";
import type { SupportTicketDetail } from "@/lib/support-types";

type SupportConversationViewProps = {
  ticket: SupportTicketDetail;
  mode: "user" | "admin";
  onSendMessage: (message: string) => Promise<void>;
  headerActions?: React.ReactNode;
  headerBadges?: React.ReactNode;
  userExtraMeta?: React.ReactNode;
};

function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return "-";
  try {
    return new Date(dateStr).toLocaleString("id-ID", {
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

export function SupportConversationView({
  ticket,
  mode,
  onSendMessage,
  headerActions,
  headerBadges,
  userExtraMeta,
}: SupportConversationViewProps) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const previousCountRef = useRef<number>(ticket.messages.length);

  const isClosed =
    ticket.status === "RESOLVED" ||
    ticket.status === "SPAM" ||
    ticket.status === "TRASHED";
  const isOrganizerCreator =
    ticket.user.isOrganizer || ticket.user.organizerProfile?.status === "APPROVED";
  const organizationName =
    ticket.user.organizationName ??
    ticket.user.organizerProfile?.organizationName ??
    null;

  useEffect(() => {
    if (ticket.messages.length >= previousCountRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
    previousCountRef.current = ticket.messages.length;
  }, [ticket.messages.length]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending || isClosed) return;

    setSending(true);
    try {
      await onSendMessage(trimmed);
      setDraft("");
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      void handleSubmit(e as unknown as React.FormEvent);
    }
  }

  return (
    <div
      className={`space-y-6 ${
        isClosed ? "opacity-95" : ""
      }`}
    >
      {/* Top Section — Original Problem Statement */}
      <section
        className={`rounded-2xl border p-6 shadow-xs transition-colors ${
          isClosed
            ? "border-border bg-muted/40"
            : "border-border bg-card"
        }`}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-md bg-primary/10 px-2.5 py-0.5 font-mono text-xs font-bold text-primary">
                {ticket.ticketNumber}
              </span>
              <SupportStatusBadge status={ticket.status} />
              {headerBadges}
              <span className="inline-flex items-center gap-1 font-sans text-xs text-muted-foreground">
                <Calendar className="size-3.5" />
                Created {formatDateTime(ticket.createdAt)}
              </span>
            </div>

            <h1 className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {ticket.title}
            </h1>
          </div>

          {headerActions && (
            <div className="flex shrink-0 items-center gap-2">
              {headerActions}
            </div>
          )}
        </div>

        {/* User Summary (visible primarily for Admin or creator context) */}
        {mode === "admin" && (
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-border/80 bg-muted/30 px-4 py-3 font-sans text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-foreground">
              <UserRound className="size-3.5 text-primary" />
              {ticket.user.fullName}
            </span>
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Mail className="size-3.5 text-primary" />
              {ticket.user.email}
            </span>
            {isOrganizerCreator ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                <Building2 className="size-3" />
                Organizer{organizationName ? ` · ${organizationName}` : ""}
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full border border-border bg-white px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                Regular User
              </span>
            )}
            {userExtraMeta}
          </div>
        )}

        {/* Distinct Original Problem Description */}
        <div className="mt-5 rounded-xl border border-border/80 bg-secondary/40 p-4 sm:p-5">
          <p className="font-sans text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Original Problem Description
          </p>
          <p className="mt-2 whitespace-pre-wrap font-sans text-sm leading-relaxed text-foreground">
            {ticket.description}
          </p>
        </div>

        {isClosed && (
          <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-border bg-muted/70 px-4 py-3 font-sans text-xs text-muted-foreground">
            <CheckCircle2 className="size-4 shrink-0 text-muted-foreground" />
            <span>
              {ticket.status === "RESOLVED" ? (
                <>
                  This support ticket was marked as{" "}
                  <strong className="font-semibold text-foreground">
                    Resolved
                  </strong>{" "}
                  {ticket.resolvedAt ? `on ${formatDateTime(ticket.resolvedAt)}` : ""}
                  . The full conversation remains available for reference.
                </>
              ) : ticket.status === "SPAM" ? (
                <>
                  This ticket is currently categorized under{" "}
                  <strong className="font-semibold text-foreground">Spam</strong>
                  . Messaging is disabled unless restored to the active inbox.
                </>
              ) : (
                <>
                  This ticket is currently in{" "}
                  <strong className="font-semibold text-foreground">
                    Trash
                  </strong>
                  . Messaging is disabled unless restored.
                </>
              )}
            </span>
          </div>
        )}
      </section>

      {/* Conversation Section */}
      <section
        className={`overflow-hidden rounded-2xl border shadow-xs ${
          isClosed
            ? "border-border bg-muted/25"
            : "border-border bg-card"
        }`}
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="size-4 text-primary" />
            <h2 className="font-heading text-sm font-bold text-foreground">
              Conversation History ({ticket.messages.length})
            </h2>
          </div>
          {!isClosed && (
            <span className="font-sans text-[11px] text-muted-foreground">
              Two-way support thread
            </span>
          )}
        </div>

        <div className="max-h-[520px] min-h-[260px] space-y-4 overflow-y-auto px-5 py-6 sm:px-6">
          {ticket.messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="flex size-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <MessageSquare className="size-5" />
              </div>
              <p className="mt-3 font-heading text-sm font-semibold text-foreground">
                No replies yet
              </p>
              <p className="mt-1 max-w-sm font-sans text-xs text-muted-foreground">
                {mode === "admin"
                  ? "Send the first reply below to assist this user and move the ticket to In Progress."
                  : "Our admin team has received your report. You can add additional details below while waiting for a reply."}
              </p>
            </div>
          ) : (
            ticket.messages.map((msg) => {
              const isAdminMsg = msg.senderRole === "ADMIN";
              const isOwnSide =
                mode === "admin" ? isAdminMsg : !isAdminMsg;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isOwnSide ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`mb-1 flex items-center gap-2 px-1 font-sans text-[11px] text-muted-foreground ${
                      isOwnSide ? "flex-row-reverse" : "flex-row"
                    }`}
                  >
                    <span className="font-semibold text-foreground">
                      {msg.sender.fullName}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        isAdminMsg
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {isAdminMsg ? (
                        <>
                          <ShieldCheck className="size-2.5" />
                          Admin Support
                        </>
                      ) : isOrganizerCreator ? (
                        "Organizer"
                      ) : (
                        "Customer"
                      )}
                    </span>
                    <span>{formatDateTime(msg.createdAt)}</span>
                  </div>

                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 font-sans text-sm leading-relaxed sm:max-w-[75%] ${
                      isClosed
                        ? isOwnSide
                          ? "border border-border bg-muted text-foreground/85"
                          : "border border-border bg-white/70 text-foreground/85"
                        : isOwnSide
                          ? "bg-primary text-primary-foreground shadow-xs"
                          : "border border-border bg-secondary/50 text-foreground"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{msg.message}</p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Composer */}
        <div className="border-t border-border bg-muted/20 p-4 sm:px-6 sm:py-5">
          {isClosed ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/50 px-4 py-3.5 text-center font-sans text-xs font-medium text-muted-foreground">
              <Lock className="size-3.5 shrink-0" />
              <span>
                {ticket.status === "RESOLVED"
                  ? "Messaging is disabled because this ticket has been resolved."
                  : ticket.status === "SPAM"
                    ? "Messaging is disabled while this ticket is marked as spam."
                    : "Messaging is disabled while this ticket is in trash."}
              </span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <textarea
                rows={3}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={sending}
                maxLength={2000}
                placeholder={
                  mode === "admin"
                    ? "Write a clear response to the user... (Ctrl+Enter to send)"
                    : "Write a reply to Festix Support... (Ctrl+Enter to send)"
                }
                className="w-full resize-none rounded-xl border border-input bg-white px-3.5 py-2.5 font-sans text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-[3px] focus:ring-ring/25 disabled:opacity-50"
              />

              <div className="flex items-center justify-between gap-3">
                <span className="font-sans text-[11px] text-muted-foreground">
                  {draft.trim().length}/2000 characters
                </span>

                <Button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="gap-2 rounded-xl bg-primary px-5 font-sans text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  {sending ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="size-3.5" />
                      {mode === "admin" ? "Send Reply" : "Send Message"}
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
