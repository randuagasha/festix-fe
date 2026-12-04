"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import { toast } from "sonner";
import {
  LayoutDashboard,
  LifeBuoy,
  Calendar,
  Building2,
  Users,
  Receipt,
  RotateCcw,
  Ticket,
  Tag,
  Shield,
  ScrollText,
  User as UserIcon,
  House,
  LogOut,
} from "lucide-react";
import {
  WorkspaceSidebar,
  type WorkspaceNavGroup,
  type WorkspaceProfileMenuItem,
} from "@/components/ui/workspace-sidebar";
import { getMe, type CurrentUser } from "@/lib/auth-api";
import { fetchAdminOrganizers } from "@/components/admin/organizers/organizers-api";
import { fetchAdminRefunds } from "@/lib/refund-api";
import {
  ADMIN_SUPPORT_UPDATED_EVENT,
  fetchAdminSupportStats,
} from "@/lib/support-api";

export function AdminSidebar() {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [pendingOrganizersCount, setPendingOrganizersCount] = useState<number>(0);
  const [pendingRefundsCount, setPendingRefundsCount] = useState<number>(0);
  const [unreadSupportCount, setUnreadSupportCount] = useState<number>(0);

  useEffect(() => {
    let active = true;

    async function loadData() {
      // Load current user profile
      const userData = await getMe();
      if (active && userData) {
        setUser(userData);
      }

      // Load pending organizer count for contextual badge
      try {
        const response = await fetchAdminOrganizers({
          status: "PENDING",
          limit: 1,
        });
        if (active && response?.meta?.total) {
          setPendingOrganizersCount(response.meta.total);
        }
      } catch {
        // Silently ignore if offline or unauthorized
      }

      // Load pending refunds count for contextual badge
      try {
        const refundRes = await fetchAdminRefunds({
          status: "PENDING_APPROVAL",
          limit: 1,
        });
        if (active && refundRes?.meta?.total) {
          setPendingRefundsCount(refundRes.meta.total);
        }
      } catch {
        // Silently ignore
      }

      // Load unread support tickets count for contextual badge
      try {
        const supportStats = await fetchAdminSupportStats();
        if (active) {
          setUnreadSupportCount(supportStats.unreadTickets || 0);
        }
      } catch {
        // Silently ignore
      }
    }

    loadData();

    async function refreshSupportBadge() {
      try {
        const supportStats = await fetchAdminSupportStats();
        if (active) {
          setUnreadSupportCount(supportStats.unreadTickets || 0);
        }
      } catch {
        // Silently ignore
      }
    }

    window.addEventListener(ADMIN_SUPPORT_UPDATED_EVENT, refreshSupportBadge);
    const intervalId = setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshSupportBadge();
      }
    }, 20000);

    return () => {
      active = false;
      window.removeEventListener(ADMIN_SUPPORT_UPDATED_EVENT, refreshSupportBadge);
      clearInterval(intervalId);
    };
  }, []);

  function handleLogout() {
    Cookies.remove("token");
    toast.success("Logged out successfully");
    router.push("/auth/login");
  }

  const navGroups: WorkspaceNavGroup[] = [
    {
      label: "Overview",
      items: [
        {
          label: "Dashboard",
          href: "/admin/dashboard",
          icon: LayoutDashboard,
          exactMatch: true,
        },
      ],
    },
    {
      label: "Management",
      items: [
        {
          label: "Support Tickets",
          href: "/admin/support",
          icon: LifeBuoy,
          badge: unreadSupportCount > 0 ? unreadSupportCount : undefined,
          badgeVariant: "amber",
        },
        { label: "Events", href: "/admin/events", icon: Calendar },
        {
          label: "Organizers",
          href: "/admin/organizers",
          icon: Building2,
          badge: pendingOrganizersCount > 0 ? pendingOrganizersCount : undefined,
          badgeVariant: "amber",
        },
        { label: "Users", href: "/admin/users", icon: Users },
        { label: "Orders", href: "/admin/orders", icon: Receipt },
        {
          label: "Refunds",
          href: "/admin/refunds",
          icon: RotateCcw,
          badge: pendingRefundsCount > 0 ? pendingRefundsCount : undefined,
          badgeVariant: "amber",
        },
        { label: "Tickets", href: "/admin/tickets", icon: Ticket },
        { label: "Categories", href: "/admin/categories", icon: Tag },
        { label: "Staff", href: "/admin/staff", icon: Shield },
      ],
    },
    {
      label: "System",
      items: [
        { label: "Audit Logs", href: "/admin/audit-logs", icon: ScrollText },
      ],
    },
  ];

  const profileMenuItems: WorkspaceProfileMenuItem[] = [
    {
      label: "My Profile",
      icon: UserIcon,
      onClick: () => router.push("/profile"),
    },
    {
      label: "Go to Home",
      icon: House,
      onClick: () => router.push("/"),
    },
    {
      label: "Log out",
      icon: LogOut,
      destructive: true,
      onClick: handleLogout,
    },
  ];

  const displayName =
    user?.fullName || (user?.email ? user.email.split("@")[0] : "Admin");

  return (
    <WorkspaceSidebar
      workspaceType="admin"
      brand={{
        title: "Tixora",
        subtitle: "Admin Workspace",
        href: "/admin/dashboard",
        logoIcon: Shield,
      }}
      navGroups={navGroups}
      user={{
        name: displayName,
        email: user?.email || "admin@tixora.com",
        subtitle: user?.role || "ADMIN",
        avatar: user?.avatar,
      }}
      profileMenuItems={profileMenuItems}
    />
  );
}
