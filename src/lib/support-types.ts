export type SupportTicketStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "RESOLVED"
  | "SPAM"
  | "TRASHED";

export type SupportAbuseLabel = "SPAM" | "TROLL";

export interface SupportSender {
  id: string;
  fullName: string;
  avatar?: string | null;
  role: string;
}

export interface SupportMessageItem {
  id: string;
  ticketId: string;
  senderId: string;
  senderRole: "USER" | "ADMIN" | "STAFF";
  message: string;
  readAt: string | null;
  createdAt: string;
  sender: SupportSender;
}

export interface SupportTicketUser {
  id: string;
  fullName: string;
  email: string;
  avatar?: string | null;
  role: string;
  supportFlagLabel?: SupportAbuseLabel | null;
  supportFlaggedAt?: string | null;
  isOrganizer?: boolean;
  organizationName?: string | null;
  organizerProfile?: {
    status: string;
    organizationName: string;
  } | null;
}

export interface SupportTicketItem {
  id: string;
  ticketNumber: string;
  title: string;
  description: string;
  status: SupportTicketStatus;
  isPotentialSpam?: boolean;
  potentialSpamLabel?: SupportAbuseLabel | null;
  lastMessageAt: string;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  unreadCount: number;
  hasUnread?: boolean;
  adminReadAt?: string | null;
  user?: SupportTicketUser;
  lastMessage: {
    id: string;
    message: string;
    senderRole: string;
    createdAt: string;
    sender: {
      id: string;
      fullName: string;
      role: string;
    };
  } | null;
}

export interface SupportTicketDetail {
  id: string;
  ticketNumber: string;
  userId: string;
  title: string;
  description: string;
  status: SupportTicketStatus;
  isPotentialSpam?: boolean;
  potentialSpamLabel?: SupportAbuseLabel | null;
  adminReadAt: string | null;
  lastMessageAt: string;
  resolvedAt: string | null;
  resolvedById: string | null;
  createdAt: string;
  updatedAt: string;
  unreadCount: number;
  user: SupportTicketUser;
  messages: SupportMessageItem[];
}

export interface SupportUnreadSummary {
  unreadCount: number;
  unreadTicketsCount: number;
  supportFlagLabel?: SupportAbuseLabel | null;
  supportFlaggedAt?: string | null;
  supportAlertDismissedAt?: string | null;
  showSupportWarning?: boolean;
}

export interface SupportAdminStats {
  totalTickets: number;
  openTickets: number;
  inProgressTickets: number;
  resolvedTickets: number;
  spamTickets: number;
  trashedTickets: number;
  unreadTickets: number;
  unreadMessages: number;
}
