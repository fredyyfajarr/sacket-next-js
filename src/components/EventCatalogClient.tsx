"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Calendar, MapPin, Search, ArrowRight, X } from "lucide-react";
import Pagination from "./Pagination";

export interface CatalogEventItem {
  id: number;
  name: string;
  slug: string;
  location: string;
  startDate: string;
  endDate: string;
  image: string | null;
  totalStock: number;
  minPrice: number | null;
  isToday: boolean;
}

const PAGE_SIZE = 6;

function formatDateIDClient(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}

export default function EventCatalogClient({
  events,
  locations,
  initialSearch = "",
  initialLocation = "",
}: {
  events: CatalogEventItem[];
  locations: string[];
  initialSearch?: string;
  initialLocation?: string;
}) {
  const [search, setSearch] = useState(initialSearch);
  const [locationFilter, setLocationFilter] = useState(initialLocation);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      const matchesQuery =
        !q ||
        ev.name.toLowerCase().includes(q) ||
        ev.location.toLowerCase().includes(q);
      const matchesLoc = !locationFilter || ev.location === locationFilter;
      return matchesQuery && matchesLoc;
    });
  }, [events, search, locationFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedEvents = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  function handleReset() {
    setSearch("");
    setLocationFilter("");
    setPage(1);
  }

  return (
    <>
      {/* Live Search & Location Filter */}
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
            Menampilkan{" "}
            <strong className="text-zinc-900">{pagedEvents.length}</strong> dari{" "}
            <strong className="text-zinc-900">{filtered.length}</strong> event aktif
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-7 relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Ketik untuk mencari nama konser atau lokasi..."
              className="w-full pl-10 pr-9 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div
            className={
              search || locationFilter ? "md:col-span-4" : "md:col-span-5"
            }
          >
            <select
              value={locationFilter}
              onChange={(e) => {
                setLocationFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
            >
              <option value="">Semua Lokasi ({locations.length})</option>
              {locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          {(search || locationFilter) && (
            <div className="md:col-span-1 flex">
              <button
                type="button"
                onClick={handleReset}
                className="w-full px-3 py-2.5 rounded-lg border border-zinc-300 text-zinc-700 text-sm font-medium hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                Reset
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Event Grid */}
      <section className="space-y-6">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-zinc-200 p-12 text-center">
            <p className="text-zinc-700 font-medium">
              Tidak ada konser yang cocok dengan pencarian Anda.
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="inline-block mt-3 text-sm font-semibold text-orange-600 hover:underline cursor-pointer"
            >
              Tampilkan semua event
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pagedEvents.map((event) => (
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
                      {event.isToday && (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-orange-600 text-white">
                          Hari Ini
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider ${
                          event.totalStock > 0
                            ? "bg-zinc-950/85 text-white"
                            : "bg-rose-600 text-white"
                        }`}
                      >
                        {event.totalStock > 0
                          ? `${event.totalStock} Tiket`
                          : "Sold Out"}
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
                          <span>{formatDateIDClient(event.startDate)}</span>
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
                          {event.minPrice !== null
                            ? `Rp ${event.minPrice.toLocaleString("id-ID")}`
                            : "Gratis"}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-orange-600 shrink-0">
                        Pesan
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="rounded-xl border border-zinc-200 overflow-hidden bg-white">
                <Pagination
                  currentPage={safePage}
                  totalItems={filtered.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setPage}
                />
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
}
