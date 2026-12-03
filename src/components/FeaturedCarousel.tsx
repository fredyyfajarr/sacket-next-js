"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, MapPin, Sparkles } from "lucide-react";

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
    }, 5500);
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
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-violet-950 text-white shadow-xl">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center p-6 sm:p-10 lg:p-12">
        <div className="lg:col-span-6 space-y-5 z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-indigo-200 text-xs font-semibold tracking-wide uppercase">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Event Unggulan
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
            {current.name}
          </h1>
          <div className="flex flex-wrap gap-4 text-sm text-indigo-100">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-indigo-300" />
              {formattedDate}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-rose-300" />
              {current.location}
            </span>
          </div>
          {current.minPrice !== null && (
            <p className="text-sm text-slate-300">
              Mulai dari{" "}
              <span className="text-xl font-bold text-amber-300">
                Rp {current.minPrice.toLocaleString("id-ID")}
              </span>
            </p>
          )}
          <div className="pt-1 flex items-center gap-3">
            <Link
              href={`/events/${current.slug}`}
              className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-semibold shadow-lg shadow-indigo-500/25 transition-all"
            >
              Beli Tiket Sekarang
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <Link href={`/events/${current.slug}`} className="block group">
            <div className="relative aspect-[16/10] rounded-2xl overflow-hidden border border-white/15 shadow-2xl bg-slate-800">
              <img
                src={current.image || "/images/event-1.jpg"}
                alt={current.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </div>
          </Link>
        </div>
      </div>

      {events.length > 1 && (
        <div className="flex items-center justify-between px-6 sm:px-10 pb-6">
          <div className="flex items-center gap-2">
            {events.map((ev, i) => (
              <button
                key={ev.id}
                onClick={() => setIndex(i)}
                aria-label={`Slide ${i + 1}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  i === index ? "w-8 bg-indigo-400" : "w-2 bg-white/30 hover:bg-white/50"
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
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIndex((prev) => (prev + 1) % events.length)}
              aria-label="Berikutnya"
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
