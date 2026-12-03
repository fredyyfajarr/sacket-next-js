import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Clock, MapPin } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatDateTimeID } from "@/lib/format";
import TicketCheckoutForm from "@/components/TicketCheckoutForm";

export const dynamic = "force-dynamic";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [event, user] = await Promise.all([
    prisma.event.findUnique({
      where: { slug },
      include: {
        ticketCategories: {
          orderBy: { price: "asc" },
        },
      },
    }),
    getCurrentUser(),
  ]);

  if (!event) {
    notFound();
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-zinc-950 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Daftar Event
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-xl overflow-hidden bg-zinc-950 border border-zinc-200 aspect-[16/10]">
            <img
              src={event.image || "/images/event-1.jpg"}
              alt={event.name}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="bg-white rounded-xl border border-zinc-200 p-6 sm:p-8 space-y-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-orange-600 mb-1">
                Detail Konser
              </p>
              <h1 className="text-3xl font-extrabold tracking-tight text-zinc-950">
                {event.name}
              </h1>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-zinc-600">
                <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-zinc-50 border border-zinc-100">
                  <Calendar className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                      Mulai Acara
                    </p>
                    <p className="font-semibold text-zinc-900 tabular-nums mt-0.5">
                      {formatDateTimeID(event.startDate)}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-zinc-50 border border-zinc-100">
                  <Clock className="w-4 h-4 text-zinc-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                      Selesai Acara
                    </p>
                    <p className="font-semibold text-zinc-900 tabular-nums mt-0.5">
                      {formatDateTimeID(event.endDate)}
                    </p>
                  </div>
                </div>
                <div className="sm:col-span-2 flex items-start gap-2.5 p-3.5 rounded-lg bg-zinc-50 border border-zinc-100">
                  <MapPin className="w-4 h-4 text-zinc-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                      Lokasi Venue
                    </p>
                    <p className="font-semibold text-zinc-900 mt-0.5">
                      {event.location}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-zinc-100">
              <h2 className="text-base font-bold text-zinc-950 mb-2">
                Deskripsi Acara
              </h2>
              <p className="text-sm text-zinc-600 leading-relaxed whitespace-pre-line">
                {event.description}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <TicketCheckoutForm
            eventId={event.id}
            categories={event.ticketCategories.map((c) => ({
              id: c.id,
              name: c.name,
              price: c.price,
              stock: c.stock,
            }))}
            user={user ? { name: user.name, email: user.email } : null}
          />
        </div>
      </div>
    </div>
  );
}
