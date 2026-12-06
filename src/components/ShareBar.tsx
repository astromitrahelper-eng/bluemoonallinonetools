import React, { useState } from 'react';
import { Check, Copy, MessageCircle, Send, Share2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface ShareBarProps {
  title: string;
  description?: string;
  path: string;
  kind?: 'tool' | 'category' | 'directory';
}

function getShareUrl(path: string): string {
  if (typeof window === 'undefined') {
    return `https://blumoonckenterprise.org${path}`;
  }
  return `${window.location.origin}${path}`;
}

export function ShareBar({ title, description, path, kind = 'tool' }: ShareBarProps) {
  const { t } = useApp();
  const [copied, setCopied] = useState(false);

  const shareUrl = getShareUrl(path);
  const shareText = description
    ? `${title} — ${description} (${t.brand})`
    : `${title} — ${t.brand} | ${t.tagline}`;

  const heading =
    kind === 'category'
      ? t.share.shareCategoryTitle
      : kind === 'directory'
      ? t.share.shareDirectoryTitle
      : t.share.shareToolTitle;

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: `${title} · ${t.brand}`,
        text: shareText,
        url: shareUrl,
      });
    } catch {
      // User cancelled share sheet
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`;
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`;
  const linkedinUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;

  return (
    <section
      aria-label={heading}
      className="no-print rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            <Share2 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <span>{heading}</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {t.share.shareSubtitle}
          </p>
        </div>
        <span className="text-xs font-mono text-slate-400 dark:text-slate-500 truncate max-w-xs">
          {path}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>{t.share.whatsapp}</span>
        </a>

        <a
          href={facebookUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>{t.share.facebook}</span>
        </a>

        <a
          href={twitterUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <span>{t.share.twitter}</span>
        </a>

        <a
          href={telegramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{t.share.telegram}</span>
        </a>

        <a
          href={linkedinUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0A66C2] hover:bg-[#004182] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <span>{t.share.linkedin}</span>
        </a>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? t.share.linkCopied : t.share.copyLink}</span>
        </button>

        {canNativeShare && (
          <button
            type="button"
            onClick={handleNativeShare}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{t.share.nativeShare}</span>
          </button>
        )}
      </div>
    </section>
  );
}

export function CompactShareLink({ title, path }: { title: string; path: string }) {
  const { t } = useApp();
  const [copied, setCopied] = useState(false);
  const shareUrl = getShareUrl(path);
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${title} — ${t.brand}\n${shareUrl}`)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        title={`${t.share.shareBtn} (${t.share.whatsapp})`}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
      >
        <MessageCircle className="w-3.5 h-3.5" />
        <span>{t.share.whatsapp}</span>
      </a>
      <button
        type="button"
        onClick={handleCopy}
        title={t.share.copyLink}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
        <span>{copied ? t.share.linkCopied : t.share.shareBtn}</span>
      </button>
    </div>
  );
}
