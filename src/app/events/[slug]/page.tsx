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
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Daftar Event
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Poster & Details */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl overflow-hidden bg-slate-900 border border-slate-200 shadow-md aspect-[16/10]">
            <img
              src={event.image || "/images/event-1.jpg"}
              alt={event.name}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-5 shadow-sm">
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900">
                {event.name}
              </h1>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-600">
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50">
                  <Calendar className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-900">Mulai Acara</p>
                    <p>{formatDateTimeID(event.startDate)}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50">
                  <Clock className="w-5 h-5 text-violet-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-900">Selesai Acara</p>
                    <p>{formatDateTimeID(event.endDate)}</p>
                  </div>
                </div>
                <div className="sm:col-span-2 flex items-start gap-2.5 p-3 rounded-xl bg-slate-50">
                  <MapPin className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-900">Lokasi Venue</p>
                    <p>{event.location}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <h2 className="text-lg font-bold text-slate-900 mb-2">
                Deskripsi Event
              </h2>
              <p className="text-slate-600 leading-relaxed whitespace-pre-line">
                {event.description}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Checkout Box */}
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
