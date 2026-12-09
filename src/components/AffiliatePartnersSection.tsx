import React from 'react';
import { ExternalLink } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface AffiliatePartnersSectionProps {
  context: 'home' | 'tool';
  categoryId?: string;
}

export function AffiliatePartnersSection({ context, categoryId }: AffiliatePartnersSectionProps) {
  const { lang, affiliates, navigate } = useApp();

  const matching = affiliates.filter((item) => {
    if (!item.active) return false;
    if (context === 'home') {
      return item.placement === 'all' || item.placement === 'home';
    }
    if (item.placement === 'all') return true;
    if (item.placement === 'business' && categoryId === 'business-tools') return true;
    if (item.placement === 'pdf-image' && (categoryId === 'pdf-tools' || categoryId === 'image-tools')) return true;
    return false;
  });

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
          {matching.slice(0, 6).map((item) => (
            <div
              key={item.id}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {item.storeName} · {item.categoryTag}
                  {item.priceNote ? ` · ${item.priceNote}` : ''}
                </p>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {lang === 'as' ? item.titleAs : item.titleEn}
                </h3>
                {(item.descriptionEn || item.descriptionAs) && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                    {lang === 'as' ? item.descriptionAs : item.descriptionEn}
                  </p>
                )}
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
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
        <div>
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
            {lang === 'as' ? 'বাছনি কৰা সামগ্ৰী আৰু সহযোগী · Affiliate Link' : 'Featured Products & Partner Recommendations · Affiliate Links'}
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {matching.map((item) => (
          <div
            key={item.id}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {item.storeName} · {item.categoryTag}
                {item.priceNote ? ` · ${item.priceNote}` : ''}
              </p>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {lang === 'as' ? item.titleAs : item.titleEn}
              </h3>
              {(item.descriptionEn || item.descriptionAs) && (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                  {lang === 'as' ? item.descriptionAs : item.descriptionEn}
                </p>
              )}
            </div>
            <a
              href={item.affiliateUrl}
              target="_blank"
              rel="sponsored noopener noreferrer"
              onClick={() => trackClick(item.id)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <span>{item.ctaText || (lang === 'as' ? 'মূল্য চাওক' : 'Check Price')}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}
