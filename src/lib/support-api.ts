import Cookies from "js-cookie";
import { API_URL } from "../../api";
import { adminFetch } from "./admin-api";
import type { PaginatedResponse } from "./admin-types";
import type {
  SupportAbuseLabel,
  SupportAdminStats,
  SupportMessageItem,
  SupportTicketDetail,
  SupportTicketItem,
  SupportTicketStatus,
  SupportUnreadSummary,
} from "./support-types";

export const SUPPORT_UPDATED_EVENT = "festix:support-updated";
export const ADMIN_SUPPORT_UPDATED_EVENT = "festix:admin-support-updated";

export function notifySupportUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SUPPORT_UPDATED_EVENT));
  }
}

export function notifyAdminSupportUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(ADMIN_SUPPORT_UPDATED_EVENT));
  }
}

function getBaseUrl(): string {
  return API_URL || "http://localhost:8000";
}

function getAuthHeaders(): HeadersInit {
  const token = Cookies.get("token");
  if (!token) {
    throw new Error("UNAUTHENTICATED");
  }
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

function parseErrorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object" && "message" in data) {
    const msg = (data as { message?: unknown }).message;
    if (typeof msg === "string") return msg;
    if (Array.isArray(msg)) return msg.join(", ");
  }
  return fallback;
}

// ==========================================
// USER / ORGANIZER SUPPORT APIS
// ==========================================

export async function createSupportTicket(payload: {
  title: string;
  description: string;
}): Promise<{ message: string; ticket: SupportTicketItem }> {
  const res = await fetch(`${getBaseUrl()}/support/tickets`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });

  if (res.status === 401) {
    Cookies.remove("token");
    throw new Error("UNAUTHENTICATED");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(parseErrorMessage(data, `Failed to submit ticket (${res.status})`));
  }

  notifySupportUpdated();
  notifyAdminSupportUpdated();
  return data;
}

export interface FetchSupportTicketsParams {
  page?: number;
  limit?: number;
  status?: SupportTicketStatus;
  search?: string;
}

export async function fetchMySupportTickets(
  params: FetchSupportTicketsParams = {},
): Promise<PaginatedResponse<SupportTicketItem>> {
  const query = new URLSearchParams();
  if (params.page) query.set("page", params.page.toString());
  if (params.limit) query.set("limit", params.limit.toString());
  if (params.status) query.set("status", params.status);
  if (params.search?.trim()) query.set("search", params.search.trim());

  const qs = query.toString();
  const res = await fetch(
    `${getBaseUrl()}/support/tickets/my${qs ? `?${qs}` : ""}`,
    {
      headers: getAuthHeaders(),
      cache: "no-store",
    },
  );

  if (res.status === 401) {
    Cookies.remove("token");
    throw new Error("UNAUTHENTICATED");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(parseErrorMessage(data, `Failed to load support tickets (${res.status})`));
  }

  return data;
}

export async function fetchMySupportUnreadCount(): Promise<SupportUnreadSummary> {
  const res = await fetch(`${getBaseUrl()}/support/tickets/unread-count`, {
    headers: getAuthHeaders(),
    cache: "no-store",
  });

  if (res.status === 401) {
    Cookies.remove("token");
    throw new Error("UNAUTHENTICATED");
  }

  if (!res.ok) {
    throw new Error(`Failed to fetch unread count (${res.status})`);
  }

  return res.json();
}

export async function fetchMySupportTicketDetail(
  ticketId: string,
): Promise<SupportTicketDetail> {
  const res = await fetch(
    `${getBaseUrl()}/support/tickets/${encodeURIComponent(ticketId)}`,
    {
      headers: getAuthHeaders(),
      cache: "no-store",
    },
  );

  if (res.status === 401) {
    Cookies.remove("token");
    throw new Error("UNAUTHENTICATED");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(parseErrorMessage(data, `Failed to load ticket (${res.status})`));
  }

  return data;
}

export async function sendMySupportMessage(
  ticketId: string,
  message: string,
): Promise<{ message: string; data: SupportMessageItem }> {
  const res = await fetch(
    `${getBaseUrl()}/support/tickets/${encodeURIComponent(ticketId)}/messages`,
    {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ message }),
    },
  );

  if (res.status === 401) {
    Cookies.remove("token");
    throw new Error("UNAUTHENTICATED");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(parseErrorMessage(data, `Failed to send message (${res.status})`));
  }

  notifySupportUpdated();
  notifyAdminSupportUpdated();
  return data;
}

export async function markMySupportTicketRead(
  ticketId: string,
): Promise<{ message: string; updatedCount: number }> {
  const res = await fetch(
    `${getBaseUrl()}/support/tickets/${encodeURIComponent(ticketId)}/read`,
    {
      method: "PATCH",
      headers: getAuthHeaders(),
    },
  );

  if (res.status === 401) {
    Cookies.remove("token");
    throw new Error("UNAUTHENTICATED");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(parseErrorMessage(data, `Failed to mark read (${res.status})`));
  }

  notifySupportUpdated();
  return data;
}

export async function dismissMySupportAlert(): Promise<{
  message: string;
  supportAlertDismissedAt: string;
}> {
  const res = await fetch(`${getBaseUrl()}/support/tickets/alert/dismiss`, {
    method: "PATCH",
    headers: getAuthHeaders(),
  });

  if (res.status === 401) {
    Cookies.remove("token");
    throw new Error("UNAUTHENTICATED");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      parseErrorMessage(data, `Failed to dismiss notice (${res.status})`),
    );
  }

  notifySupportUpdated();
  return data;
}

// ==========================================
// ADMIN SUPPORT APIS
// ==========================================

export async function fetchAdminSupportStats(): Promise<SupportAdminStats> {
  return adminFetch<SupportAdminStats>("/support/admin/stats");
}

export async function fetchAdminSupportTickets(
  params: FetchSupportTicketsParams = {},
): Promise<PaginatedResponse<SupportTicketItem>> {
  const query = new URLSearchParams();
  if (params.page) query.set("page", params.page.toString());
  if (params.limit) query.set("limit", params.limit.toString());
  if (params.status) query.set("status", params.status);
  if (params.search?.trim()) query.set("search", params.search.trim());

  const qs = query.toString();
  return adminFetch<PaginatedResponse<SupportTicketItem>>(
    `/support/admin/tickets${qs ? `?${qs}` : ""}`,
  );
}

export async function fetchAdminSupportTicketDetail(
  ticketId: string,
): Promise<SupportTicketDetail> {
  return adminFetch<SupportTicketDetail>(
    `/support/admin/tickets/${encodeURIComponent(ticketId)}`,
  );
}

export async function replyAdminSupportTicket(
  ticketId: string,
  message: string,
): Promise<{
  message: string;
  data: SupportMessageItem;
  ticketStatus: SupportTicketStatus;
}> {
  const res = await adminFetch<{
    message: string;
    data: SupportMessageItem;
    ticketStatus: SupportTicketStatus;
  }>(`/support/admin/tickets/${encodeURIComponent(ticketId)}/messages`, {
    method: "POST",
    body: JSON.stringify({ message }),
  });

  notifyAdminSupportUpdated();
  return res;
}

export async function markAdminSupportTicketRead(
  ticketId: string,
): Promise<{ message: string; updatedCount: number }> {
  const res = await adminFetch<{ message: string; updatedCount: number }>(
    `/support/admin/tickets/${encodeURIComponent(ticketId)}/read`,
    { method: "PATCH" },
  );

  notifyAdminSupportUpdated();
  return res;
}

export async function resolveAdminSupportTicket(
  ticketId: string,
): Promise<{ message: string; ticket: SupportTicketDetail }> {
  const res = await adminFetch<{ message: string; ticket: SupportTicketDetail }>(
    `/support/admin/tickets/${encodeURIComponent(ticketId)}/resolve`,
    { method: "PATCH" },
  );

  notifyAdminSupportUpdated();
  return res;
}

export async function moveAdminTicketToSpam(
  ticketId: string,
): Promise<{ message: string; ticket: SupportTicketDetail }> {
  const res = await adminFetch<{ message: string; ticket: SupportTicketDetail }>(
    `/support/admin/tickets/${encodeURIComponent(ticketId)}/spam`,
    { method: "PATCH" },
  );

  notifyAdminSupportUpdated();
  notifySupportUpdated();
  return res;
}

export async function trashAdminSupportTicket(
  ticketId: string,
): Promise<{ message: string; ticket: SupportTicketDetail }> {
  const res = await adminFetch<{ message: string; ticket: SupportTicketDetail }>(
    `/support/admin/tickets/${encodeURIComponent(ticketId)}/trash`,
    { method: "PATCH" },
  );

  notifyAdminSupportUpdated();
  notifySupportUpdated();
  return res;
}

export async function restoreAdminSupportTicket(
  ticketId: string,
): Promise<{ message: string; ticket: SupportTicketDetail }> {
  const res = await adminFetch<{ message: string; ticket: SupportTicketDetail }>(
    `/support/admin/tickets/${encodeURIComponent(ticketId)}/restore`,
    { method: "PATCH" },
  );

  notifyAdminSupportUpdated();
  notifySupportUpdated();
  return res;
}

export async function dismissAdminPotentialSpam(
  ticketId: string,
): Promise<{ message: string; ticket: SupportTicketDetail }> {
  const res = await adminFetch<{ message: string; ticket: SupportTicketDetail }>(
    `/support/admin/tickets/${encodeURIComponent(ticketId)}/dismiss-spam`,
    { method: "PATCH" },
  );

  notifyAdminSupportUpdated();
  return res;
}

export async function setAdminUserSupportFlag(
  userId: string,
  label: SupportAbuseLabel | null,
): Promise<{
  message: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    supportFlagLabel: SupportAbuseLabel | null;
    supportFlaggedAt: string | null;
  };
}> {
  const res = await adminFetch<{
    message: string;
    user: {
      id: string;
      fullName: string;
      email: string;
      supportFlagLabel: SupportAbuseLabel | null;
      supportFlaggedAt: string | null;
    };
  }>(`/support/admin/users/${encodeURIComponent(userId)}/flag`, {
    method: "PATCH",
    body: JSON.stringify({ label }),
  });

  notifyAdminSupportUpdated();
  notifySupportUpdated();
  return res;
}
