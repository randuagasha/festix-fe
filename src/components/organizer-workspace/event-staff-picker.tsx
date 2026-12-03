"use client";

import { useEffect, useState } from "react";
import { Plus, Search, Users, X, Loader2, Ban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { organizerFetch } from "@/lib/organizer-api";

export interface InvitableSearchUser {
  id: string;
  email: string;
  fullName: string;
  avatar?: string | null;
  role: string;
  isOrganizer?: boolean;
  invitable?: boolean;
  ineligibleReason?: string | null;
}

type EventStaffPickerProps = {
  eventId?: string;
  selectedUsers: InvitableSearchUser[];
  onAddUser: (user: InvitableSearchUser) => void;
  onRemoveUser: (userId: string) => void;
  existingUserIds?: string[];
  selectedLabel?: string;
  emptyText?: string;
};

function getIneligibleMessage(
  user: InvitableSearchUser,
  existingIds: Set<string>,
): string | null {
  if (user.role === "ADMIN") {
    return "Admin accounts cannot be invited as staff.";
  }
  if (user.isOrganizer) {
    return "Organizer accounts cannot be invited as staff.";
  }
  if (existingIds.has(user.id)) {
    return "User is already assigned or invited to this event.";
  }
  if (user.invitable === false) {
    return user.ineligibleReason || "This user cannot be invited as staff.";
  }
  return null;
}

export function EventStaffPicker({
  eventId,
  selectedUsers,
  onAddUser,
  onRemoveUser,
  existingUserIds = [],
  selectedLabel,
  emptyText = "No staff members selected yet. You can also invite staff later from the event workspace.",
}: EventStaffPickerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<InvitableSearchUser[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const selectedIds = new Set(selectedUsers.map((u) => u.id));
  const existingIds = new Set([
    ...existingUserIds,
    ...selectedIds,
  ]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      return;
    }

    let cancelled = false;

    const timer = setTimeout(async () => {
      if (!cancelled) {
        setIsSearching(true);
      }
      try {
        const query = new URLSearchParams({
          search: trimmed,
          limit: "8",
        });
        if (eventId) {
          query.set("eventId", eventId);
        }
        const res: { data?: InvitableSearchUser[] } = await organizerFetch(
          `/events/search-invitable-users?${query.toString()}`,
        );
        if (!cancelled) {
          setSearchResults(res.data || []);
        }
      } catch {
        if (!cancelled) {
          setSearchResults([]);
        }
      } finally {
        if (!cancelled) {
          setIsSearching(false);
        }
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, eventId]);

  function handleQueryChange(value: string) {
    setSearchQuery(value);
    if (value.trim().length < 2) {
      setSearchResults([]);
      setIsSearching(false);
    }
  }

  const visibleResults = searchResults.filter((u) => !selectedIds.has(u.id));

  function handleSelectUser(user: InvitableSearchUser) {
    const reason = getIneligibleMessage(user, existingIds);
    if (reason) return;
    onAddUser(user);
    setSearchResults((prev) => prev.filter((u) => u.id !== user.id));
    setSearchQuery("");
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label className="font-sans text-xs font-semibold">
          Search Eligible Users by Email or Name
        </Label>
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Type name or email to search verified users..."
            className="h-11 rounded-xl pl-10 pr-4 font-sans text-xs"
          />
          {isSearching && (
            <Loader2 className="absolute right-3.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
          )}
        </div>

        {searchQuery.trim().length >= 2 && !isSearching && visibleResults.length === 0 && (
          <p className="px-1 font-sans text-[11px] text-muted-foreground">
            No matching verified users found.
          </p>
        )}

        {visibleResults.length > 0 && (
          <div className="divide-y divide-border/60 rounded-xl border border-border bg-card shadow-md">
            {visibleResults.map((user) => {
              const ineligibleMessage = getIneligibleMessage(user, existingIds);
              const isDisabled = Boolean(ineligibleMessage);

              return (
                <div
                  key={user.id}
                  aria-disabled={isDisabled}
                  className={`flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between transition-colors ${
                    isDisabled
                      ? "bg-muted/35 opacity-75 cursor-not-allowed"
                      : "hover:bg-muted/50"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-sans text-xs font-bold text-foreground truncate">
                        {user.fullName}
                      </p>
                      {ineligibleMessage && (
                        <span className="inline-flex items-center gap-1 font-sans text-[11px] font-medium text-amber-700 dark:text-amber-400">
                          <Ban className="size-3 shrink-0" />
                          {ineligibleMessage}
                        </span>
                      )}
                    </div>
                    <p className="font-sans text-[11px] text-muted-foreground truncate">
                      {user.email}
                    </p>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant={isDisabled ? "outline" : "default"}
                    disabled={isDisabled}
                    onClick={() => handleSelectUser(user)}
                    className={`h-8 shrink-0 rounded-lg px-3 font-sans text-xs gap-1 ${
                      isDisabled ? "cursor-not-allowed opacity-60" : ""
                    }`}
                  >
                    <Plus className="size-3" /> Select
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label className="font-sans text-xs font-semibold">
          {selectedLabel ?? `Selected Event Crew (${selectedUsers.length})`}
        </Label>
        {selectedUsers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-6 text-center">
            <Users className="mx-auto size-7 text-muted-foreground/60" />
            <p className="mt-1 font-sans text-xs text-muted-foreground">
              {emptyText}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {selectedUsers.map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between rounded-xl border border-border bg-card p-3 shadow-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 font-sans text-xs font-bold text-primary">
                    {user.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 truncate">
                    <p className="font-sans text-xs font-bold text-foreground truncate">
                      {user.fullName}
                    </p>
                    <p className="font-sans text-[11px] text-muted-foreground truncate">
                      {user.email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveUser(user.id)}
                  className="rounded-lg p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  aria-label={`Remove ${user.fullName}`}
                >
                  <X className="size-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
