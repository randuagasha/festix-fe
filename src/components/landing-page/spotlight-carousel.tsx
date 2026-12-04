"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Event } from "@/lib/event-types";

type SpotlightCarouselProps = {
  events: Event[];
};

function formatPrice(price: number): string {
  if (!price || price === 0) return "Gratis";
  return `Mulai Rp ${price.toLocaleString("id-ID")}`;
}

const AUTO_SWIPE_INTERVAL_MS = 4500;

export function SpotlightCarousel({ events }: SpotlightCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const slideCount = events.length;
  const currentIndex = slideCount > 0 ? activeIndex % slideCount : 0;

  useEffect(() => {
    if (slideCount <= 1 || isPaused) return;

    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slideCount);
    }, AUTO_SWIPE_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [slideCount, isPaused]);

  if (slideCount === 0) {
    return null;
  }

  function goToPrevious() {
    setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);
  }

  function goToNext() {
    setActiveIndex((prev) => (prev + 1) % slideCount);
  }

  function handleTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
    if (touchStartX.current === null || slideCount <= 1) return;
    const endX = event.changedTouches[0]?.clientX;
    if (typeof endX !== "number") return;

    const deltaX = touchStartX.current - endX;
    touchStartX.current = null;

    if (Math.abs(deltaX) < 40) return;
    if (deltaX > 0) {
      goToNext();
    } else {
      goToPrevious();
    }
  }

  return (
    <section className="bg-white py-16 border-t border-border">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Sorotan Event Pilihan
            </h2>
            <p className="mt-1.5 font-sans text-sm text-muted-foreground">
              Rekomendasi acara pilihan secara acak yang siap kamu hadiri.
            </p>
          </div>

          {slideCount > 1 && (
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={goToPrevious}
                aria-label="Banner event sebelumnya"
                className="rounded-lg border-border bg-white text-foreground hover:bg-muted"
              >
                <ChevronLeft className="size-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={goToNext}
                aria-label="Banner event berikutnya"
                className="rounded-lg border-border bg-white text-foreground hover:bg-muted"
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          )}
        </div>

        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="Sorotan Event Pilihan"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative overflow-hidden rounded-2xl border border-border bg-[#0D1B2E] shadow-md"
        >
          <div
            className="flex transition-transform duration-700 ease-out"
            style={{ transform: `translateX(-${currentIndex * 100}%)` }}
          >
            {events.map((event, idx) => (
              <div
                key={event.id}
                className="relative min-w-full h-[340px] sm:h-[400px] lg:h-[440px]"
              >
                <Image
                  src={event.image}
                  alt={event.title}
                  fill
                  priority={idx === 0}
                  sizes="(max-width: 1280px) 100vw, 1200px"
                  className="object-cover"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-[#0D1B2E]/95 via-[#0D1B2E]/55 to-[#0D1B2E]/15 md:bg-gradient-to-r md:from-[#0D1B2E]/95 md:via-[#0D1B2E]/65 md:to-transparent" />

                <div className="relative z-10 flex h-full flex-col justify-end p-6 sm:p-10 lg:p-12 md:max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-md bg-primary px-2.5 py-1 font-sans text-[11px] font-semibold text-white shadow-xs">
                      {event.category}
                    </span>
                    <span className="rounded-md bg-white/15 px-2.5 py-1 font-sans text-[11px] font-semibold text-white backdrop-blur-xs">
                      {formatPrice(event.price)}
                    </span>
                  </div>

                  <h3 className="mt-3 font-heading text-2xl font-bold leading-tight text-white sm:text-3xl lg:text-4xl line-clamp-2">
                    {event.title}
                  </h3>

                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 font-sans text-xs text-white/85 sm:text-sm">
                    {event.date && (
                      <span className="flex items-center gap-1.5">
                        <Calendar className="size-3.5 text-primary shrink-0" />
                        <span>{event.date}</span>
                      </span>
                    )}
                    <span className="flex items-center gap-1.5 truncate max-w-full">
                      <MapPin className="size-3.5 text-primary shrink-0" />
                      <span className="truncate">{event.location}</span>
                    </span>
                  </div>

                  <div className="mt-6">
                    <Button
                      nativeButton={false}
                      render={<Link href={`/events/${event.id}`} />}
                      size="lg"
                      className="bg-primary font-sans text-xs sm:text-sm font-semibold text-white hover:bg-primary/90 gap-2 px-6"
                    >
                      Lihat Detail Event
                      <ArrowRight className="size-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {slideCount > 1 && (
            <div className="absolute bottom-5 right-6 z-20 flex items-center gap-1.5 sm:bottom-6 sm:right-8">
              {events.map((event, idx) => {
                const isActive = idx === currentIndex;
                return (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Tampilkan event ${idx + 1}: ${event.title}`}
                    aria-current={isActive ? "true" : undefined}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      isActive
                        ? "w-7 bg-primary"
                        : "w-2 bg-white/50 hover:bg-white/80"
                    }`}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
