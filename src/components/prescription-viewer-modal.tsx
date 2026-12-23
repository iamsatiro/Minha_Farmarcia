"use client";

import { useEffect } from "react";
import { ExternalLink, X } from "lucide-react";

interface PrescriptionViewerModalProps {
  prescription: {
    id: string;
    title: string;
    originalFilename: string;
    mimeType: string;
  } | null;
  onClose: () => void;
}

export function PrescriptionViewerModal({
  prescription,
  onClose,
}: PrescriptionViewerModalProps) {
  useEffect(() => {
    if (!prescription) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [prescription, onClose]);

  if (!prescription) return null;

  const fileUrl = `/api/prescriptions/${prescription.id}/file`;
  const isPdf = prescription.mimeType === "application/pdf";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="prescription-viewer-title"
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/90 backdrop-blur-xs"
    >
      <header className="flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-4 py-3 text-slate-100">
        <div className="min-w-0">
          <h2
            id="prescription-viewer-title"
            className="truncate text-sm font-semibold"
          >
            {prescription.title}
          </h2>
          <p className="truncate text-xs text-slate-400">
            {prescription.originalFilename}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <a
            href={fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Nova aba</span>
          </a>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar visualizador"
            className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className="flex flex-1 items-center justify-center overflow-auto p-3 sm:p-6">
        {isPdf ? (
          <iframe
            src={fileUrl}
            title={prescription.title}
            className="h-full min-h-[75vh] w-full max-w-5xl rounded-xl border border-slate-800 bg-white"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={fileUrl}
            alt={prescription.title}
            className="max-h-[85vh] w-auto max-w-full rounded-xl border border-slate-800 object-contain shadow-2xl"
          />
        )}
      </div>
    </div>
  );
}
