"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  dismissMySupportAlert,
  fetchMySupportUnreadCount,
  SUPPORT_UPDATED_EVENT,
} from "@/lib/support-api";
import type { SupportAbuseLabel } from "@/lib/support-types";

export function SupportGuidelinesAlert({
  compact = false,
}: {
  compact?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const [flagLabel, setFlagLabel] = useState<SupportAbuseLabel | null>(null);
  const [dismissing, setDismissing] = useState(false);

  const loadAlertState = useCallback(async () => {
    try {
      const summary = await fetchMySupportUnreadCount();
      setFlagLabel(summary.supportFlagLabel ?? null);
      setVisible(Boolean(summary.showSupportWarning));
    } catch {
      // Unauthenticated or transient error: keep hidden
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadAlertState();
    }, 0);

    function handleUpdate() {
      void loadAlertState();
    }

    window.addEventListener(SUPPORT_UPDATED_EVENT, handleUpdate);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(SUPPORT_UPDATED_EVENT, handleUpdate);
    };
  }, [loadAlertState]);

  async function handleDismiss() {
    if (dismissing) return;
    setDismissing(true);
    setVisible(false);
    try {
      await dismissMySupportAlert();
    } catch {
      // Keep closed for current session even if network request fails
    } finally {
      setDismissing(false);
    }
  }

  if (!visible) return null;

  const isFlagged = Boolean(flagLabel);

  return (
    <div
      role="alert"
      className={`relative flex items-start justify-between gap-3 rounded-2xl border ${
        isFlagged
          ? "border-destructive/30 bg-destructive/8 text-foreground"
          : "border-amber-500/35 bg-amber-500/10 text-foreground"
      } ${compact ? "px-3.5 py-3 text-xs" : "px-4 py-3.5 text-sm"}`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <AlertTriangle
          className={`mt-0.5 size-4 shrink-0 ${
            isFlagged
              ? "text-destructive"
              : "text-amber-600 dark:text-amber-400"
          }`}
        />
        <div className="space-y-1 min-w-0">
          <p className="font-heading text-xs font-bold text-foreground sm:text-sm">
            {isFlagged
              ? `Account Notice (${flagLabel === "TROLL" ? "Troll" : "Spam"} Warning)`
              : "Support Ticket Guidelines — What Not To Submit"}
          </p>
          <p className="font-sans text-xs leading-relaxed text-muted-foreground">
            Please only submit genuine issues with clear details. Do not send
            spam, joke/troll messages, abusive language, or repeated duplicate
            reports — misused reports may be moved to spam or trashed without
            reply.
          </p>
        </div>
      </div>

      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Close support notice"
        onClick={() => void handleDismiss()}
        disabled={dismissing}
        className="shrink-0 rounded-lg text-muted-foreground hover:text-foreground"
      >
        <X className="size-4" />
      </Button>
    </div>
  );
}
