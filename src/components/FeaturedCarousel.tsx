"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, MapPin, ArrowRight } from "lucide-react";

export interface FeaturedEventItem {
  id: number;
  name: string;
  slug: string;
  location: string;
  startDate: string;
  image: string | null;
  minPrice: number | null;
}

export default function FeaturedCarousel({
  events,
}: {
  events: FeaturedEventItem[];
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (events.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % events.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [events.length]);

  if (events.length === 0) return null;

  const current = events[index];
  const formattedDate = new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(current.startDate));

  return (
    <section className="relative overflow-hidden rounded-xl bg-zinc-950 text-white border border-zinc-800">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center p-6 sm:p-10 lg:p-12">
        <div className="lg:col-span-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-0.5 bg-orange-500 inline-block" />
            <span className="text-xs font-bold uppercase tracking-widest text-orange-400">
              Konser Pilihan
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.1]">
            {current.name}
          </h1>

          <div className="space-y-2 text-sm text-zinc-300">
            <p className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-orange-500 shrink-0" />
              <span className="tabular-nums">{formattedDate}</span>
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-zinc-400 shrink-0" />
              <span>{current.location}</span>
            </p>
          </div>

          <div className="pt-3 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-800">
            {current.minPrice !== null && (
              <div>
                <span className="block text-[11px] uppercase tracking-wider text-zinc-400">
                  Harga Tiket Mulai
                </span>
                <span className="text-xl font-bold text-white tabular-nums">
                  Rp {current.minPrice.toLocaleString("id-ID")}
                </span>
              </div>
            )}
            <Link
              href={`/events/${current.slug}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-orange-600 hover:bg-orange-500 text-white text-sm font-semibold transition-colors"
            >
              Beli Tiket Sekarang
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <Link href={`/events/${current.slug}`} className="block group">
            <div className="relative aspect-[16/10] rounded-lg overflow-hidden border border-zinc-800 bg-zinc-900">
              <img
                src={current.image || "/images/event-1.jpg"}
                alt={current.name}
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
              />
            </div>
          </Link>
        </div>
      </div>

      {events.length > 1 && (
        <div className="flex items-center justify-between px-6 sm:px-10 pb-5 pt-3 border-t border-zinc-900">
          <div className="flex items-center gap-2">
            {events.map((ev, i) => (
              <button
                key={ev.id}
                onClick={() => setIndex(i)}
                aria-label={`Slide ${i + 1}`}
                className={`h-1.5 rounded-xs transition-all cursor-pointer ${
                  i === index
                    ? "w-8 bg-orange-500"
                    : "w-3 bg-zinc-700 hover:bg-zinc-500"
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() =>
                setIndex((prev) => (prev - 1 + events.length) % events.length)
              }
              aria-label="Sebelumnya"
              className="p-2 rounded-md border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIndex((prev) => (prev + 1) % events.length)}
              aria-label="Berikutnya"
              className="p-2 rounded-md border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
