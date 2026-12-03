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
import Pagination from "./Pagination";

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

const PAGE_SIZE = 5;

export default function TicketScannerClient() {
  const [manualCode, setManualCode] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [recent, setRecent] = useState<RecentCheckIn[]>([]);
  const [page, setPage] = useState(1);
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
        setPage(1);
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

  const pagedRecent = recent.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-5 bg-white rounded-xl border border-zinc-200 p-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-zinc-950">
            Verifikasi QR Tiket
          </h2>
          <button
            type="button"
            onClick={() => setCameraActive((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              cameraActive
                ? "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                : "bg-zinc-950 text-white hover:bg-zinc-800"
            }`}
          >
            {cameraActive ? (
              <>
                <CameraOff className="w-3.5 h-3.5" />
                Matikan Kamera
              </>
            ) : (
              <>
                <Camera className="w-3.5 h-3.5" />
                Aktifkan Kamera
              </>
            )}
          </button>
        </div>

        {cameraActive ? (
          <div
            id="qr-reader"
            className="rounded-lg overflow-hidden border border-zinc-200 bg-zinc-50"
          />
        ) : (
          <div className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50 p-6 text-center text-xs text-zinc-500">
            Aktifkan kamera untuk memindai QR Code atau input kode unik tiket secara manual di bawah ini.
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            verifyCode(manualCode);
          }}
          className="space-y-2 pt-2 border-t border-zinc-100"
        >
          <label className="block text-xs font-semibold text-zinc-600">
            Kode Unik Tiket Manual
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="TCK-..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-zinc-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <button
              type="submit"
              disabled={verifying}
              className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              {verifying ? "Cek..." : "Verifikasi"}
            </button>
          </div>
        </form>

        {result && (
          <div
            className={`p-4 rounded-lg border space-y-2 ${
              result.status === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : result.message.includes("Digunakan") ||
                  result.message.includes("hari pelaksanaan")
                ? "bg-amber-50 border-amber-200 text-amber-900"
                : "bg-rose-50 border-rose-200 text-rose-900"
            }`}
          >
            <div className="flex items-start gap-2 font-bold text-sm">
              {result.status === "success" ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : result.message.includes("Digunakan") ||
                result.message.includes("hari pelaksanaan") ? (
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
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

      <div className="lg:col-span-7 bg-white rounded-xl border border-zinc-200 overflow-hidden">
        <div className="p-5 border-b border-zinc-100 flex items-center gap-2">
          <History className="w-4 h-4 text-orange-600" />
          <h2 className="text-base font-bold text-zinc-950">
            Riwayat Check-in Terbaru
          </h2>
        </div>

        {recent.length === 0 ? (
          <p className="text-sm text-zinc-500 py-10 text-center">
            Belum ada tiket yang melakukan check-in.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="py-3 px-4">Pemegang & Kode</th>
                    <th className="py-3 px-4">Event & Kategori</th>
                    <th className="py-3 px-4 text-right">Waktu Check-in</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {pagedRecent.map((item) => (
                    <tr key={item.id} className="hover:bg-zinc-50/70">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-zinc-950">
                          {item.order.customerName}
                        </p>
                        <p className="text-xs font-mono text-zinc-500">
                          {item.uniqueCode}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-zinc-900 font-medium">
                          {item.order.event.name}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {item.ticketCategory.name}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span className="inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Checked-in
                        </span>
                        <p className="text-[11px] text-zinc-400 mt-1 tabular-nums">
                          {new Date(item.checkedInAt).toLocaleString("id-ID")}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              currentPage={page}
              totalItems={recent.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </div>
  );
}
