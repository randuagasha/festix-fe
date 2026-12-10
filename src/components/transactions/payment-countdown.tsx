"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { AlertCircle, Clock3 } from "lucide-react";
import { cn } from "@/lib/utils";

let currentNow = typeof window !== "undefined" ? Date.now() : 0;
let intervalId: number | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  currentNow = Date.now();
  listeners.forEach((listener) => listener());
}

function startTicker() {
  if (typeof window === "undefined") return;
  currentNow = Date.now();
  if (intervalId !== null) return;
  intervalId = window.setInterval(notifyListeners, 1000);
  window.addEventListener("focus", notifyListeners);
  document.addEventListener("visibilitychange", notifyListeners);
}

function stopTicker() {
  if (typeof window === "undefined") return;
  if (intervalId !== null) {
    window.clearInterval(intervalId);
    window.removeEventListener("focus", notifyListeners);
    document.removeEventListener("visibilitychange", notifyListeners);
    intervalId = null;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    startTicker();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stopTicker();
    }
  };
}

function subscribeNoop() {
  return () => {};
}

function getSnapshot() {
  return currentNow;
}

function getServerSnapshot() {
  return 0;
}

export function useNowTick(active: boolean): number {
  return useSyncExternalStore(
    active ? subscribe : subscribeNoop,
    getSnapshot,
    getServerSnapshot,
  );
}

export function parseExpiresAt(expiresAt?: string | null): number | null {
  if (!expiresAt) return null;
  const parsed = Date.parse(expiresAt);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatCountdown(remainingMs: number): string {
  const safeMs = Math.max(0, remainingMs);
  const totalSeconds = Math.ceil(safeMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, "0");

  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

interface PaymentCountdownProps {
  expiresAt?: string | null;
  paymentStatus: "PENDING" | "PAID" | "EXPIRED" | "FAILED" | string;
  onExpire?: () => void;
  className?: string;
}

export function PaymentCountdown({
  expiresAt,
  paymentStatus,
  onExpire,
  className,
}: PaymentCountdownProps) {
  const targetMs = parseExpiresAt(expiresAt);
  const isPending = paymentStatus === "PENDING";
  const now = useNowTick(isPending && targetMs !== null);
  const notifiedExpireRef = useRef<string | null>(null);

  const effectiveNow = now > 0 ? now : 0;
  const remainingMs =
    targetMs !== null && effectiveNow > 0 ? targetMs - effectiveNow : null;
  const isCountdownExpired =
    isPending && targetMs !== null && remainingMs !== null && remainingMs <= 0;

  useEffect(() => {
    if (!isCountdownExpired || !expiresAt) return;
    if (notifiedExpireRef.current === expiresAt) return;
    notifiedExpireRef.current = expiresAt;
    onExpire?.();
  }, [isCountdownExpired, expiresAt, onExpire]);

  if (!isPending) return null;

  if (targetMs === null) {
    return (
      <div
        className={cn(
          "inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted/50 px-2.5 py-1 text-[11px] font-sans text-muted-foreground",
          className,
        )}
      >
        <AlertCircle className="size-3.5 shrink-0" />
        <span>Batas waktu pembayaran tidak tersedia</span>
      </div>
    );
  }

  if (remainingMs === null) return null;

  if (remainingMs <= 0) {
    return (
      <div
        className={cn(
          "inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted/70 px-2.5 py-1 text-[11px] font-sans font-medium text-muted-foreground",
          className,
        )}
      >
        <AlertCircle className="size-3.5 shrink-0" />
        <span>Waktu pembayaran telah berakhir</span>
      </div>
    );
  }

  const isCritical = remainingMs <= 2 * 60 * 1000;
  const isWarning = !isCritical && remainingMs <= 5 * 60 * 1000;

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-sans transition-colors",
        isCritical
          ? "border-destructive/30 bg-destructive/10 text-destructive"
          : isWarning
            ? "border-orange-500/35 bg-orange-500/10 text-orange-700 dark:text-orange-400"
            : "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
        className,
      )}
    >
      <Clock3 className="size-3.5 shrink-0" />
      <span>Sisa waktu bayar</span>
      <span className="font-mono font-bold tabular-nums">
        {formatCountdown(remainingMs)}
      </span>
    </div>
  );
}
