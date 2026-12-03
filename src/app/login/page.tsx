"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogIn, ShieldCheck, QrCode, User as UserIcon, Lock, Mail } from "lucide-react";

const DEMO_ACCOUNTS = [
  {
    role: "Admin",
    email: "admin@sacket.test",
    password: "password123",
    desc: "Dashboard, 4+ CRUD, Manajemen RBAC",
    color: "bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100",
    icon: ShieldCheck,
  },
  {
    role: "Scanner",
    email: "scanner@sacket.test",
    password: "password123",
    desc: "Scan QR Code & Check-in Gate",
    color: "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100",
    icon: QrCode,
  },
  {
    role: "User",
    email: "user@sacket.test",
    password: "password123",
    desc: "Beli Tiket, Promo & E-Ticket PDF",
    color: "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100",
    icon: UserIcon,
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submitLogin(targetEmail: string, targetPassword: string) {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login gagal.");
        setLoading(false);
        return;
      }

      const roleName = data.user?.role?.name;
      if (roleName === "admin") {
        router.push("/admin");
      } else if (roleName === "scanner") {
        router.push("/scanner");
      } else {
        router.push("/");
      }
      router.refresh();
    } catch {
      setError("Koneksi gagal. Silakan coba lagi.");
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitLogin(email, password);
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mx-auto shadow-sm">
            <LogIn className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-4">
            Masuk ke Sacket
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Akses akun Anda sesuai peran (Admin, Scanner, atau Pembeli)
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
          >
            {loading ? "Memproses..." : "Masuk Sekarang"}
          </button>
        </form>

        {/* Demo Accounts Box */}
        <div className="pt-5 border-t border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Akun Demo (Klik untuk Masuk)
            </span>
            <span className="text-xs text-slate-400 font-mono">pass: password123</span>
          </div>
          <div className="space-y-2">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon = acc.icon;
              return (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.password);
                    submitLogin(acc.email, acc.password);
                  }}
                  className={`w-full text-left p-3 rounded-xl border transition-colors flex items-center gap-3 cursor-pointer ${acc.color}`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold leading-tight">
                      {acc.role} — <span className="font-mono text-xs">{acc.email}</span>
                    </p>
                    <p className="text-xs opacity-80 truncate">{acc.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-center text-sm text-slate-600">
          Belum punya akun?{" "}
          <Link href="/register" className="font-semibold text-indigo-600 hover:underline">
            Daftar di sini
          </Link>
        </p>
      </div>
    </div>
  );
}
