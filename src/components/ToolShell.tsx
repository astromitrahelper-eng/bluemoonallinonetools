import React from 'react';
import { ArrowLeft, ExternalLink, Heart, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORY_PHOTOS } from '../data/categoryMedia';
import { ToolItem } from '../data/tools';
import { CategoryIcon } from './CategoryIcon';
import { ShareBar } from './ShareBar';
import { AffiliatePartnersSection, ProductMedia } from './AffiliatePartnersSection';

interface ToolShellProps {
  tool: ToolItem;
  children: React.ReactNode;
}

export function ToolShell({ tool, children }: ToolShellProps) {
  const { lang, t, categories, tools, favorites, toggleFavorite, navigate, ads, affiliates } = useApp();
  const category = categories.find((c) => c.id === tool.categoryId);
  const isFav = favorites.includes(tool.slug);
  const related = tools.filter((item) => item.categoryId === tool.categoryId && item.slug !== tool.slug).slice(0, 6);
  const sidebarAd = ads.find((a) => a.placement === 'tool-sidebar' && a.active);
  const sidebarAffiliate =
    affiliates.find((a) => a.active && a.id === 'aff-sony-zv1f-vlogging-camera') ||
    affiliates.find((a) => a.active && a.placement === 'home') ||
    affiliates.find((a) => a.active);

  const name = lang === 'as' ? tool.nameAs : tool.nameEn;
  const desc = lang === 'as' ? tool.descAs : tool.descEn;
  const catName = category ? (lang === 'as' ? category.nameAs : category.nameEn) : '';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-6 no-print">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="hover:text-blue-700 dark:hover:text-blue-400"
        >
          {t.nav.home}
        </a>
        <span aria-hidden="true">/</span>
        {category && (
          <>
            <a
              href={category.route}
              onClick={(e) => {
                e.preventDefault();
                navigate(category.route);
              }}
              className="hover:text-blue-700 dark:hover:text-blue-400"
            >
              {catName}
            </a>
            <span aria-hidden="true">/</span>
          </>
        )}
        <span className="text-slate-800 dark:text-slate-200 font-medium">{name}</span>
      </nav>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800 mb-8 no-print">
        <div className="space-y-2 max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>#{String(tool.id).padStart(2, '0')}</span>
            <span aria-hidden="true">·</span>
            <span>{catName}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400">
              <Info className="w-3.5 h-3.5" />
              {tool.requiresAI ? tool.externalApiNote || t.toolUi.aiNotice : t.toolUi.localNotice}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            {name}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">{desc}</p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {category && (
            <button
              type="button"
              onClick={() => navigate(category.route)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {t.toolUi.backToCategory} {catName}
            </button>
          )}
          <button
            type="button"
            onClick={() => toggleFavorite(tool.slug)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isFav
                ? 'border-blue-700 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
            {isFav ? t.toolUi.favoriteRemove : t.toolUi.favoriteAdd}
          </button>
        </div>
      </div>

      {/* Main Tool Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-9 min-w-0 space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-5 sm:p-6">
            {children}
          </div>

          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {lang === 'as' ? `${name} — কেনেকৈ ব্যৱহাৰ কৰিব` : `How to Use ${name}`}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {lang === 'as'
                ? `${name} (${catName}) হৈছে BLUEMOON CK ENTERPRISES-ৰ বিনামূলীয়া অনলাইন সঁজুলি। ${desc} মোবাইল আৰু কম্পিউটাৰ দুয়োটাতে দ্ৰুত আৰু নিৰ্ভৰযোগ্য ফলাফলৰ বাবে এই সঁজুলিটো নিৰ্মাণ কৰা হৈছে।`
                : `${name} is a free online utility in our ${catName} collection at BLUEMOON CK ENTERPRISES. ${desc} Designed for fast performance on mobile and desktop browsers with clean, export-ready output.`}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
              <div className="rounded-lg bg-slate-50 dark:bg-slate-900/60 p-3.5 border border-slate-200/80 dark:border-slate-800 space-y-1">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  {lang === 'as' ? '১. তথ্য বা ফাইল দিয়ক' : '1. Enter Input or Upload'}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {lang === 'as'
                    ? 'ওপৰৰ ইনপুট অংশত আপোনাৰ টেক্সট, সংখ্যা বা ফাইল সংযোগ কৰি প্ৰয়োজনীয় বিকল্প বাছি লওক।'
                    : 'Provide your text, numbers, or file directly inside the workspace above and adjust any options.'}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 dark:bg-slate-900/60 p-3.5 border border-slate-200/80 dark:border-slate-800 space-y-1">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  {lang === 'as' ? '২. তাৎক্ষণিকভাৱে প্ৰচেছ কৰক' : '2. Run & Review Result'}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {tool.requiresAI
                    ? lang === 'as'
                      ? 'HTTPS-সুৰক্ষিত চাৰ্ভাৰৰ জৰিয়তে তাৎক্ষণিকভাৱে AI ফলাফল লাভ কৰক আৰু প্ৰয়োজন অনুসৰি সম্পাদনা কৰক।'
                      : 'Requests run over secure HTTPS via our AI endpoint so API credentials never touch your browser.'
                    : lang === 'as'
                      ? 'সকলো গণনা আৰু ফাইল প্ৰচেছিং আপোনাৰ ব্ৰাউজাৰতেই সম্পন্ন হয় — কোনো ফাইল চাৰ্ভাৰত সংৰক্ষণ নহয়।'
                      : 'All processing runs locally inside your browser for speed and complete privacy without uploading files.'}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 dark:bg-slate-900/60 p-3.5 border border-slate-200/80 dark:border-slate-800 space-y-1">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  {lang === 'as' ? '৩. কপি বা ডাউনলোড কৰক' : '3. Copy, Print, or Export'}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {lang === 'as'
                    ? 'ফলাফলটো এক ক্লিকতে কপি, প্ৰিণ্ট বা PDF/ফাইল হিচাপে ডাউনলোড কৰি ব্যৱহাৰ কৰক।'
                    : 'Copy, print, or save your generated output cleanly for study, office, or business workflows.'}
                </p>
              </div>
            </div>
            {tool.keywords.length > 0 && (
              <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                {lang === 'as' ? 'মূল বিষয়: ' : 'Topics: '}
                {tool.keywords.join(', ')}
              </p>
            )}
          </section>

          <ShareBar title={name} description={desc} path={`/tool/${tool.slug}`} kind="tool" />
          <AffiliatePartnersSection context="tool" categoryId={tool.categoryId} />
        </div>

        {/* Sidebar: Category Visual, Optional Ad & Related Tools */}
        <aside className="lg:col-span-3 space-y-6 no-print">
          {category && CATEGORY_PHOTOS[category.id] && (
            <button
              type="button"
              onClick={() => navigate(category.route)}
              className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] overflow-hidden hover:border-blue-600 dark:hover:border-blue-500 transition-colors cursor-pointer"
            >
              <div className="aspect-video w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
                <img
                  src={CATEGORY_PHOTOS[category.id]}
                  alt={catName}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-3.5 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
                  <CategoryIcon icon={category.icon} className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{catName}</p>
                  <p className="text-xs text-blue-700 dark:text-blue-400">Section {String(category.number).padStart(2, '0')}</p>
                </div>
              </div>
            </button>
          )}

          {sidebarAd && (
            <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 p-4">
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">Featured Partner</p>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1">{sidebarAd.title}</h3>
              {sidebarAd.description && (
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{sidebarAd.description}</p>
              )}
              <button
                type="button"
                onClick={() => {
                  fetch(`/api/ads/${sidebarAd.id}/click`, { method: 'POST' }).catch(() => {});
                  if (sidebarAd.targetUrl.startsWith('/')) navigate(sidebarAd.targetUrl);
                  else window.location.href = sidebarAd.targetUrl;
                }}
                className="mt-3 w-full px-3 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
              >
                {sidebarAd.ctaText || 'Learn More'}
              </button>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3">{t.toolUi.relatedTools}</h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {related.map((item) => (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => navigate(`/tool/${item.slug}`)}
                  className="w-full text-left py-2.5 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition-colors cursor-pointer"
                >
                  {item.id}. {lang === 'as' ? item.nameAs : item.nameEn}
                </button>
              ))}
            </div>
          </div>

          {!sidebarAd && sidebarAffiliate && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-4 space-y-3">
              <div className="flex items-center justify-between text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                <span>{lang === 'as' ? 'প্ৰস্তাৱিত সামগ্ৰী · Affiliate' : 'Partner Product · Affiliate'}</span>
                <button
                  type="button"
                  onClick={() => navigate('/disclaimer')}
                  className="text-slate-500 dark:text-slate-400 hover:underline font-normal cursor-pointer"
                >
                  {lang === 'as' ? 'নীতি' : 'Info'}
                </button>
              </div>
              <a
                href={sidebarAffiliate.affiliateUrl}
                target="_blank"
                rel="sponsored noopener noreferrer"
                onClick={() => fetch(`/api/affiliates/${sidebarAffiliate.id}/click`, { method: 'POST' }).catch(() => {})}
                className="group block"
              >
                <ProductMedia
                  item={sidebarAffiliate}
                  title={lang === 'as' ? sidebarAffiliate.titleAs : sidebarAffiliate.titleEn}
                />
              </a>
              <div className="space-y-1">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {sidebarAffiliate.storeName} · {sidebarAffiliate.categoryTag}
                </p>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2">
                  {lang === 'as' ? sidebarAffiliate.titleAs : sidebarAffiliate.titleEn}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                  {lang === 'as' ? sidebarAffiliate.descriptionAs : sidebarAffiliate.descriptionEn}
                </p>
              </div>
              <a
                href={sidebarAffiliate.affiliateUrl}
                target="_blank"
                rel="sponsored noopener noreferrer"
                onClick={() => fetch(`/api/affiliates/${sidebarAffiliate.id}/click`, { method: 'POST' }).catch(() => {})}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>{sidebarAffiliate.ctaText || (lang === 'as' ? 'মূল্য চাওক' : 'View on Amazon')}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
