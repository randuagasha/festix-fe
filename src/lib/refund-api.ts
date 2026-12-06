import Cookies from "js-cookie";
import { API_URL } from "../../api";
import { adminFetch } from "./admin-api";
import { organizerFetch } from "./organizer-api";
import type { PaginatedResponse } from "./admin-types";
import type {
  CustomerRefund,
  CustomerRefundDetail,
  AdminRefund,
  AdminRefundDetail,
  OrganizerRefund,
  OrganizerRefundDetail,
  OrganizerRefundStats,
  RefundStatus,
  RefundType,
  SimulatedWithdrawal,
} from "./refund-types";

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

// ==========================================
// CUSTOMER APIS
// ==========================================

export interface CreateRefundPayload {
  orderId: string;
  reason: string;
}

export async function createCustomerRefund(
  payload: CreateRefundPayload
): Promise<{ message: string; refunds: CustomerRefund[] }> {
  const res = await fetch(`${getBaseUrl()}/refunds`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const errorMsg =
      typeof data.message === "string"
        ? data.message
        : Array.isArray(data.message)
        ? data.message.join(", ")
        : `Request failed (${res.status})`;
    throw new Error(errorMsg);
  }

  return data;
}

export interface FetchCustomerRefundsParams {
  page?: number;
  limit?: number;
  status?: RefundStatus;
  type?: RefundType;
}

export async function fetchCustomerRefunds(
  params: FetchCustomerRefundsParams = {}
): Promise<PaginatedResponse<CustomerRefund>> {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", params.page.toString());
  if (params.limit) searchParams.set("limit", params.limit.toString());
  if (params.status) searchParams.set("status", params.status);
  if (params.type) searchParams.set("type", params.type);

  const query = searchParams.toString();
  const res = await fetch(`${getBaseUrl()}/refunds/my${query ? `?${query}` : ""}`, {
    headers: getAuthHeaders(),
    cache: "no-store",
  });

  if (res.status === 401) {
    Cookies.remove("token");
    throw new Error("UNAUTHENTICATED");
  }

  if (!res.ok) {
    throw new Error(`Failed to fetch refunds: ${res.status}`);
  }

  return res.json();
}

export async function fetchCustomerRefundDetail(
  refundId: string
): Promise<CustomerRefundDetail> {
  const res = await fetch(`${getBaseUrl()}/refunds/${encodeURIComponent(refundId)}`, {
    headers: getAuthHeaders(),
    cache: "no-store",
  });

  if (res.status === 401) {
    Cookies.remove("token");
    throw new Error("UNAUTHENTICATED");
  }

  if (!res.ok) {
    throw new Error(`Failed to fetch refund details: ${res.status}`);
  }

  return res.json();
}

// ==========================================
// ADMIN APIS
// ==========================================

export interface FetchAdminRefundsParams {
  page?: number;
  limit?: number;
  status?: RefundStatus;
  type?: RefundType;
  eventId?: string;
  orderId?: string;
  search?: string;
}

export async function fetchAdminRefunds(
  params: FetchAdminRefundsParams = {}
): Promise<PaginatedResponse<AdminRefund>> {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", params.page.toString());
  if (params.limit) searchParams.set("limit", params.limit.toString());
  if (params.status) searchParams.set("status", params.status);
  if (params.type) searchParams.set("type", params.type);
  if (params.eventId) searchParams.set("eventId", params.eventId);
  if (params.orderId) searchParams.set("orderId", params.orderId);
  if (params.search) searchParams.set("search", params.search);

  const query = searchParams.toString();
  return adminFetch<PaginatedResponse<AdminRefund>>(
    `/refunds/admin${query ? `?${query}` : ""}`
  );
}

export async function fetchAdminRefundDetail(
  refundId: string
): Promise<AdminRefundDetail> {
  return adminFetch<AdminRefundDetail>(
    `/refunds/admin/${encodeURIComponent(refundId)}`
  );
}

export async function approveAdminRefund(
  refundId: string
): Promise<{ message: string; refund: AdminRefund }> {
  return adminFetch(`/refunds/admin/${encodeURIComponent(refundId)}/approve`, {
    method: "PATCH",
  });
}

export async function rejectAdminRefund(
  refundId: string,
  reason: string
): Promise<{ message: string; refund: AdminRefund }> {
  return adminFetch(`/refunds/admin/${encodeURIComponent(refundId)}/reject`, {
    method: "PATCH",
    body: JSON.stringify({ reason }),
  });
}

// ==========================================
// SIMULATED WITHDRAWAL STORAGE HELPERS
// (Frontend Simulation only as backend lacks wallet/payout entity)
// ==========================================

const WITHDRAWALS_KEY_PREFIX = "tixora_sim_withdrawals_";

export function getSimulatedWithdrawals(userId: string): SimulatedWithdrawal[] {
  if (typeof window === "undefined" || !userId) return [];
  try {
    const raw = localStorage.getItem(`${WITHDRAWALS_KEY_PREFIX}${userId}`);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveSimulatedWithdrawal(
  userId: string,
  withdrawal: Omit<SimulatedWithdrawal, "id" | "userId" | "createdAt" | "status" | "referenceNumber">
): SimulatedWithdrawal {
  if (typeof window === "undefined" || !userId) {
    throw new Error("Cannot save withdrawal outside browser");
  }

  const existing = getSimulatedWithdrawals(userId);
  const now = new Date();
  const randomRef = Math.random().toString(36).substring(2, 8).toUpperCase();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, "");

  const holder = withdrawal.accountHolderName || withdrawal.accountHolder || "User";

  const newRecord: SimulatedWithdrawal = {
    id: `sim_wd_${Date.now()}`,
    userId,
    ...withdrawal,
    accountHolderName: holder,
    accountHolder: holder,
    status: "COMPLETED",
    referenceNumber: `SIM-WD-${dateStr}-${randomRef}`,
    createdAt: now.toISOString(),
  };

  const updated = [newRecord, ...existing];
  localStorage.setItem(`${WITHDRAWALS_KEY_PREFIX}${userId}`, JSON.stringify(updated));
  return newRecord;
}

export function calculateRefundBalance(
  refunds: CustomerRefund[],
  withdrawals: SimulatedWithdrawal[]
): {
  totalRefunded: number;
  totalWithdrawn: number;
  availableBalance: number;
  pendingRefunds: number;
} {
  // Only SUCCEEDED refunds contribute to available balance
  const totalRefunded = refunds
    .filter((r) => r.status === "SUCCEEDED")
    .reduce((sum, r) => sum + Number(r.amount), 0);

  const pendingRefunds = refunds
    .filter((r) =>
      r.status === "PENDING" ||
      r.status === "PENDING_APPROVAL" ||
      r.status === "APPROVED" ||
      r.status === "PROCESSING"
    )
    .reduce((sum, r) => sum + Number(r.amount), 0);

  const totalWithdrawn = withdrawals.reduce((sum, w) => sum + w.amount, 0);

  // Available balance cannot be negative
  const availableBalance = Math.max(0, totalRefunded - totalWithdrawn);

  return {
    totalRefunded,
    totalWithdrawn,
    availableBalance,
    pendingRefunds,
  };
}

// ==========================================
// ORGANIZER MONITORING APIS (READ-ONLY)
// ==========================================

export interface FetchOrganizerRefundsParams {
  page?: number;
  limit?: number;
  status?: RefundStatus;
  type?: RefundType;
  eventId?: string;
  search?: string;
}

export async function fetchOrganizerRefundStats(
  eventId?: string,
): Promise<OrganizerRefundStats> {
  const qs = eventId ? `?eventId=${encodeURIComponent(eventId)}` : "";
  return organizerFetch<OrganizerRefundStats>(`/refunds/organizer/stats${qs}`);
}

export async function fetchOrganizerRefunds(
  params: FetchOrganizerRefundsParams = {},
): Promise<PaginatedResponse<OrganizerRefund>> {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", params.page.toString());
  if (params.limit) searchParams.set("limit", params.limit.toString());
  if (params.status) searchParams.set("status", params.status);
  if (params.type) searchParams.set("type", params.type);
  if (params.eventId) searchParams.set("eventId", params.eventId);
  if (params.search?.trim()) searchParams.set("search", params.search.trim());

  const query = searchParams.toString();
  return organizerFetch<PaginatedResponse<OrganizerRefund>>(
    `/refunds/organizer${query ? `?${query}` : ""}`,
  );
}

export async function fetchOrganizerRefundDetail(
  refundId: string,
): Promise<OrganizerRefundDetail> {
  return organizerFetch<OrganizerRefundDetail>(
    `/refunds/organizer/${encodeURIComponent(refundId)}`,
  );
}
