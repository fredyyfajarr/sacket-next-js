"use client";

import { useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Search,
  History,
} from "lucide-react";

interface ScanResult {
  status: "success" | "error";
  message: string;
  checkedInAt?: string;
  ticket?: {
    uniqueCode: string;
    ticketCategory: { name: string };
    order: {
      orderNumber: string;
      customerName: string;
      event: { name: string };
    };
  };
}

interface RecentCheckIn {
  id: number;
  uniqueCode: string;
  checkedInAt: string;
  ticketCategory: { name: string };
  order: {
    customerName: string;
    event: { name: string };
  };
  checkedInBy: { name: string } | null;
}

export default function TicketScannerClient() {
  const [manualCode, setManualCode] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [recent, setRecent] = useState<RecentCheckIn[]>([]);
  const lastScanRef = useRef<{ code: string; time: number }>({
    code: "",
    time: 0,
  });
  const scannerRef = useRef<{ clear: () => Promise<void> } | null>(null);

  async function refreshRecent() {
    try {
      const res = await fetch("/api/scanner/verify");
      if (res.ok) {
        const data = await res.json();
        setRecent(data.recentCheckIns || []);
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/scanner/verify")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) {
          setRecent(data.recentCheckIns || []);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function verifyCode(code: string) {
    const clean = code.trim();
    if (!clean) return;
    setVerifying(true);
    try {
      const res = await fetch("/api/scanner/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uniqueCode: clean }),
      });
      const data = await res.json();
      setResult(data);
      if (res.ok) {
        refreshRecent();
      }
    } catch {
      setResult({
        status: "error",
        message: "Gagal terhubung ke server verifikasi.",
      });
    } finally {
      setVerifying(false);
    }
  }

  const verifyCodeRef = useRef(verifyCode);
  useEffect(() => {
    verifyCodeRef.current = verifyCode;
  });

  useEffect(() => {
    if (!cameraActive) {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {});
        scannerRef.current = null;
      }
      return;
    }

    let cancelled = false;
    import("html5-qrcode").then(({ Html5QrcodeScanner }) => {
      if (cancelled) return;
      const scanner = new Html5QrcodeScanner(
        "qr-reader",
        { fps: 10, qrbox: { width: 240, height: 240 } },
        false
      );
      scanner.render(
        (decodedText) => {
          const now = Date.now();
          if (
            decodedText === lastScanRef.current.code &&
            now - lastScanRef.current.time < 3500
          ) {
            return;
          }
          lastScanRef.current = { code: decodedText, time: now };
          verifyCodeRef.current(decodedText);
        },
        () => {}
      );
      scannerRef.current = scanner;
    });

    return () => {
      cancelled = true;
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {});
        scannerRef.current = null;
      }
    };
  }, [cameraActive]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Scanner & Manual Input */}
      <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            Verifikasi QR Tiket
          </h2>
          <button
            type="button"
            onClick={() => setCameraActive((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              cameraActive
                ? "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                : "bg-indigo-600 text-white hover:bg-indigo-700"
            }`}
          >
            {cameraActive ? (
              <>
                <CameraOff className="w-4 h-4" />
                Matikan Kamera
              </>
            ) : (
              <>
                <Camera className="w-4 h-4" />
                Aktifkan Kamera QR
              </>
            )}
          </button>
        </div>

        {cameraActive ? (
          <div
            id="qr-reader"
            className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50"
          />
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
            Klik <strong>Aktifkan Kamera QR</strong> untuk memindai dengan kamera
            perangkat, atau gunakan input kode unik manual di bawah ini.
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            verifyCode(manualCode);
          }}
          className="space-y-2 pt-2 border-t border-slate-100"
        >
          <label className="block text-xs font-semibold text-slate-600">
            Input Kode Unik Tiket Manual
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Contoh: TCK-1-2-1137"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={verifying}
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              {verifying ? "Cek..." : "Verifikasi"}
            </button>
          </div>
        </form>

        {/* Verification Result */}
        {result && (
          <div
            className={`p-4 rounded-xl border space-y-2 ${
              result.status === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : result.message.includes("Digunakan")
                ? "bg-amber-50 border-amber-200 text-amber-900"
                : "bg-rose-50 border-rose-200 text-rose-900"
            }`}
          >
            <div className="flex items-center gap-2 font-bold">
              {result.status === "success" ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              ) : result.message.includes("Digunakan") ? (
                <AlertTriangle className="w-5 h-5 text-amber-600" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-600" />
              )}
              <span>{result.message}</span>
            </div>
            {result.ticket && (
              <div className="text-xs space-y-1 pl-7 opacity-90">
                <p>
                  <strong>Event:</strong> {result.ticket.order.event.name}
                </p>
                <p>
                  <strong>Kategori:</strong> {result.ticket.ticketCategory.name}
                </p>
                <p>
                  <strong>Pemegang:</strong> {result.ticket.order.customerName}
                </p>
                <p className="font-mono">{result.ticket.uniqueCode}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: Recent Check-ins */}
      <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-indigo-600" />
          <h2 className="text-lg font-bold text-slate-900">
            Riwayat Check-in Terbaru
          </h2>
        </div>

        {recent.length === 0 ? (
          <p className="text-sm text-slate-500 py-8 text-center">
            Belum ada tiket yang melakukan check-in.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {recent.map((item) => (
              <div
                key={item.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {item.order.customerName}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {item.order.event.name} • {item.ticketCategory.name}
                  </p>
                  <p className="text-[11px] font-mono text-indigo-600">
                    {item.uniqueCode}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Checked-in
                  </span>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {new Date(item.checkedInAt).toLocaleString("id-ID")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
