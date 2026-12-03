import Link from "next/link";
import { Calendar, MapPin, Search, ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDateID, formatRupiah } from "@/lib/format";
import FeaturedCarousel from "@/components/FeaturedCarousel";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 6;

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
  searchParams: Promise<{ q?: string; location?: string; page?: string }>;
}) {
  const { q = "", location = "", page = "1" } = await searchParams;
  const search = q.trim();
  const locFilter = location.trim();
  const currentPage = Math.max(1, Number(page) || 1);
  const todayStart = startOfTodayWIB();

  const whereClause = {
    endDate: { gte: todayStart },
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" as const } },
            { location: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(locFilter ? { location: locFilter } : {}),
  };

  const [featuredEventsRaw, totalEvents, events, allLocationsRaw] =
    await Promise.all([
      prisma.event.findMany({
        where: { isFeatured: true, endDate: { gte: todayStart } },
        include: { ticketCategories: true },
        orderBy: { startDate: "asc" },
        take: 4,
      }),
      prisma.event.count({ where: whereClause }),
      prisma.event.findMany({
        where: whereClause,
        include: { ticketCategories: true },
        orderBy: { startDate: "asc" },
        skip: (currentPage - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
      prisma.event.findMany({
        where: { endDate: { gte: todayStart } },
        select: { location: true },
        distinct: ["location"],
        orderBy: { location: "asc" },
      }),
    ]);

  const totalPages = Math.max(1, Math.ceil(totalEvents / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const featuredSource =
    featuredEventsRaw.length > 0 ? featuredEventsRaw : events.slice(0, 3);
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

  const locations = allLocationsRaw.map((l) => l.location);

  function buildPageHref(targetPage: number) {
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (locFilter) params.set("location", locFilter);
    if (targetPage > 1) params.set("page", String(targetPage));
    const qs = params.toString();
    return qs ? `/?${qs}` : "/";
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      <FeaturedCarousel events={featuredEvents} />

      {/* Search & Filter */}
      <section className="bg-white rounded-xl border border-zinc-200 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-zinc-100 pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-orange-600">
              Jadwal Konser & Festival
            </p>
            <h2 className="text-2xl font-extrabold tracking-tight text-zinc-950 mt-0.5">
              Temukan Konser Favoritmu
            </h2>
          </div>
          <p className="text-xs font-medium text-zinc-500 tabular-nums">
            Menampilkan <strong className="text-zinc-900">{events.length}</strong> dari{" "}
            <strong className="text-zinc-900">{totalEvents}</strong> event aktif
          </p>
        </div>

        <form action="/" method="GET" className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              name="q"
              defaultValue={search}
              placeholder="Cari nama konser, festival, atau lokasi..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
            />
          </div>
          <div className="md:col-span-4">
            <select
              name="location"
              defaultValue={locFilter}
              className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
            >
              <option value="">Semua Lokasi</option>
              {locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2 flex gap-2">
            <button
              type="submit"
              className="flex-1 px-4 py-2.5 rounded-lg bg-zinc-950 text-white text-sm font-semibold hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              Filter
            </button>
            {(search || locFilter) && (
              <Link
                href="/"
                className="px-3.5 py-2.5 rounded-lg border border-zinc-300 text-zinc-700 text-sm font-medium hover:bg-zinc-100 transition-colors"
              >
                Reset
              </Link>
            )}
          </div>
        </form>
      </section>

      {/* Event Grid */}
      <section className="space-y-6">
        {events.length === 0 ? (
          <div className="bg-white rounded-xl border border-zinc-200 p-12 text-center">
            <p className="text-zinc-700 font-medium">
              Tidak ada konser yang cocok dengan pencarian Anda.
            </p>
            <Link
              href="/"
              className="inline-block mt-3 text-sm font-semibold text-orange-600 hover:underline"
            >
              Tampilkan semua event
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((event) => {
                const totalStock = event.ticketCategories.reduce(
                  (s, c) => s + c.stock,
                  0
                );
                const minPrice =
                  event.ticketCategories.length > 0
                    ? Math.min(...event.ticketCategories.map((c) => c.price))
                    : null;
                const isToday = isHappeningTodayWIB(event.startDate, event.endDate);

                return (
                  <Link
                    key={event.id}
                    href={`/events/${event.slug}`}
                    className="group bg-white rounded-xl border border-zinc-200 overflow-hidden hover:border-zinc-400 transition-colors flex flex-col h-full"
                  >
                    <div className="relative aspect-[16/10] bg-zinc-100 overflow-hidden border-b border-zinc-100">
                      <img
                        src={event.image || "/images/event-1.jpg"}
                        alt={event.name}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                      />
                      <div className="absolute top-3 left-3 flex gap-1.5">
                        {isToday && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-orange-600 text-white">
                            Hari Ini
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider ${
                            totalStock > 0
                              ? "bg-zinc-950/85 text-white"
                              : "bg-rose-600 text-white"
                          }`}
                        >
                          {totalStock > 0 ? `${totalStock} Tiket` : "Sold Out"}
                        </span>
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2.5">
                        <h3 className="text-lg font-bold text-zinc-950 group-hover:text-orange-600 transition-colors line-clamp-1">
                          {event.name}
                        </h3>
                        <div className="space-y-1.5 text-sm text-zinc-600">
                          <p className="flex items-center gap-2 tabular-nums">
                            <Calendar className="w-4 h-4 text-zinc-400 shrink-0" />
                            <span>{formatDateID(event.startDate)}</span>
                          </p>
                          <p className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-zinc-400 shrink-0" />
                            <span className="line-clamp-1">{event.location}</span>
                          </p>
                        </div>
                      </div>

                      <div className="pt-3.5 border-t border-zinc-100 flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <span className="block text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">
                            Mulai dari
                          </span>
                          <span className="text-base font-extrabold text-zinc-950 tabular-nums whitespace-nowrap">
                            {minPrice !== null ? formatRupiah(minPrice) : "Gratis"}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-orange-600 shrink-0">
                          Pesan
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between bg-white rounded-xl border border-zinc-200 px-4 py-3 text-xs text-zinc-600">
                <span className="tabular-nums">
                  Halaman <strong className="text-zinc-950">{safePage}</strong> dari{" "}
                  <strong className="text-zinc-950">{totalPages}</strong>
                </span>
                <div className="flex items-center gap-1.5">
                  <Link
                    href={buildPageHref(Math.max(1, safePage - 1))}
                    aria-disabled={safePage <= 1}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-zinc-300 font-medium ${
                      safePage <= 1
                        ? "pointer-events-none opacity-40"
                        : "hover:bg-zinc-100 text-zinc-800"
                    }`}
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </Link>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <Link
                      key={p}
                      href={buildPageHref(p)}
                      className={`min-w-[30px] h-[30px] inline-flex items-center justify-center rounded-md border font-semibold tabular-nums ${
                        p === safePage
                          ? "border-zinc-950 bg-zinc-950 text-white"
                          : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
                      }`}
                    >
                      {p}
                    </Link>
                  ))}
                  <Link
                    href={buildPageHref(Math.min(totalPages, safePage + 1))}
                    aria-disabled={safePage >= totalPages}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-zinc-300 font-medium ${
                      safePage >= totalPages
                        ? "pointer-events-none opacity-40"
                        : "hover:bg-zinc-100 text-zinc-800"
                    }`}
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
