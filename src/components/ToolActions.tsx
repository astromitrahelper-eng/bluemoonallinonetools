import React, { useState } from 'react';
import { AlertCircle, Check, Copy, Download, Loader2, Play, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function ToolError({ message }: { message: string | null }) {
  const { t } = useApp();
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-3.5 text-sm text-red-800 dark:text-red-300"
    >
      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
      <div>
        <p className="font-semibold">{t.toolUi.errorTitle}</p>
        <p className="text-xs sm:text-sm mt-0.5">{message}</p>
      </div>
    </div>
  );
}

export function CopyButton({ text, label }: { text: string; label?: string }) {
  const { t } = useApp();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // fallback
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={!text}
      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
    >
      {copied ? <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-4 h-4" />}
      <span>{copied ? t.toolUi.copied : label || t.toolUi.copy}</span>
    </button>
  );
}

export function DownloadTextButton({
  text,
  filename,
  mimeType = 'text/plain;charset=utf-8',
  label,
}: {
  text: string;
  filename: string;
  mimeType?: string;
  label?: string;
}) {
  const { t } = useApp();

  const handleDownload = () => {
    if (!text) return;
    const blob = new Blob([text], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={!text}
      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
    >
      <Download className="w-4 h-4" />
      <span>{label || t.toolUi.download}</span>
    </button>
  );
}

export function ProcessResetBar({
  onProcess,
  onReset,
  loading = false,
  processLabel,
  extraActions,
}: {
  onProcess?: () => void;
  onReset: () => void;
  loading?: boolean;
  processLabel?: string;
  extraActions?: React.ReactNode;
}) {
  const { t } = useApp();
  return (
    <div className="flex flex-wrap items-center gap-3">
      {onProcess && (
        <button
          type="button"
          onClick={onProcess}
          disabled={loading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          <span>{loading ? t.toolUi.processing : processLabel || t.toolUi.process}</span>
        </button>
      )}
      {extraActions}
      <button
        type="button"
        onClick={onReset}
        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <RotateCcw className="w-4 h-4" />
        <span>{t.toolUi.reset}</span>
      </button>
    </div>
  );
}

export function downloadBlobUrl(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
