import { Navbar } from "@/components/navbar";
import { HeroSection } from "@/components/landing-page/hero-section";
import { FeaturedEvents } from "@/components/landing-page/featured-events";
import { SpotlightCarousel } from "@/components/landing-page/spotlight-carousel";
import { ExploreEvents } from "@/components/landing-page/explore-events";
import { WhyTixora } from "@/components/landing-page/why-tixora";
import { UpcomingEvents } from "@/components/landing-page/upcoming-events";
import { HowItWorks } from "@/components/landing-page/how-it-works";
import { CtaSection } from "@/components/landing-page/cta-section";
import { HomeFooter } from "@/components/home/home-footer";
import { mapBackendEvent, pickRandomEvents } from "@/lib/event-types";
import { API_URL } from "../../../api";

interface TicketType {
  id: string;
  eventId: string;
  name: string;
  price: string;
  quota: number;
  availableQuota: number;
  createdAt: string;
  updatedAt: string;
}

interface EventCategory {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
}

interface Event {
  id: string;
  organizerId: string;
  categoryId: string;
  title: string;
  description: string;
  location: string;
  coverImageUrl: string;
  coverImageId: string;
  venueImageUrl: string | null;
  venueImageId: string | null;
  startDatetime: string;
  endDatetime: string;
  isRefundable: boolean;
  status: string;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
  category: EventCategory;
  ticketTypes: TicketType[];
}

export default async function LandingPage() {
  const [eventsResponse, popularResponse, categoriesResponse] =
    await Promise.all([
      fetch(`${API_URL}/events`, {
        cache: "no-store",
      }),
      fetch(`${API_URL}/events/most-popular`, {
        cache: "no-store",
      }),
      fetch(`${API_URL}/categories`, {
        cache: "no-store",
      }),
    ]);

  if (!eventsResponse.ok || !popularResponse.ok || !categoriesResponse.ok) {
    throw new Error("Failed to fetch landing page data");
  }

  const events: Event[] = await eventsResponse.json();
  const mostPopularEvents: Event[] = await popularResponse.json();
  const categories: EventCategory[] = await categoriesResponse.json();
  const now = new Date();
  const searchableEvents = events
    .map(mapBackendEvent)
    .filter(
      (event) =>
        event.status === "PUBLISHED" && new Date(event.endDatetime) > now,
    )
    .sort(
      (first, second) =>
        new Date(first.startDatetime).getTime() -
        new Date(second.startDatetime).getTime(),
    );
  const spotlightEvents = pickRandomEvents(searchableEvents);

  return (
    <div className="min-h-svh bg-background flex flex-col justify-between">
      <Navbar isLoggedIn={false} />

      <main className="flex-1">
        <HeroSection events={searchableEvents} />

        <FeaturedEvents events={mostPopularEvents} />

        <SpotlightCarousel events={spotlightEvents} />

        <ExploreEvents
          events={events}
          categories={categories}
        />

        <WhyTixora />

        <UpcomingEvents events={events} />

        <HowItWorks />

        <CtaSection />
      </main>

      <HomeFooter />
    </div>
  );
}
