"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Search, X, Star } from "lucide-react";
import Pagination from "@/components/Pagination";

interface EventItem {
  id: number;
  name: string;
  slug: string;
  description: string;
  location: string;
  startDate: string;
  endDate: string;
  image: string | null;
  isFeatured: boolean;
  ticketCategories: Array<{ id: number }>;
  _count: { orders: number };
}

const PRESET_IMAGES = Array.from(
  { length: 11 },
  (_, i) => `/images/event-${i + 1}.jpg`
);

const emptyForm = {
  name: "",
  slug: "",
  description: "",
  location: "",
  startDate: "",
  endDate: "",
  image: "/images/event-1.jpg",
  isFeatured: false,
};

function toLocalDateTimeInput(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

const PAGE_SIZE = 6;

export default function AdminEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function reloadEvents() {
    const res = await fetch("/api/admin/events");
    const data = await res.json();
    if (res.ok) setEvents(data.events || []);
    else setError(data.error || "Gagal memuat event.");
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/events")
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (ok) setEvents(data.events || []);
        else setError(data.error || "Gagal memuat event.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  }

  function openEdit(ev: EventItem) {
    setEditingId(ev.id);
    setForm({
      name: ev.name,
      slug: ev.slug,
      description: ev.description,
      location: ev.location,
      startDate: toLocalDateTimeInput(ev.startDate),
      endDate: toLocalDateTimeInput(ev.endDate),
      image: ev.image || "/images/event-1.jpg",
      isFeatured: ev.isFeatured,
    });
    setError("");
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const url = editingId
        ? `/api/admin/events/${editingId}`
        : "/api/admin/events";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan event.");
        return;
      }
      setModalOpen(false);
      await reloadEvents();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number, name: string) {
    if (!confirm(`Hapus event "${name}"?`)) return;
    const res = await fetch(`/api/admin/events/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "Gagal menghapus event.");
      return;
    }
    reloadEvents();
  }

  const filtered = events.filter(
    (e) =>
      e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.location.toLowerCase().includes(search.toLowerCase())
  );

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200 pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-orange-600">
            Katalog Acara
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950 mt-0.5">
            Manajemen Event Konser
          </h1>
          <p className="text-sm text-zinc-500">
            Kelola daftar konser, jadwal, lokasi, dan banner acara.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Tambah Event
        </button>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200 p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama event atau lokasi..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-zinc-500">
            Memuat data event...
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="py-3 px-4">Event</th>
                    <th className="py-3 px-4">Lokasi</th>
                    <th className="py-3 px-4">Tanggal Mulai</th>
                    <th className="py-3 px-4">Kategori</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {paged.map((ev) => (
                    <tr key={ev.id} className="hover:bg-zinc-50/70">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={ev.image || "/images/event-1.jpg"}
                            alt={ev.name}
                            className="w-12 h-12 rounded-md object-cover bg-zinc-100 border border-zinc-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-zinc-950 flex items-center gap-1.5">
                              <span className="truncate">{ev.name}</span>
                              {ev.isFeatured && (
                                <Star className="w-3.5 h-3.5 text-orange-500 fill-orange-500 shrink-0" />
                              )}
                            </div>
                            <p className="text-xs font-mono text-zinc-400">
                              /{ev.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-zinc-600">{ev.location}</td>
                      <td className="py-3 px-4 text-zinc-600 tabular-nums whitespace-nowrap">
                        {new Date(ev.startDate).toLocaleString("id-ID")}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-block px-2 py-0.5 rounded text-xs font-semibold bg-zinc-100 text-zinc-800 border border-zinc-200 tabular-nums whitespace-nowrap">
                          {ev.ticketCategories.length} Kategori
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                        <button
                          onClick={() => openEdit(ev)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(ev.id, ev.name)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              currentPage={page}
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-zinc-200 max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h2 className="text-lg font-bold text-zinc-950">
                {editingId ? "Edit Event" : "Tambah Event Baru"}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-md hover:bg-zinc-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-rose-50 text-sm text-rose-700 border border-rose-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Nama Event
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Slug URL (Opsional)
                  </label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="Otomatis dari nama"
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Lokasi Venue
                </label>
                <input
                  type="text"
                  required
                  value={form.location}
                  onChange={(e) =>
                    setForm({ ...form, location: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Waktu Mulai
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={form.startDate}
                    onChange={(e) =>
                      setForm({ ...form, startDate: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Waktu Selesai
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={form.endDate}
                    onChange={(e) =>
                      setForm({ ...form, endDate: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  URL Gambar / Pilih Preset Banner
                </label>
                <input
                  type="text"
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm mb-2"
                />
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {PRESET_IMAGES.map((img) => (
                    <button
                      key={img}
                      type="button"
                      onClick={() => setForm({ ...form, image: img })}
                      className={`shrink-0 rounded-md overflow-hidden border-2 cursor-pointer ${
                        form.image === img
                          ? "border-orange-600"
                          : "border-transparent opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img src={img} alt={img} className="w-14 h-10 object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Deskripsi Event
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) =>
                    setForm({ ...form, isFeatured: e.target.checked })
                  }
                  className="rounded border-zinc-300 text-orange-600"
                />
                Tampilkan pada Hero Carousel Beranda
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-zinc-300 text-sm font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
