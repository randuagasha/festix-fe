"use client";

import { MapPin } from "lucide-react";
import type { Event } from "@/lib/event-types";
import { EventSearchBar } from "@/components/home/event-search-bar";

type HomeHeroProps = {
  search: string;
  onSearchChange: (value: string) => void;
  events?: Event[];
};

export function HomeHero({
  search,
  onSearchChange,
  events = [],
}: HomeHeroProps) {
  return (
    <section className="bg-muted border-b border-border py-14 lg:py-16">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_420px] lg:items-end">
          <div>
            <h1 className="max-w-2xl font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
              Temukan event yang
              <br />
              <span className="text-primary">layak dihadiri</span>.
            </h1>

            <p className="mt-4 max-w-lg font-sans text-sm leading-6 text-muted-foreground">
              Konser, festival, olahraga, dan pengalaman menarik yang sedang
              berlangsung di sekitarmu.
            </p>
          </div>

          {/* Search Bar Container with Dropdown */}
          <div>
            <div className="mb-2.5 flex items-center gap-1.5 font-sans text-xs text-muted-foreground">
              <MapPin className="size-3.5 text-primary" />
              Jakarta, Indonesia
            </div>

            <EventSearchBar
              search={search}
              onSearchChange={onSearchChange}
              events={events}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
