import React, { useState } from 'react';
import { ExternalLink, ShoppingBag } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AffiliatePartnerItem } from '../data/affiliates';

interface AffiliatePartnersSectionProps {
  context: 'home' | 'tool';
  categoryId?: string;
}

function StudioCameraVisual({ variant }: { variant: 'mirrorless-zoom' | 'dslr-telephoto' }) {
  const isTele = variant === 'dslr-telephoto';
  const lensLabel = isTele ? '18-135mm OSS' : '16-50mm PZ';
  const mpLabel = isTele ? '24.2MP · 4K' : '26MP · 4K 60p';

  return (
    <div className="relative w-full h-full bg-gradient-to-br from-slate-200 via-stone-100 to-slate-200 dark:from-slate-800 dark:via-[#111C35] dark:to-slate-900 flex items-center justify-center p-4 overflow-hidden select-none">
      <svg
        viewBox="0 0 320 220"
        className="w-full h-full max-w-[260px] drop-shadow-md"
        role="img"
        aria-label={isTele ? 'Mirrorless camera with 18-135mm zoom lens' : 'Mirrorless vlog camera with 16-50mm lens'}
      >
        <defs>
          <linearGradient id={`body-${variant}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#262F3F" />
            <stop offset="100%" stopColor="#0E1525" />
          </linearGradient>
          <linearGradient id={`glass-${variant}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.6" />
          </linearGradient>
        </defs>

        {/* Studio tabletop shadow */}
        <ellipse cx="165" cy="186" rx="108" ry="12" fill="#0F172A" opacity="0.16" />

        {/* Flip / Tilt LCD screen */}
        <rect
          x="32"
          y="78"
          width="54"
          height="74"
          rx="4"
          fill="#1E293B"
          stroke="#475569"
          strokeWidth="2"
        />
        <rect x="37" y="83" width="44" height="64" rx="2" fill="#0B1528" />

        {/* Camera body */}
        <rect
          x="84"
          y="58"
          width="164"
          height="112"
          rx="12"
          fill={`url(#body-${variant})`}
        />

        {/* Grip contour */}
        <rect x="210" y="64" width="38" height="102" rx="10" fill="#182030" />

        {/* Top viewfinder / mic housing */}
        {isTele ? (
          <path d="M126 58 L138 36 L194 36 L206 58 Z" fill="#1E293B" />
        ) : (
          <rect x="132" y="42" width="66" height="16" rx="5" fill="#1E293B" />
        )}

        {/* Shutter & dials */}
        <rect x="218" y="48" width="22" height="10" rx="3" fill="#475569" />
        <circle cx="198" cy="52" r="9" fill="#334155" />
        <circle cx="229" cy="60" r="5" fill="#DC2626" />

        {/* Lens barrel */}
        <circle cx="158" cy="116" r="54" fill="#0B1120" stroke="#475569" strokeWidth="3" />
        <circle cx="158" cy="116" r="45" fill="#1E293B" stroke="#334155" strokeWidth="2" />
        {isTele && <circle cx="158" cy="116" r="39" fill="none" stroke="#94A3B8" strokeWidth="1" strokeDasharray="3 3" />}
        <circle cx="158" cy="116" r="31" fill={`url(#glass-${variant})`} stroke="#64748B" strokeWidth="1.5" />
        <circle cx="158" cy="116" r="14" fill="#020617" />
        <ellipse cx="148" cy="104" rx="9" ry="5" fill="#93C5FD" opacity="0.45" transform="rotate(-28 148 104)" />

        {/* Subtle technical readout bottom-right */}
        <text x="160" y="206" textAnchor="middle" fill="#64748B" fontSize="11" fontFamily="monospace" fontWeight="600">
          {mpLabel} · {lensLabel}
        </text>
      </svg>
    </div>
  );
}

export function ProductMedia({ item, title }: { item: AffiliatePartnerItem; title: string }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (item.imageUrl && !imgFailed) {
    return (
      <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-900">
        <img
          src={item.imageUrl}
          alt={title}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  if (item.visualVariant) {
    return (
      <div className="aspect-[4/3] w-full overflow-hidden rounded-lg">
        <StudioCameraVisual variant={item.visualVariant} />
      </div>
    );
  }

  return (
    <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-gradient-to-br from-blue-50 via-slate-100 to-slate-200 dark:from-slate-800 dark:via-[#111C35] dark:to-slate-900 flex flex-col items-center justify-center p-4 text-center gap-2">
      <ShoppingBag className="w-8 h-8 text-blue-700 dark:text-blue-400" />
      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 line-clamp-2">{item.categoryTag}</span>
    </div>
  );
}

export function AffiliatePartnersSection({ context, categoryId }: AffiliatePartnersSectionProps) {
  const { lang, affiliates, navigate } = useApp();

  const matching = React.useMemo(() => {
    const active = affiliates.filter((item) => item.active);
    if (context === 'home') {
      return active.filter((item) => item.placement === 'all' || item.placement === 'home');
    }
    const prioritized = active.filter((item) => {
      if (item.placement === 'all') return true;
      if (item.placement === 'business' && categoryId === 'business-tools') return true;
      if (item.placement === 'pdf-image' && (categoryId === 'pdf-tools' || categoryId === 'image-tools')) return true;
      return false;
    });
    const seen = new Set(prioritized.map((p) => p.id));
    const extras = active.filter((item) => !seen.has(item.id));
    return [...prioritized, ...extras].slice(0, 3);
  }, [affiliates, context, categoryId]);

  if (matching.length === 0) return null;

  const trackClick = (id: string) => {
    fetch(`/api/affiliates/${id}/click`, { method: 'POST' }).catch(() => {});
  };

  if (context === 'tool') {
    return (
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-5 sm:p-6 space-y-4 no-print">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {lang === 'as' ? 'উপযোগী সামগ্ৰী আৰু সহযোগী' : 'Recommended Products & Partners'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {lang === 'as'
                ? 'Affiliate সংযোগ · অতিৰিক্ত খৰচ নোহোৱাকৈ সমৰ্থন'
                : 'Affiliate links · Helps keep all tools free at no extra cost to you'}
              {' · '}
              <button
                type="button"
                onClick={() => navigate('/disclaimer')}
                className="text-blue-700 dark:text-blue-400 hover:underline font-medium cursor-pointer"
              >
                {lang === 'as' ? 'নীতি চাওক' : 'Disclosure'}
              </button>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {matching.slice(0, 6).map((item) => {
            const title = lang === 'as' ? item.titleAs : item.titleEn;
            return (
              <div
                key={item.id}
                className="group rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <a
                    href={item.affiliateUrl}
                    target="_blank"
                    rel="sponsored noopener noreferrer"
                    onClick={() => trackClick(item.id)}
                    className="block"
                  >
                    <ProductMedia item={item} title={title} />
                  </a>
                  <div className="space-y-1">
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {item.storeName} · {item.categoryTag}
                      {item.priceNote ? ` · ${item.priceNote}` : ''}
                    </p>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2">{title}</h3>
                    {(item.descriptionEn || item.descriptionAs) && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                        {lang === 'as' ? item.descriptionAs : item.descriptionEn}
                      </p>
                    )}
                  </div>
                </div>
                <a
                  href={item.affiliateUrl}
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                  onClick={() => trackClick(item.id)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{item.ctaText || (lang === 'as' ? 'মূল্য চাওক' : 'Check Price')}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
        <div>
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
            {lang === 'as'
              ? 'বাছনি কৰা সামগ্ৰী আৰু সহযোগী · Affiliate Link'
              : 'Featured Products & Partner Recommendations · Affiliate Links'}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
            {lang === 'as' ? 'উপযোগী সামগ্ৰী আৰু সহযোগী' : 'Recommended Products & Partners'}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => navigate('/disclaimer')}
          className="text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          {lang === 'as' ? 'Affiliate নীতি চাওক →' : 'Affiliate Disclosure →'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {matching.map((item) => {
          const title = lang === 'as' ? item.titleAs : item.titleEn;
          return (
            <div
              key={item.id}
              className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-4 flex flex-col justify-between gap-4 hover:border-blue-600 dark:hover:border-blue-500 transition-colors"
            >
              <div className="space-y-3">
                <a
                  href={item.affiliateUrl}
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                  onClick={() => trackClick(item.id)}
                  className="block"
                >
                  <ProductMedia item={item} title={title} />
                </a>

                <div className="space-y-1.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.storeName} · {item.categoryTag}
                    {item.priceNote ? ` · ${item.priceNote}` : ''}
                  </p>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white line-clamp-2">{title}</h3>
                  {(item.descriptionEn || item.descriptionAs) && (
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                      {lang === 'as' ? item.descriptionAs : item.descriptionEn}
                    </p>
                  )}
                </div>
              </div>

              <a
                href={item.affiliateUrl}
                target="_blank"
                rel="sponsored noopener noreferrer"
                onClick={() => trackClick(item.id)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>{item.ctaText || (lang === 'as' ? 'মূল্য চাওক' : 'Check Price')}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          );
        })}
      </div>
    </section>
  );
}
