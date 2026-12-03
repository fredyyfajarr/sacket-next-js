import { prisma } from "@/lib/prisma";
import FeaturedCarousel from "@/components/FeaturedCarousel";
import EventCatalogClient from "@/components/EventCatalogClient";

export const dynamic = "force-dynamic";

function startOfTodayWIB(): Date {
  const todayStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return new Date(`${todayStr}T00:00:00+07:00`);
}

function isHappeningTodayWIB(startDate: Date, endDate: Date): boolean {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const today = fmt.format(new Date());
  return today >= fmt.format(startDate) && today <= fmt.format(endDate);
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; location?: string }>;
}) {
  const { q = "", location = "" } = await searchParams;
  const todayStart = startOfTodayWIB();

  const [featuredEventsRaw, allEventsRaw] = await Promise.all([
    prisma.event.findMany({
      where: { isFeatured: true, endDate: { gte: todayStart } },
      include: { ticketCategories: true },
      orderBy: { startDate: "asc" },
      take: 4,
    }),
    prisma.event.findMany({
      where: { endDate: { gte: todayStart } },
      include: { ticketCategories: true },
      orderBy: { startDate: "asc" },
    }),
  ]);

  const featuredSource =
    featuredEventsRaw.length > 0 ? featuredEventsRaw : allEventsRaw.slice(0, 3);
  const featuredEvents = featuredSource.map((ev) => ({
    id: ev.id,
    name: ev.name,
    slug: ev.slug,
    location: ev.location,
    startDate: ev.startDate.toISOString(),
    image: ev.image,
    minPrice:
      ev.ticketCategories.length > 0
        ? Math.min(...ev.ticketCategories.map((c) => c.price))
        : null,
  }));

  const catalogEvents = allEventsRaw.map((ev) => ({
    id: ev.id,
    name: ev.name,
    slug: ev.slug,
    location: ev.location,
    startDate: ev.startDate.toISOString(),
    endDate: ev.endDate.toISOString(),
    image: ev.image,
    totalStock: ev.ticketCategories.reduce((s, c) => s + c.stock, 0),
    minPrice:
      ev.ticketCategories.length > 0
        ? Math.min(...ev.ticketCategories.map((c) => c.price))
        : null,
    isToday: isHappeningTodayWIB(ev.startDate, ev.endDate),
  }));

  const locations = Array.from(
    new Set(allEventsRaw.map((ev) => ev.location))
  ).sort((a, b) => a.localeCompare(b));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      <FeaturedCarousel events={featuredEvents} />
      <EventCatalogClient
        events={catalogEvents}
        locations={locations}
        initialSearch={q}
        initialLocation={location}
      />
    </div>
  );
}
