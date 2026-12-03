"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import { Download, CheckCircle2, Clock } from "lucide-react";

interface TicketItemProps {
  uniqueCode: string;
  categoryName: string;
  price: number;
  checkedInAt: string | null;
  eventName: string;
  eventDate: string;
  eventLocation: string;
  customerName: string;
  orderNumber: string;
  isPaid: boolean;
}

export default function TicketQrPdfCard({
  uniqueCode,
  categoryName,
  price,
  checkedInAt,
  eventName,
  eventDate,
  eventLocation,
  customerName,
  orderNumber,
  isPaid,
}: TicketItemProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  useEffect(() => {
    if (!isPaid) return;
    QRCode.toDataURL(uniqueCode, {
      width: 300,
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then(setQrDataUrl)
      .catch(console.error);
  }, [uniqueCode, isPaid]);

  function handleDownloadPdf() {
    if (!qrDataUrl) return;
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a5" });

    // Header Banner
    doc.setFillColor(79, 70, 229);
    doc.rect(0, 0, 148, 34, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("SACKET E-TICKET", 14, 15);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(orderNumber, 14, 24);

    // Event Info
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text(eventName, 14, 48, { maxWidth: 120 });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(`Pemegang Tiket : ${customerName}`, 14, 62);
    doc.text(`Kategori Tiket : ${categoryName}`, 14, 70);
    doc.text(`Tanggal Acara  : ${eventDate}`, 14, 78);
    doc.text(`Lokasi         : ${eventLocation}`, 14, 86, { maxWidth: 120 });
    doc.text(`Harga          : Rp ${price.toLocaleString("id-ID")}`, 14, 96);

    // QR Code Box
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(39, 106, 70, 76, 4, 4);
    doc.addImage(qrDataUrl, "PNG", 44, 110, 60, 60);
    doc.setFont("courier", "bold");
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(uniqueCode, 74, 177, { align: "center" });

    // Footer
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      "Tunjukkan QR Code ini kepada petugas scanner di pintu masuk venue.",
      74,
      195,
      { align: "center" }
    );

    doc.save(`e-ticket-${uniqueCode}.pdf`);
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row items-center gap-6">
      {isPaid ? (
        <div className="w-36 h-36 rounded-xl border border-slate-200 bg-white p-2 flex items-center justify-center shrink-0">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`QR ${uniqueCode}`}
              className="w-full h-full object-contain"
            />
          ) : (
            <span className="text-xs text-slate-400">Memuat QR...</span>
          )}
        </div>
      ) : (
        <div className="w-36 h-36 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-center p-3 shrink-0">
          <span className="text-xs text-slate-500">
            QR Code aktif setelah lunas
          </span>
        </div>
      )}

      <div className="flex-1 space-y-2 text-center sm:text-left w-full">
        <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2">
          <span className="text-base font-bold text-slate-900">
            {categoryName}
          </span>
          {checkedInAt ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Sudah Check-in
            </span>
          ) : isPaid ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
              <Clock className="w-3.5 h-3.5" />
              Siap Digunakan
            </span>
          ) : null}
        </div>

        <p className="text-xs font-mono bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg inline-block">
          {uniqueCode}
        </p>

        <p className="text-sm text-slate-600">
          Harga Satuan:{" "}
          <span className="font-semibold text-slate-900">
            Rp {price.toLocaleString("id-ID")}
          </span>
        </p>

        {isPaid && (
          <div className="pt-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={!qrDataUrl}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              Download E-Ticket (PDF)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
