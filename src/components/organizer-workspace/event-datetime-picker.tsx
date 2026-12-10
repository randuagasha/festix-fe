"use client";

import { useState } from "react";
import { Calendar as CalendarIcon, Clock, Check, X } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface EventDateTimePickerProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minDateTime?: string;
  defaultHour?: string;
  defaultMinute?: string;
  hasError?: boolean;
}

function parseLocalDateTime(value?: string): {
  date: Date | undefined;
  hour: string;
  minute: string;
} {
  if (!value) {
    return { date: undefined, hour: "09", minute: "00" };
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return { date: undefined, hour: "09", minute: "00" };
  }
  return {
    date: new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()),
    hour: String(parsed.getHours()).padStart(2, "0"),
    minute: String(parsed.getMinutes()).padStart(2, "0"),
  };
}

function toLocalDateTimeString(date: Date, hour: string, minute: string): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}T${hour}:${minute}`;
}

function formatTriggerLabel(value: string): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(parsed);
}

function formatDraftDateLabel(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = ["00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55"];

export function EventDateTimePicker({
  id,
  value,
  onChange,
  placeholder = "Select date and time",
  minDateTime,
  defaultHour = "09",
  defaultMinute = "00",
  hasError = false,
}: EventDateTimePickerProps) {
  const [open, setOpen] = useState(false);

  const initialParsed = parseLocalDateTime(value);
  const minParsed = parseLocalDateTime(minDateTime);

  const [draftDate, setDraftDate] = useState<Date | undefined>(initialParsed.date);
  const [draftHour, setDraftHour] = useState<string>(
    value ? initialParsed.hour : defaultHour,
  );
  const [draftMinute, setDraftMinute] = useState<string>(
    value ? initialParsed.minute : defaultMinute,
  );
  const [visibleMonth, setVisibleMonth] = useState<Date>(
    initialParsed.date ?? minParsed.date ?? new Date(),
  );

  const currentYear = new Date().getFullYear();
  const startMonth = new Date(currentYear - 1, 0, 1);
  const endMonth = new Date(currentYear + 5, 11, 31);

  function resetDraftFromValue() {
    const parsed = parseLocalDateTime(value);
    const min = parseLocalDateTime(minDateTime);
    setDraftDate(parsed.date);
    setDraftHour(value ? parsed.hour : defaultHour);
    setDraftMinute(value ? parsed.minute : defaultMinute);
    setVisibleMonth(parsed.date ?? min.date ?? new Date());
  }

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      resetDraftFromValue();
      setOpen(true);
    } else {
      // Closing via outside click or Escape discards uncommitted temporary changes
      resetDraftFromValue();
      setOpen(false);
    }
  }

  function handleConfirm() {
    if (!draftDate) return;
    onChange(toLocalDateTimeString(draftDate, draftHour, draftMinute));
    setOpen(false);
  }

  function handleCancel() {
    resetDraftFromValue();
    setOpen(false);
  }

  const displayLabel = formatTriggerLabel(value);
  const minuteOptions = MINUTES.includes(draftMinute)
    ? MINUTES
    : [...MINUTES, draftMinute].sort();

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        id={id}
        type="button"
        className={cn(
          "mt-1.5 flex h-11 w-full items-center justify-between gap-2 rounded-xl border bg-card px-3 font-sans text-sm transition-colors outline-none hover:border-primary/60 focus-visible:border-ring focus-visible:ring-[2px] focus-visible:ring-ring/50",
          hasError ? "border-destructive ring-2 ring-destructive/15" : "border-input",
          displayLabel ? "text-foreground" : "text-muted-foreground",
        )}
      >
        <span className="flex min-w-0 items-center gap-2.5 truncate">
          <CalendarIcon className="size-4 shrink-0 text-primary" />
          <span className="truncate">{displayLabel ?? placeholder}</span>
        </span>
        <span className="shrink-0 rounded-md bg-muted/70 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
          WIB
        </span>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        side="bottom"
        sideOffset={6}
        className="w-auto max-w-[calc(100vw-1.5rem)] gap-0 overflow-hidden rounded-2xl border border-border bg-card p-0 shadow-xl"
      >
        <div className="p-3 sm:p-3.5">
          <Calendar
            mode="single"
            selected={draftDate}
            onSelect={(day) => {
              if (day) {
                setDraftDate(day);
                setVisibleMonth(day);
              }
            }}
            month={visibleMonth}
            onMonthChange={setVisibleMonth}
            captionLayout="dropdown"
            startMonth={startMonth}
            endMonth={endMonth}
            disabled={minParsed.date ? { before: minParsed.date } : undefined}
            className="p-0"
            classNames={{
              dropdown_root:
                "relative rounded-lg border border-border/70 bg-background px-2 py-1 hover:bg-muted/60 transition-colors",
              today:
                "rounded-(--cell-radius) ring-1 ring-primary/45 bg-primary/10 text-primary font-semibold data-[selected=true]:ring-0 data-[selected=true]:bg-transparent",
            }}
          />
        </div>

        {/* Time Selection Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/80 bg-muted/25 px-3.5 py-2.5">
          <div className="flex items-center gap-1.5 text-xs font-sans font-semibold text-foreground">
            <Clock className="size-3.5 text-primary" />
            <span>Time</span>
          </div>

          <div className="flex items-center gap-1.5">
            <select
              aria-label="Hour"
              value={draftHour}
              onChange={(e) => setDraftHour(e.target.value)}
              className="h-8 rounded-lg border border-input bg-card px-2 font-mono text-xs font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {HOURS.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
            <span className="font-mono text-xs font-bold text-muted-foreground">:</span>
            <select
              aria-label="Minute"
              value={draftMinute}
              onChange={(e) => setDraftMinute(e.target.value)}
              className="h-8 rounded-lg border border-input bg-card px-2 font-mono text-xs font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {minuteOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Pending Selection Preview + Cancel / OK Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-border/80 bg-card px-3.5 py-3">
          <div className="min-w-0 text-[11px] font-sans text-muted-foreground truncate">
            {draftDate ? (
              <span>
                <span className="font-semibold text-foreground">
                  {formatDraftDateLabel(draftDate)}
                </span>{" "}
                • {draftHour}:{draftMinute}
              </span>
            ) : (
              <span>Pick a date above</span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCancel}
              className="h-8 rounded-lg px-3 font-sans text-xs font-medium gap-1"
            >
              <X className="size-3.5" />
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!draftDate}
              onClick={handleConfirm}
              className="h-8 rounded-lg px-3.5 font-sans text-xs font-semibold gap-1 bg-primary text-primary-foreground hover:bg-primary/95"
            >
              <Check className="size-3.5" />
              OK
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
