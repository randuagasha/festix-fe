"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Cookies from "js-cookie";
import { API_URL } from "../../../api";
import {
  Bell,
  Building2,
  ChevronRight,
  CreditCard,
  HelpCircle,
  Lock,
  RotateCcw,
  Settings,
  Ticket,
  UserRound,
} from "lucide-react";

type MenuItem = {
  title: string;
  description: string;
  icon: typeof UserRound;
  href: string;
  badge?: string;
};

const baseMenuItems: MenuItem[] = [
  {
    title: "Personal Information",
    description: "Nama, email, lokasi, dan informasi akun",
    icon: UserRound,
    href: "/profile/edit",
  },
  {
    title: "My Tickets",
    description: "Lihat tiket dan riwayat event kamu",
    icon: Ticket,
    href: "/customers/my-tickets",
  },
  {
    title: "Refunds",
    description: "Pusat saldo, riwayat pengajuan, dan penarikan refund",
    icon: RotateCcw,
    href: "/profile/refunds",
  },
  {
    title: "Payment Methods",
    description: "Kelola metode pembayaran",
    icon: CreditCard,
    href: "/profile/payment",
  },
  {
    title: "Notifications",
    description: "Atur notifikasi dan pengingat event",
    icon: Bell,
    href: "/profile/notifications",
  },
  {
    title: "Security",
    description: "Password dan keamanan akun",
    icon: Lock,
    href: "/profile/security",
  },
  {
    title: "Preferences",
    description: "Atur preferensi pengalaman Festix",
    icon: Settings,
    href: "/profile/preferences",
  },
  {
    title: "Support Tickets",
    description: "Lihat laporan masalah dan percakapan dengan tim support",
    icon: HelpCircle,
    href: "/profile/support",
  },
];

type ProfileMenuProps = {
  onOpenPersonalInfo?: () => void;
  onOpenSecurity?: () => void;
};

export function ProfileMenu({
  onOpenPersonalInfo,
  onOpenSecurity,
}: ProfileMenuProps = {}) {
  const [isOrganizer, setIsOrganizer] = useState(false);

  useEffect(() => {
    async function checkOrganizer() {
      const token = Cookies.get("token");
      if (!token) return;

      try {
        const res = await fetch(`${API_URL}/organizer/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          if (data.status === "APPROVED") {
            setIsOrganizer(true);
          }
        }
      } catch {
        // ignore
      }
    }
    checkOrganizer();
  }, []);

  const menuItems = [
    ...(isOrganizer
      ? [
          {
            title: "Organizer Workspace",
            description: "Kelola event, tiket, check-in, dan tim kamu",
            icon: Building2,
            href: "/organizer/dashboard",
            badge: "Approved",
          },
        ]
      : []),
    ...baseMenuItems,
  ];

  return (
    <section>
      <div className="mb-4">
        <h2 className="font-heading text-xl font-bold">
          Account Settings
        </h2>

        <p className="mt-1 font-sans text-sm text-muted-foreground">
          Kelola akun dan preferensi kamu.
        </p>
      </div>

      <div className="overflow-hidden rounded-3xl border bg-card">
        {menuItems.map((item, index) => {
          const Icon = item.icon;
          const isPersonalInfo = item.title === "Personal Information";
          const isSecurity = item.title === "Security";

          const content = (
            <>
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="size-5" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-sans text-sm font-semibold">
                    {item.title}
                  </p>
                  {item.badge && (
                    <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-sans text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      {item.badge}
                    </span>
                  )}
                </div>

                <p className="mt-0.5 truncate font-sans text-xs text-muted-foreground">
                  {item.description}
                </p>
              </div>

              <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
            </>
          );

          const className = `group flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-muted/60 sm:px-6 ${
            index !== menuItems.length - 1 ? "border-b" : ""
          }`;

          if (isPersonalInfo && onOpenPersonalInfo) {
            return (
              <button
                key={item.title}
                type="button"
                onClick={onOpenPersonalInfo}
                className={className}
              >
                {content}
              </button>
            );
          }

          if (isSecurity && onOpenSecurity) {
            return (
              <button
                key={item.title}
                type="button"
                onClick={onOpenSecurity}
                className={className}
              >
                {content}
              </button>
            );
          }

          return (
            <Link
              key={item.title}
              href={item.href}
              className={className}
            >
              {content}
            </Link>
          );
        })}
      </div>
    </section>
  );
}