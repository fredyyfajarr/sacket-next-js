import Link from "next/link";
import { Calendar, MapPin, Search, Ticket, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDateID, formatRupiah } from "@/lib/format";
import FeaturedCarousel from "@/components/FeaturedCarousel";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; location?: string }>;
}) {
  const { q = "", location = "" } = await searchParams;
  const search = q.trim();
  const locFilter = location.trim();

  const [featuredEventsRaw, events, allLocationsRaw] = await Promise.all([
    prisma.event.findMany({
      where: { isFeatured: true },
      include: { ticketCategories: true },
      orderBy: { startDate: "asc" },
      take: 5,
    }),
    prisma.event.findMany({
      where: {
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { location: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
        ...(locFilter ? { location: locFilter } : {}),
      },
      include: { ticketCategories: true },
      orderBy: { startDate: "asc" },
    }),
    prisma.event.findMany({
      select: { location: true },
      distinct: ["location"],
      orderBy: { location: "asc" },
    }),
  ]);

  const featuredEvents = (
    featuredEventsRaw.length > 0 ? featuredEventsRaw : events.slice(0, 3)
  ).map((ev) => ({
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      {/* Hero Featured Carousel */}
      <FeaturedCarousel events={featuredEvents} />

      {/* Search & Filter */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              Temukan Konser & Event Favoritmu
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Pesan tiket resmi dengan QR Code instan dan konfirmasi cepat.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-700 w-fit">
            <Ticket className="w-3.5 h-3.5" />
            {events.length} Event Tersedia
          </span>
        </div>

        <form
          action="/"
          method="GET"
          className="grid grid-cols-1 md:grid-cols-12 gap-3"
        >
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              name="q"
              defaultValue={search}
              placeholder="Cari nama konser, festival, atau kota..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div className="md:col-span-4">
            <select
              name="location"
              defaultValue={locFilter}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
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
              className="flex-1 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors cursor-pointer"
            >
              Filter
            </button>
            {(search || locFilter) && (
              <Link
                href="/"
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-600 text-sm font-medium hover:bg-slate-100 transition-colors"
              >
                Reset
              </Link>
            )}
          </div>
        </form>
      </section>

      {/* Event Grid */}
      <section>
        {events.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <p className="text-slate-600 font-medium">
              Tidak ada event yang cocok dengan pencarian Anda.
            </p>
            <Link
              href="/"
              className="inline-block mt-4 text-sm font-semibold text-indigo-600 hover:underline"
            >
              Tampilkan semua event
            </Link>
          </div>
        ) : (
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

              return (
                <Link
                  key={event.id}
                  href={`/events/${event.slug}`}
                  className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col"
                >
                  <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                    <img
                      src={event.image || "/images/event-1.jpg"}
                      alt={event.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3 flex gap-2">
                      {event.isFeatured && (
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-400 text-slate-900 shadow-sm">
                          Unggulan
                        </span>
                      )}
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold shadow-sm ${
                          totalStock > 0
                            ? "bg-emerald-500 text-white"
                            : "bg-rose-500 text-white"
                        }`}
                      >
                        {totalStock > 0 ? `${totalStock} Tiket` : "Sold Out"}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1">
                        {event.name}
                      </h3>
                      <div className="mt-2.5 space-y-1.5 text-sm text-slate-500">
                        <p className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-indigo-500 shrink-0" />
                          <span>{formatDateID(event.startDate)}</span>
                        </p>
                        <p className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
                          <span className="line-clamp-1">{event.location}</span>
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                      <div>
                        <span className="block text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                          Mulai dari
                        </span>
                        <span className="text-base font-bold text-indigo-600">
                          {minPrice !== null ? formatRupiah(minPrice) : "Gratis"}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-sm font-semibold text-slate-700 group-hover:text-indigo-600">
                        Detail
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
