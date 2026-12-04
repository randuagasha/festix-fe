"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  LifeBuoy,
  Loader2,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { createSupportTicket } from "@/lib/support-api";
import { SupportGuidelinesAlert } from "@/components/support/support-guidelines-alert";
import type { SupportTicketItem } from "@/lib/support-types";

type CreateSupportTicketDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (ticket: SupportTicketItem) => void;
};

export function CreateSupportTicketDialog({
  open,
  onOpenChange,
  onCreated,
}: CreateSupportTicketDialogProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdTicket, setCreatedTicket] = useState<SupportTicketItem | null>(
    null,
  );

  function handleOpenChange(nextOpen: boolean) {
    onOpenChange(nextOpen);
    if (!nextOpen) {
      setTimeout(() => {
        setError(null);
        if (createdTicket) {
          setCreatedTicket(null);
          setTitle("");
          setDescription("");
        }
      }, 150);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();

    if (trimmedTitle.length < 3) {
      setError("Please enter a problem title (at least 3 characters).");
      return;
    }
    if (trimmedDescription.length < 10) {
      setError(
        "Please describe your issue in more detail (at least 10 characters).",
      );
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await createSupportTicket({
        title: trimmedTitle,
        description: trimmedDescription,
      });
      setCreatedTicket(res.ticket);
      toast.success("Support ticket submitted");
      onCreated?.(res.ticket);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to submit support ticket";
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  function handleCreateAnother() {
    setCreatedTicket(null);
    setTitle("");
    setDescription("");
    setError(null);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogPopup className="max-w-lg p-0 overflow-hidden rounded-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-border bg-card px-6 py-5">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <LifeBuoy className="size-5" />
            </div>
            <div>
              <DialogTitle className="font-heading text-lg font-bold text-foreground">
                How can we help?
              </DialogTitle>
              <DialogDescription className="mt-0.5 font-sans text-xs text-muted-foreground">
                Send a report to Festix Support. Our admin team will respond
                directly in your ticket thread.
              </DialogDescription>
            </div>
          </div>

          <DialogClose
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Close support dialog"
                className="rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </Button>
            }
          />
        </div>

        {createdTicket ? (
          <div className="space-y-5 p-6">
            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/8 p-5 text-center">
              <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600">
                <CheckCircle2 className="size-6" />
              </div>
              <p className="font-mono text-xs font-bold text-primary">
                {createdTicket.ticketNumber}
              </p>
              <h3 className="mt-1 font-heading text-base font-bold text-foreground">
                Support Ticket Submitted
              </h3>
              <p className="mt-1.5 font-sans text-xs leading-relaxed text-muted-foreground">
                We&apos;ve received &ldquo;{createdTicket.title}&rdquo;. You can
                track updates and continue the conversation anytime from your
                profile.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Button
                nativeButton={false}
                render={
                  <Link
                    href={`/profile/support/${createdTicket.id}`}
                    onClick={() => handleOpenChange(false)}
                  />
                }
                className="flex-1 gap-2 rounded-xl bg-primary font-sans text-xs font-semibold text-primary-foreground hover:bg-primary/90"
              >
                Open Conversation
                <ArrowRight className="size-3.5" />
              </Button>
              <Button
                nativeButton={false}
                variant="outline"
                render={
                  <Link
                    href="/profile/support"
                    onClick={() => handleOpenChange(false)}
                  />
                }
                className="flex-1 rounded-xl font-sans text-xs font-semibold"
              >
                View My Tickets
              </Button>
            </div>

            <div className="text-center">
              <button
                type="button"
                onClick={handleCreateAnother}
                className="font-sans text-xs font-medium text-muted-foreground hover:text-primary hover:underline"
              >
                Submit another report
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 p-6">
            <SupportGuidelinesAlert compact />

            {error && (
              <div className="rounded-xl border border-destructive/25 bg-destructive/10 px-3.5 py-2.5 font-sans text-xs font-medium text-destructive">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label
                htmlFor="support-ticket-title"
                className="font-sans text-xs font-semibold text-foreground"
              >
                Problem Title *
              </Label>
              <Input
                id="support-ticket-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Payment verified but e-ticket has not appeared"
                maxLength={150}
                disabled={submitting}
                className="h-11 rounded-xl font-sans text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="support-ticket-description"
                  className="font-sans text-xs font-semibold text-foreground"
                >
                  Describe the Issue *
                </Label>
                <span className="font-sans text-[11px] text-muted-foreground">
                  {description.trim().length}/3000
                </span>
              </div>
              <textarea
                id="support-ticket-description"
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Include order number, event name, or details so our team can assist faster..."
                maxLength={3000}
                disabled={submitting}
                className="w-full resize-y rounded-xl border border-input bg-transparent px-3.5 py-2.5 font-sans text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-[3px] focus:ring-ring/30 disabled:opacity-50"
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <Link
                href="/profile/support"
                onClick={() => handleOpenChange(false)}
                className="font-sans text-xs font-medium text-primary hover:underline"
              >
                View existing tickets
              </Link>

              <div className="flex items-center gap-2">
                <DialogClose
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={submitting}
                      className="rounded-xl font-sans text-xs font-medium"
                    >
                      Cancel
                    </Button>
                  }
                />
                <Button
                  type="submit"
                  disabled={submitting}
                  className="gap-2 rounded-xl bg-primary px-5 font-sans text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    "Submit Report"
                  )}
                </Button>
              </div>
            </div>
          </form>
        )}
      </DialogPopup>
    </Dialog>
  );
}
