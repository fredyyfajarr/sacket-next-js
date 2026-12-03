"use client";

import { useEffect, useState } from "react";
import { Plus, Save, ShieldCheck, Trash2, X, CheckCircle2 } from "lucide-react";
import Pagination from "@/components/Pagination";

interface PermissionItem {
  id: number;
  key: string;
  label: string;
  module: string;
  description: string | null;
}

interface RoleItem {
  id: number;
  name: string;
  label: string;
  description: string | null;
  isSystem: boolean;
  rolePermissions: Array<{ permissionId: number; permission: PermissionItem }>;
  _count: { users: number };
}

const PAGE_SIZE = 6;

export default function AdminRbacPage() {
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [permissions, setPermissions] = useState<PermissionItem[]>([]);
  const [matrix, setMatrix] = useState<Record<number, number[]>>({});
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [savingRoleId, setSavingRoleId] = useState<number | null>(null);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [newRole, setNewRole] = useState({
    name: "",
    label: "",
    description: "",
  });

  async function reloadRbac() {
    const res = await fetch("/api/admin/rbac");
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal memuat konfigurasi RBAC.");
      setLoading(false);
      return;
    }
    const loadedRoles: RoleItem[] = data.roles || [];
    setRoles(loadedRoles);
    setPermissions(data.permissions || []);

    const initialMatrix: Record<number, number[]> = {};
    for (const r of loadedRoles) {
      initialMatrix[r.id] = r.rolePermissions.map((rp) => rp.permissionId);
    }
    setMatrix(initialMatrix);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/rbac")
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok) {
          setError(data.error || "Gagal memuat konfigurasi RBAC.");
          setLoading(false);
          return;
        }
        const loadedRoles: RoleItem[] = data.roles || [];
        setRoles(loadedRoles);
        setPermissions(data.permissions || []);
        const initialMatrix: Record<number, number[]> = {};
        for (const r of loadedRoles) {
          initialMatrix[r.id] = r.rolePermissions.map((rp) => rp.permissionId);
        }
        setMatrix(initialMatrix);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function togglePermission(roleId: number, permId: number) {
    setMatrix((prev) => {
      const current = prev[roleId] || [];
      const exists = current.includes(permId);
      return {
        ...prev,
        [roleId]: exists
          ? current.filter((id) => id !== permId)
          : [...current, permId],
      };
    });
  }

  async function saveRolePermissions(role: RoleItem) {
    setSavingRoleId(role.id);
    setError("");
    setToast("");
    try {
      const res = await fetch(`/api/admin/rbac/${role.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          permissionIds: matrix[role.id] || [],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan permission.");
        return;
      }
      setToast(`Hak akses role "${role.label}" berhasil diperbarui!`);
      await reloadRbac();
    } finally {
      setSavingRoleId(null);
    }
  }

  async function handleCreateRole(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/admin/rbac", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newRole,
        permissionIds: [],
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal membuat role.");
      return;
    }
    setModalOpen(false);
    setNewRole({ name: "", label: "", description: "" });
    setToast(`Role "${data.role.label}" berhasil dibuat.`);
    await reloadRbac();
  }

  async function handleDeleteRole(role: RoleItem) {
    if (!confirm(`Hapus role "${role.label}"?`)) return;
    const res = await fetch(`/api/admin/rbac/${role.id}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "Gagal menghapus role.");
      return;
    }
    setToast(`Role "${role.label}" dihapus.`);
    reloadRbac();
  }

  const pagedPermissions = permissions.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200 pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-orange-600">
            Kontrol Akses
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950 flex items-center gap-2 mt-0.5">
            <ShieldCheck className="w-6 h-6 text-zinc-950" />
            Pengelolaan RBAC
          </h1>
          <p className="text-sm text-zinc-500">
            Kelola Role dan matriks izin akses setiap fitur secara dinamis.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Tambah Role Baru
        </button>
      </div>

      {toast && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Role Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {roles.map((r) => (
          <div
            key={r.id}
            className="bg-white rounded-xl border border-zinc-200 p-5 flex flex-col justify-between gap-3 h-full"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-zinc-950 truncate">{r.label}</span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-zinc-100 border border-zinc-200 text-zinc-600 shrink-0">
                  {r.name}
                </span>
              </div>
              <p className="text-xs text-zinc-500 mt-1.5 line-clamp-2">
                {r.description || "Role kustom"}
              </p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-zinc-100 text-xs tabular-nums">
              <span className="text-zinc-600">
                <strong className="text-zinc-950">{r._count.users}</strong> user ·{" "}
                <strong className="text-zinc-950">
                  {(matrix[r.id] || []).length}
                </strong>{" "}
                izin aktif
              </span>
              {!r.isSystem && (
                <button
                  onClick={() => handleDeleteRole(r)}
                  className="text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Permission Matrix Table with Pagination */}
      <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
        <div className="p-5 border-b border-zinc-100">
          <h2 className="text-base font-bold text-zinc-950">
            Matriks Permission per Role
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Centang hak akses yang diizinkan lalu klik Simpan pada kolom role tersebut.
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-zinc-500">
            Memuat matriks RBAC...
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-xs uppercase text-zinc-600">
                  <tr>
                    <th className="py-3 px-4 min-w-[260px]">
                      Permission & Modul
                    </th>
                    {roles.map((r) => (
                      <th
                        key={r.id}
                        className="py-3 px-4 text-center min-w-[140px]"
                      >
                        <div className="font-bold text-zinc-950">{r.label}</div>
                        <div className="text-[11px] font-mono text-zinc-400 lowercase">
                          {r.name}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {pagedPermissions.map((perm) => (
                    <tr key={perm.id} className="hover:bg-zinc-50/70">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-zinc-100 border border-zinc-200 text-zinc-700">
                            {perm.module}
                          </span>
                          <span className="font-semibold text-zinc-950">
                            {perm.label}
                          </span>
                        </div>
                        <p className="text-xs font-mono text-zinc-400 mt-0.5">
                          {perm.key}
                        </p>
                      </td>
                      {roles.map((r) => {
                        const checked = (matrix[r.id] || []).includes(perm.id);
                        const lockedAdminRbac =
                          r.name === "admin" && perm.key === "rbac.manage";
                        return (
                          <td key={r.id} className="py-3 px-4 text-center">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={lockedAdminRbac}
                              onChange={() => togglePermission(r.id, perm.id)}
                              className="w-4 h-4 rounded border-zinc-300 text-orange-600 cursor-pointer disabled:opacity-50"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-zinc-50 border-t border-zinc-200">
                  <tr>
                    <td className="py-3 px-4 text-xs font-semibold text-zinc-500">
                      Simpan Perubahan Matriks
                    </td>
                    {roles.map((r) => (
                      <td key={r.id} className="py-3 px-4 text-center">
                        <button
                          onClick={() => saveRolePermissions(r)}
                          disabled={savingRoleId === r.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                        >
                          <Save className="w-3.5 h-3.5" />
                          {savingRoleId === r.id ? "..." : "Simpan"}
                        </button>
                      </td>
                    ))}
                  </tr>
                </tfoot>
              </table>
            </div>
            <Pagination
              currentPage={page}
              totalItems={permissions.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-zinc-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h2 className="text-lg font-bold text-zinc-950">
                Tambah Role RBAC Baru
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-md hover:bg-zinc-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateRole} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Kode Role (huruf kecil, misal: event_manager)
                </label>
                <input
                  type="text"
                  required
                  value={newRole.name}
                  onChange={(e) =>
                    setNewRole({ ...newRole, name: e.target.value })
                  }
                  placeholder="event_manager"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Nama Tampilan (Label)
                </label>
                <input
                  type="text"
                  required
                  value={newRole.label}
                  onChange={(e) =>
                    setNewRole({ ...newRole, label: e.target.value })
                  }
                  placeholder="Event Manager"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Deskripsi Role
                </label>
                <textarea
                  rows={2}
                  value={newRole.description}
                  onChange={(e) =>
                    setNewRole({ ...newRole, description: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                />
              </div>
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
                  className="px-5 py-2 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-semibold cursor-pointer"
                >
                  Buat Role
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
