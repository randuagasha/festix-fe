"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  Flag,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { SupportConversationView } from "@/components/support/support-conversation-view";
import {
  dismissAdminPotentialSpam,
  fetchAdminSupportTicketDetail,
  markAdminSupportTicketRead,
  moveAdminTicketToSpam,
  replyAdminSupportTicket,
  resolveAdminSupportTicket,
  restoreAdminSupportTicket,
  setAdminUserSupportFlag,
  trashAdminSupportTicket,
} from "@/lib/support-api";
import type {
  SupportAbuseLabel,
  SupportTicketDetail,
} from "@/lib/support-types";

export function AdminSupportDetail({ ticketId }: { ticketId: string }) {
  const [ticket, setTicket] = useState<SupportTicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resolveOpen, setResolveOpen] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [moderating, setModerating] = useState(false);
  const [flaggingUser, setFlaggingUser] = useState(false);

  const loadTicket = useCallback(
    async (markRead = false) => {
      try {
        const data = await fetchAdminSupportTicketDetail(ticketId);
        setTicket(data);
        setError(null);

        if (markRead && (data.unreadCount > 0 || data.adminReadAt === null)) {
          await markAdminSupportTicketRead(ticketId);
          setTicket((prev) =>
            prev
              ? {
                  ...prev,
                  unreadCount: 0,
                  adminReadAt: prev.adminReadAt ?? new Date().toISOString(),
                }
              : prev,
          );
        }
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load support ticket",
        );
      } finally {
        setLoading(false);
      }
    },
    [ticketId],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadTicket(true);
    }, 0);
    return () => clearTimeout(timer);
  }, [loadTicket]);

  // Poll active conversations so new incoming user messages appear automatically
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

  async function handleReply(message: string) {
    try {
      const res = await replyAdminSupportTicket(ticketId, message);
      setTicket((prev) =>
        prev
          ? {
              ...prev,
              status: res.ticketStatus,
              lastMessageAt: res.data.createdAt,
              messages: [...prev.messages, res.data],
            }
          : prev,
      );
      toast.success("Reply sent to user");
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to send reply";
      toast.error(msg);
      throw err;
    }
  }

  async function handleConfirmResolve() {
    if (resolving) return;
    setResolving(true);
    try {
      const res = await resolveAdminSupportTicket(ticketId);
      setTicket((prev) =>
        prev
          ? {
              ...prev,
              status: res.ticket.status,
              resolvedAt: res.ticket.resolvedAt,
              resolvedById: res.ticket.resolvedById,
            }
          : prev,
      );
      setResolveOpen(false);
      toast.success("Support ticket marked as resolved");
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to resolve ticket",
      );
    } finally {
      setResolving(false);
    }
  }

  async function handleDismissPotentialSpam() {
    if (!ticket || moderating) return;
    setModerating(true);
    try {
      await dismissAdminPotentialSpam(ticket.id);
      setTicket((prev) =>
        prev
          ? { ...prev, isPotentialSpam: false, potentialSpamLabel: null }
          : prev,
      );
      toast.success("Potential spam label dismissed");
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to dismiss spam label",
      );
    } finally {
      setModerating(false);
    }
  }

  async function handleMoveToSpam() {
    if (!ticket || moderating) return;
    setModerating(true);
    try {
      const res = await moveAdminTicketToSpam(ticket.id);
      setTicket((prev) =>
        prev ? { ...prev, status: res.ticket.status } : prev,
      );
      toast.success("Ticket moved to spam");
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to move ticket to spam",
      );
    } finally {
      setModerating(false);
    }
  }

  async function handleConfirmTrash() {
    if (!ticket || moderating) return;
    setModerating(true);
    try {
      const res = await trashAdminSupportTicket(ticket.id);
      setTicket((prev) =>
        prev ? { ...prev, status: res.ticket.status } : prev,
      );
      setTrashOpen(false);
      toast.success("Ticket moved to trash");
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to trash ticket",
      );
    } finally {
      setModerating(false);
    }
  }

  async function handleRestoreTicket() {
    if (!ticket || moderating) return;
    setModerating(true);
    try {
      const res = await restoreAdminSupportTicket(ticket.id);
      setTicket((prev) =>
        prev
          ? {
              ...prev,
              status: res.ticket.status,
              resolvedAt: null,
              resolvedById: null,
            }
          : prev,
      );
      toast.success("Ticket restored to open inbox");
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to restore ticket",
      );
    } finally {
      setModerating(false);
    }
  }

  async function handleSetUserFlag(label: SupportAbuseLabel | null) {
    if (!ticket || flaggingUser) return;
    setFlaggingUser(true);
    try {
      const res = await setAdminUserSupportFlag(ticket.user.id, label);
      setTicket((prev) =>
        prev
          ? {
              ...prev,
              user: {
                ...prev.user,
                supportFlagLabel: res.user.supportFlagLabel,
                supportFlaggedAt: res.user.supportFlaggedAt,
              },
            }
          : prev,
      );
      toast.success(
        label
          ? `User labeled as ${label === "TROLL" ? "Troll" : "Spam"}`
          : "User support flag cleared",
      );
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update user flag",
      );
    } finally {
      setFlaggingUser(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/admin/support"
          className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft className="size-4" />
          Back to Support Inbox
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
          <div className="h-48 animate-pulse rounded-2xl border bg-card" />
          <div className="h-80 animate-pulse rounded-2xl border bg-card" />
        </div>
      ) : error || !ticket ? (
        <div className="rounded-3xl border border-destructive/20 bg-destructive/5 p-8 text-center">
          <AlertCircle className="mx-auto size-8 text-destructive" />
          <h2 className="mt-2 font-heading text-base font-bold text-foreground">
            Unable to load ticket
          </h2>
          <p className="mt-1 font-sans text-xs text-muted-foreground">
            {error || "Support ticket not found."}
          </p>
        </div>
      ) : (
        <SupportConversationView
          ticket={ticket}
          mode="admin"
          onSendMessage={handleReply}
          headerBadges={
            ticket.isPotentialSpam ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-destructive/30 bg-destructive/10 py-0.5 pl-2.5 pr-1 font-sans text-[11px] font-bold text-destructive">
                <ShieldAlert className="size-3 shrink-0" />
                <span>
                  Potential{" "}
                  {ticket.potentialSpamLabel === "TROLL"
                    ? "Troll / Spam"
                    : "Spam"}
                </span>
                <button
                  type="button"
                  onClick={() => void handleDismissPotentialSpam()}
                  disabled={moderating}
                  aria-label="Dismiss potential spam label"
                  title="Dismiss potential spam warning"
                  className="ml-0.5 inline-flex size-4 items-center justify-center rounded-full hover:bg-destructive/20 disabled:opacity-50"
                >
                  <X className="size-2.5" />
                </button>
              </span>
            ) : null
          }
          userExtraMeta={
            ticket.user.role !== "ADMIN" ? (
              <div className="ml-auto flex flex-wrap items-center gap-1.5">
                {ticket.user.supportFlagLabel && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                    <Flag className="size-3" />
                    Flagged:{" "}
                    {ticket.user.supportFlagLabel === "TROLL"
                      ? "Troll"
                      : "Spam"}
                  </span>
                )}
                {ticket.user.supportFlagLabel !== "TROLL" && (
                  <button
                    type="button"
                    disabled={flaggingUser}
                    onClick={() => void handleSetUserFlag("TROLL")}
                    className="rounded-lg border border-border bg-white px-2 py-0.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-amber-500/40 hover:text-amber-700 disabled:opacity-50"
                  >
                    Flag Troll
                  </button>
                )}
                {ticket.user.supportFlagLabel !== "SPAM" && (
                  <button
                    type="button"
                    disabled={flaggingUser}
                    onClick={() => void handleSetUserFlag("SPAM")}
                    className="rounded-lg border border-border bg-white px-2 py-0.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-amber-500/40 hover:text-amber-700 disabled:opacity-50"
                  >
                    Flag Spam
                  </button>
                )}
                {ticket.user.supportFlagLabel && (
                  <button
                    type="button"
                    disabled={flaggingUser}
                    onClick={() => void handleSetUserFlag(null)}
                    className="rounded-lg border border-border bg-white px-2 py-0.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground disabled:opacity-50"
                  >
                    Clear Flag
                  </button>
                )}
              </div>
            ) : null
          }
          headerActions={
            <div className="flex flex-wrap items-center gap-2">
              {(ticket.status === "OPEN" ||
                ticket.status === "IN_PROGRESS") && (
                <Button
                  type="button"
                  size="sm"
                  disabled={moderating}
                  onClick={() => setResolveOpen(true)}
                  className="gap-1.5 rounded-xl bg-emerald-600 px-3.5 font-sans text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="size-3.5" />
                  Resolve
                </Button>
              )}

              {(ticket.status === "OPEN" ||
                ticket.status === "IN_PROGRESS") && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={moderating}
                  onClick={() => void handleMoveToSpam()}
                  className="gap-1.5 rounded-xl border-amber-500/35 px-3 font-sans text-xs font-semibold text-amber-700 hover:bg-amber-500/10 hover:text-amber-800"
                >
                  <ShieldAlert className="size-3.5" />
                  Spam
                </Button>
              )}

              {(ticket.status === "SPAM" || ticket.status === "TRASHED") && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={moderating}
                  onClick={() => void handleRestoreTicket()}
                  className="gap-1.5 rounded-xl px-3 font-sans text-xs font-semibold"
                >
                  <RotateCcw className="size-3.5" />
                  Restore
                </Button>
              )}

              {ticket.status !== "TRASHED" && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={moderating}
                  onClick={() => setTrashOpen(true)}
                  className="gap-1.5 rounded-xl border-destructive/30 px-3 font-sans text-xs font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                  Trash
                </Button>
              )}
            </div>
          }
        />
      )}

      <Dialog open={resolveOpen} onOpenChange={setResolveOpen}>
        <DialogPopup className="max-w-md rounded-2xl p-6">
          <DialogTitle className="font-heading text-lg font-bold text-foreground">
            Resolve Support Ticket?
          </DialogTitle>
          <DialogDescription className="mt-2 font-sans text-xs leading-relaxed text-muted-foreground">
            Marking{" "}
            <strong className="font-semibold text-foreground">
              {ticket?.ticketNumber}
            </strong>{" "}
            as resolved will close the conversation so neither the user nor
            administrators can send additional messages. The full ticket and
            conversation history will remain accessible.
          </DialogDescription>

          <div className="mt-6 flex items-center justify-end gap-2.5">
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="outline"
                  disabled={resolving}
                  className="rounded-xl font-sans text-xs font-semibold"
                >
                  Cancel
                </Button>
              }
            />
            <Button
              type="button"
              disabled={resolving}
              onClick={() => void handleConfirmResolve()}
              className="gap-1.5 rounded-xl bg-emerald-600 px-4 font-sans text-xs font-semibold text-white hover:bg-emerald-700"
            >
              {resolving ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  Resolving...
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-3.5" />
                  Confirm Resolve
                </>
              )}
            </Button>
          </div>
        </DialogPopup>
      </Dialog>

      <Dialog open={trashOpen} onOpenChange={setTrashOpen}>
        <DialogPopup className="max-w-md rounded-2xl p-6">
          <DialogTitle className="font-heading text-lg font-bold text-foreground">
            Move Ticket to Trash?
          </DialogTitle>
          <DialogDescription className="mt-2 font-sans text-xs leading-relaxed text-muted-foreground">
            Moving{" "}
            <strong className="font-semibold text-foreground">
              {ticket?.ticketNumber}
            </strong>{" "}
            to trash removes it from the active inbox and hides it from the
            user&apos;s ticket list. You can still view or restore it from the
            Trashed filter.
          </DialogDescription>

          <div className="mt-6 flex items-center justify-end gap-2.5">
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="outline"
                  disabled={moderating}
                  className="rounded-xl font-sans text-xs font-semibold"
                >
                  Cancel
                </Button>
              }
            />
            <Button
              type="button"
              disabled={moderating}
              onClick={() => void handleConfirmTrash()}
              className="gap-1.5 rounded-xl bg-destructive px-4 font-sans text-xs font-semibold text-white hover:bg-destructive/90"
            >
              {moderating ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  Moving...
                </>
              ) : (
                <>
                  <Trash2 className="size-3.5" />
                  Move to Trash
                </>
              )}
            </Button>
          </div>
        </DialogPopup>
      </Dialog>
    </div>
  );
}
