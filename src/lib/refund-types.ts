export type RefundStatus =
  | "PENDING"
  | "PENDING_APPROVAL"
  | "REJECTED"
  | "APPROVED"
  | "PROCESSING"
  | "SUCCEEDED"
  | "FAILED";

export type RefundType = "CUSTOMER_REQUEST" | "EVENT_CANCELLATION";

export interface RefundEventSummary {
  id: string;
  title: string;
  location?: string;
  venue?: string | null;
  coverImageUrl?: string | null;
  posterUrl?: string | null;
  startDatetime: string;
  endDatetime?: string;
  isRefundable?: boolean;
  status?: string;
}

export interface RefundOrderSummary {
  id: string;
  orderNumber: string;
  totalAmount?: string | number;
  paymentStatus?: string;
  createdAt?: string;
}

export interface CustomerRefund {
  id: string;
  orderId: string;
  eventId: string;
  userId?: string;
  requestedById?: string;
  type: RefundType;
  status: RefundStatus;
  originalAmount: string | number;
  deductionAmount: string | number;
  amount: string | number;
  deduction?: string | number;
  finalAmount?: string | number;
  reason: string;
  adminReason?: string | null;
  rejectionReason?: string | null;
  failureReason?: string | null;
  pgRefundId?: string | null;
  approvedAt?: string | null;
  rejectedAt?: string | null;
  succeededAt?: string | null;
  failedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
  event: RefundEventSummary;
  order: RefundOrderSummary;
}

export interface CustomerRefundDetail extends CustomerRefund {
  issuedTickets?: {
    id: string;
    ticketCode: string;
    status?: string;
    isRedeemed?: boolean;
    isCancelled?: boolean;
    isRefunded?: boolean;
    ticketType?: {
      id?: string;
      name: string;
      price: string | number;
    };
  }[];
  order: RefundOrderSummary & {
    orderItems: {
      id: string;
      quantity: number;
      price: string | number;
      subtotal?: string | number;
      ticketType: {
        id: string;
        name: string;
        price: string | number;
      };
      issuedTickets: {
        id: string;
        ticketCode: string;
        isRedeemed: boolean;
        isCancelled: boolean;
        isRefunded: boolean;
      }[];
    }[];
  };
}

export interface AdminRefund {
  id: string;
  orderId: string;
  eventId: string;
  userId?: string;
  type: RefundType;
  status: RefundStatus;
  originalAmount: string | number;
  deductionAmount: string | number;
  amount: string | number;
  deduction?: string | number;
  finalAmount?: string | number;
  reason: string;
  adminReason?: string | null;
  rejectionReason?: string | null;
  failureReason?: string | null;
  createdAt: string;
  updatedAt?: string;
  event: {
    id: string;
    title: string;
    location?: string;
    venue?: string | null;
    coverImageUrl?: string | null;
    posterUrl?: string | null;
    startDatetime: string;
    endDatetime?: string;
    isRefundable?: boolean;
    status?: string;
  };
  order: {
    id: string;
    orderNumber: string;
    totalAmount: string | number;
    paymentStatus: string;
    createdAt?: string;
  };
  requestedBy: {
    id: string;
    fullName: string;
    email: string;
    avatar?: string | null;
  };
  user?: {
    id: string;
    fullName: string;
    email: string;
  };
}

export interface AdminRefundDetail extends AdminRefund {
  order: AdminRefund["order"] & {
    orderItems?: {
      id: string;
      quantity: number;
      price: string | number;
      subtotal?: string | number;
      ticketType: {
        id: string;
        name: string;
        price: string | number;
      };
      issuedTickets?: {
        id: string;
        ticketCode: string;
        isRedeemed: boolean;
        isCancelled: boolean;
        isRefunded: boolean;
      }[];
    }[];
  };
}

export interface SimulatedWithdrawal {
  id: string;
  userId: string;
  amount: number;
  destinationType: "BANK" | "E_WALLET";
  destinationName: string;
  accountNumber: string;
  accountHolderName: string;
  accountHolder?: string;
  status: "COMPLETED";
  referenceNumber: string;
  createdAt: string;
}

export interface OrganizerRefundStats {
  totalRequests: number;
  pendingCount: number;
  pendingApprovalCount: number;
  approvedCount: number;
  processingCount: number;
  succeededCount: number;
  rejectedCount: number;
  failedCount: number;
  rejectedOrFailedCount: number;
  successfulRefundedAmount: number;
  successfulOriginalAmount: number;
  successfulDeductionAmount: number;
  pendingRefundAmount: number;
}

export interface OrganizerRefund {
  id: string;
  orderId: string;
  eventId: string;
  type: RefundType;
  status: RefundStatus;
  originalAmount: string | number;
  deductionAmount: string | number;
  amount: string | number;
  reason: string;
  adminReason?: string | null;
  approvedAt?: string | null;
  rejectedAt?: string | null;
  succeededAt?: string | null;
  failedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  event: {
    id: string;
    title: string;
    location?: string | null;
    coverImageUrl?: string | null;
    startDatetime: string;
    endDatetime?: string;
    status?: string;
  };
  order: {
    id: string;
    orderNumber: string;
    paymentStatus: string;
    createdAt?: string;
  };
  requestedBy: {
    id: string;
    fullName: string;
  };
}

export interface OrganizerRefundTimelineEntry {
  key: string;
  label: string;
  timestamp: string;
  note?: string | null;
}

export interface OrganizerRefundDetail extends OrganizerRefund {
  order: OrganizerRefund["order"] & {
    orderItems: {
      id: string;
      quantity: number;
      price: string | number;
      ticketType: {
        id: string;
        name: string;
        eventId: string;
        price: string | number;
      };
      issuedTickets: {
        id: string;
        ticketCode: string;
        isRedeemed: boolean;
        isCancelled: boolean;
        isRefunded: boolean;
        refundedAt?: string | null;
      }[];
    }[];
  };
  timeline: OrganizerRefundTimelineEntry[];
}
