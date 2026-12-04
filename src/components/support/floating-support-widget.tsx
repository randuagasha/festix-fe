"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Cookies from "js-cookie";
import { LifeBuoy } from "lucide-react";
import { getMe } from "@/lib/auth-api";
import {
  fetchMySupportUnreadCount,
  SUPPORT_UPDATED_EVENT,
} from "@/lib/support-api";
import { CreateSupportTicketDialog } from "@/components/support/create-support-ticket-dialog";

const HIDDEN_PREFIXES = [
  "/auth",
  "/landing-page",
  "/restricted",
  "/admin",
  "/staff",
];

function isExcludedRoute(pathname: string | null): boolean {
  if (!pathname || pathname === "/") return true;
  return HIDDEN_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function FloatingSupportWidget() {
  const pathname = usePathname();
  const [eligible, setEligible] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hiddenRoute = isExcludedRoute(pathname);

  const loadUnread = useCallback(async () => {
    const token = Cookies.get("token");
    if (!token) {
      setUnreadCount(0);
      return;
    }

    try {
      const summary = await fetchMySupportUnreadCount();
      setUnreadCount(summary.unreadCount || 0);
    } catch {
      // Ignore transient network errors during background poll
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function verifyUserAndUnread() {
      if (hiddenRoute) {
        if (active) {
          setEligible(false);
          setUnreadCount(0);
        }
        return;
      }

      const token = Cookies.get("token");
      if (!token) {
        if (active) {
          setEligible(false);
          setUnreadCount(0);
        }
        return;
      }

      const user = await getMe();
      if (!active) return;

      if (!user || user.role === "STAFF") {
        setEligible(false);
        setUnreadCount(0);
        return;
      }

      setEligible(true);
      await loadUnread();
    }

    verifyUserAndUnread();

    return () => {
      active = false;
    };
  }, [pathname, hiddenRoute, loadUnread]);

  // Listen for support updates and poll periodically while active
  useEffect(() => {
    if (!eligible || hiddenRoute) return;

    function handleSupportUpdated() {
      void loadUnread();
    }

    window.addEventListener(SUPPORT_UPDATED_EVENT, handleSupportUpdated);

    const intervalId = setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadUnread();
      }
    }, 20000);

    return () => {
      window.removeEventListener(SUPPORT_UPDATED_EVENT, handleSupportUpdated);
      clearInterval(intervalId);
    };
  }, [eligible, hiddenRoute, loadUnread]);

  // Respect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => setReducedMotion(mediaQuery.matches);
    syncPreference();

    mediaQuery.addEventListener("change", syncPreference);
    return () => {
      mediaQuery.removeEventListener("change", syncPreference);
    };
  }, []);

  // Horizontal slide-out while scrolling, slide back in when scrolling stops
  useEffect(() => {
    if (!eligible || hiddenRoute || reducedMotion || modalOpen) {
      return;
    }

    function handleScroll() {
      setIsScrolling(true);
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
      scrollTimeoutRef.current = setTimeout(() => {
        setIsScrolling(false);
        scrollTimeoutRef.current = null;
      }, 220);
    }

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
        scrollTimeoutRef.current = null;
      }
    };
  }, [eligible, hiddenRoute, reducedMotion, modalOpen]);

  if (!eligible || hiddenRoute) {
    return null;
  }

  const badgeLabel = unreadCount > 9 ? "9+" : String(unreadCount);
  const shouldSlideOut = !reducedMotion && !modalOpen && isScrolling;

  return (
    <>
      <div
        className={`fixed bottom-6 right-6 z-40 ${
          reducedMotion ? "" : "transition-all duration-300 ease-out"
        } ${
          shouldSlideOut
            ? "translate-x-28 opacity-0 pointer-events-none"
            : "translate-x-0 opacity-100"
        }`}
      >
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          aria-label={
            unreadCount > 0
              ? `Open Festix Support (${unreadCount} unread replies)`
              : "Open Festix Support"
          }
          className="group relative flex h-12 items-center gap-2.5 rounded-full border border-primary/20 bg-primary px-4 text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:bg-primary/90 hover:shadow-xl active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <LifeBuoy className="size-5 shrink-0 transition-transform duration-200 group-hover:rotate-12" />
          <span className="font-sans text-xs font-semibold tracking-tight pr-0.5">
            Support
          </span>

          {unreadCount > 0 && (
            <span
              aria-live="polite"
              className="absolute -right-1.5 -top-1.5 flex min-w-5 h-5 items-center justify-center rounded-full border-2 border-white bg-destructive px-1 font-sans text-[10px] font-bold leading-none text-white shadow-xs"
            >
              {badgeLabel}
            </span>
          )}
        </button>
      </div>

      <CreateSupportTicketDialog
        open={modalOpen}
        onOpenChange={(next) => {
          setModalOpen(next);
          if (!next) {
            setIsScrolling(false);
          }
        }}
        onCreated={() => {
          void loadUnread();
        }}
      />
    </>
  );
}
