import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Calculator,
  Code2,
  FileText,
  Image as ImageIcon,
  Mail,
  MapPin,
  Search,
  SearchCheck,
  Share2,
  Sparkles,
  Type,
  Wrench,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ShareBar } from '../components/ShareBar';
import { AffiliatePartnersSection } from '../components/AffiliatePartnersSection';
import { CATEGORY_PHOTOS } from '../data/categoryMedia';

const BRAND_LOGO_IMG = '/src/assets/images/bluemoon_brand_logo_org_1796568295729.jpg';

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Sparkles,
  Image: ImageIcon,
  FileText,
  Type,
  Code2,
  Calculator,
  SearchCheck,
  Share2,
  Briefcase,
  Wrench,
};

export function HomePage() {
  const { lang, t, categories, tools, navigate, siteContent, ads } = useApp();
  const [query, setQuery] = useState('');

  const heroTitle = lang === 'as' ? siteContent.heroTitleAs : siteContent.heroTitleEn;
  const heroSubtitle = lang === 'as' ? siteContent.heroSubtitleAs : siteContent.heroSubtitleEn;
  const homeTopAd = ads.find((a) => a.placement === 'home-top' && a.active);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return tools
      .filter(
        (item) =>
          item.nameEn.toLowerCase().includes(q) ||
          item.nameAs.toLowerCase().includes(q) ||
          item.descEn.toLowerCase().includes(q) ||
          item.keywords.some((k) => k.toLowerCase().includes(q))
      )
      .slice(0, 8);
  }, [query, tools]);

  const popularTools = useMemo(() => tools.filter((item) => item.isPopular).slice(0, 8), [tools]);
  const featuredTools = useMemo(() => tools.filter((item) => item.isFeatured).slice(0, 6), [tools]);
  const recentTools = useMemo(
    () => [...tools].filter((item) => item.isRecent).sort((a, b) => b.id - a.id).slice(0, 6),
    [tools]
  );

  const faqs = lang === 'as'
    ? [
        { q: 'এই প্লেটফৰ্মৰ সঁজুলিসমূহ ব্যৱহাৰ কৰিবলৈ বিনামূলীয়া নেকি?', a: 'হয়, সকলো ১০০টা সঁজুলি পঞ্জীয়ন নকৰাকৈয়ে ব্যৱহাৰ কৰিব পাৰি। একাউণ্ট খুলিলে প্ৰিয় সঁজুলি আৰু ইতিহাস সংৰক্ষণ হয়।' },
        { q: 'মোৰ PDF আৰু ছবিবোৰ সুৰক্ষিত নেকি?', a: 'ছবি আৰু PDF সঁজুলিবোৰ আপোনাৰ ব্ৰাউজাৰৰ ভিতৰতেই চলে। আপোনাৰ ফাইল কোনো বাহিৰৰ চাৰ্ভাৰলৈ নাযায়।' },
        { q: 'অসমীয়া ভাষাত সঁজুলিবোৰ ব্যৱহাৰ কৰিব পাৰি নেকি?', a: 'হয়, ওপৰৰ টুলবাৰৰ পৰা যিকোনো সময়তে ইংৰাজী আৰু অসমীয়া ভাষাৰ মাজত সলনি কৰিব পাৰি।' },
      ]
    : [
        { q: 'Are all 100 tools free to use?', a: 'Yes. All tools are accessible right in your browser. Creating a free account saves your favorite tools and usage history across sessions.' },
        { q: 'Do Image and PDF tools upload my files to external servers?', a: 'No. All Image, PDF, Text, Developer, Calculator, and File Utility tools run directly inside your browser for complete privacy.' },
        { q: 'How are the AI-powered tools secured?', a: 'AI tools route requests through our secure backend API so API credentials remain protected on the server.' },
      ];

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-50/90 via-white to-slate-50 dark:from-[#0B1528] dark:via-[#081020] dark:to-[#070D1B] border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <p className="text-xs sm:text-sm font-semibold text-blue-700 dark:text-blue-400">
                {t.hero.kicker}
              </p>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[46px] font-extrabold tracking-tight text-[#0B1528] dark:text-white leading-[1.12] text-balance">
                {heroTitle}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                {heroSubtitle}
              </p>

              {/* Main Search Bar */}
              <div className="relative max-w-2xl">
                <div className="flex items-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1B33] shadow-sm focus-within:ring-2 focus-within:ring-blue-700">
                  <Search className="w-5 h-5 text-slate-400 ml-4 shrink-0" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t.hero.searchPlaceholder}
                    aria-label={t.hero.searchPlaceholder}
                    className="w-full bg-transparent px-3.5 py-3.5 text-sm sm:text-base text-slate-900 dark:text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => navigate(query.trim() ? `/tools` : '/tools')}
                    className="mr-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {lang === 'as' ? 'বিচাৰক' : 'Search'}
                  </button>
                </div>

                {searchResults.length > 0 && (
                  <div className="absolute left-0 right-0 mt-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1B33] shadow-xl z-30 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                    {searchResults.map((item) => (
                      <button
                        key={item.slug}
                        type="button"
                        onClick={() => {
                          setQuery('');
                          navigate(`/tool/${item.slug}`);
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-blue-50 dark:hover:bg-blue-950/50 flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">
                            {item.id}. {lang === 'as' ? item.nameAs : item.nameEn}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                            {lang === 'as' ? item.descAs : item.descEn}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('/tools')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{t.hero.ctaPrimary}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/categories')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.hero.ctaSecondary}
                </button>
              </div>
            </div>

            {/* Hero Visual: Official 16:9 Corporate Brand Logo + Workspace */}
            <div className="lg:col-span-5 flex flex-col justify-center gap-3">
              <div className="w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white shadow-sm">
                <img
                  src={BRAND_LOGO_IMG}
                  alt="BLUEMOON CK ENTERPRISES official corporate brand logo — Your Digital World, All in One Place"
                  className="w-full aspect-video object-contain"
                />
              </div>
              <div className="flex items-center justify-between px-1 text-xs text-slate-600 dark:text-slate-400">
                <span className="font-medium">blumoonckenterprise.org</span>
                <button
                  type="button"
                  onClick={() => navigate('/about')}
                  className="font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  {lang === 'as' ? 'ব্ৰেণ্ড ল’গ’ চাওক →' : 'View & Download Brand Kit →'}
                </button>
              </div>
            </div>
          </div>

          {/* 4-column summary strip */}
          <div className="mt-10 pt-8 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-6 tabular-nums">
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#0B1528] dark:text-white">{tools.length}</p>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                {lang === 'as' ? 'কাৰ্যকৰী ডিজিটেল সঁজুলি' : 'Working Digital Tools'}
              </p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#0B1528] dark:text-white">{categories.length}</p>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                {lang === 'as' ? 'মূল সঁজুলি বিভাগ' : 'Dedicated Tool Categories'}
              </p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#0B1528] dark:text-white">2</p>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                {lang === 'as' ? 'ভাষা: ইংৰাজী + অসমীয়া' : 'Languages: English & Assamese'}
              </p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#0B1528] dark:text-white">100%</p>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                {lang === 'as' ? 'ব্ৰাউজাৰ-সুৰক্ষিত প্ৰচেছিং' : 'Browser-Local File Privacy'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Optional Home Top Ad Banner */}
      {homeTopAd && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
          <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">Spotlight</p>
              <h2 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{homeTopAd.title}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">{homeTopAd.description}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                fetch(`/api/ads/${homeTopAd.id}/click`, { method: 'POST' }).catch(() => {});
                if (homeTopAd.targetUrl.startsWith('/')) navigate(homeTopAd.targetUrl);
                else window.location.href = homeTopAd.targetUrl;
              }}
              className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              {homeTopAd.ctaText}
            </button>
          </div>
        </section>
      )}

      {/* Popular Tools */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {t.sections.popular}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/tools')}
            className="text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.nav.allTools} →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {popularTools.map((tool) => {
            const cat = categories.find((c) => c.id === tool.categoryId);
            return (
              <button
                key={tool.slug}
                type="button"
                onClick={() => navigate(`/tool/${tool.slug}`)}
                className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-5 hover:border-blue-600 dark:hover:border-blue-500 transition-colors cursor-pointer flex flex-col justify-between gap-3"
              >
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    #{String(tool.id).padStart(2, '0')} · {cat ? (lang === 'as' ? cat.nameAs : cat.nameEn) : ''}
                  </p>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1.5">
                    {lang === 'as' ? tool.nameAs : tool.nameEn}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5 line-clamp-2">
                    {lang === 'as' ? tool.descAs : tool.descEn}
                  </p>
                </div>
                <span className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                  {lang === 'as' ? 'সঁজুলি খোলক →' : 'Open Tool →'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 10 Main Categories */}
      <section className="bg-white dark:bg-[#0B1528]/60 border-y border-slate-200 dark:border-slate-800 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                {t.sections.categoriesTitle}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-1">
                {t.sections.categoriesSub}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/categories')}
              className="text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.nav.categories} →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {categories.map((cat) => {
              const IconComp = CATEGORY_ICONS[cat.icon] || Wrench;
              const count = tools.filter((tItem) => tItem.categoryId === cat.id).length;
              const photoUrl = CATEGORY_PHOTOS[cat.id];
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigate(cat.route)}
                  className="group text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D172B] p-4 hover:border-blue-600 dark:hover:border-blue-500 transition-all cursor-pointer flex flex-col justify-between gap-3"
                >
                  <div className="space-y-3">
                    {/* Icon paired side-by-side with its official theme photo */}
                    <div className="flex items-center gap-2.5">
                      <div className="w-11 h-11 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0 shadow-sm">
                        <IconComp className="w-5 h-5" />
                      </div>
                      {photoUrl && (
                        <div className="flex-1 aspect-video rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700/80 bg-slate-200 dark:bg-slate-800">
                          <img
                            src={photoUrl}
                            alt={lang === 'as' ? cat.nameAs : cat.nameEn}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        Section {String(cat.number).padStart(2, '0')} · {count} tools
                      </p>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                        {lang === 'as' ? cat.nameAs : cat.nameEn}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                        {lang === 'as' ? cat.descAs : cat.descEn}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured & Recently Added Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mb-5">
              {t.sections.featured}
            </h2>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0D172B]">
              {featuredTools.map((tool) => (
                <button
                  key={tool.slug}
                  type="button"
                  onClick={() => navigate(`/tool/${tool.slug}`)}
                  className="w-full text-left px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-900/50 flex items-center justify-between gap-4 cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {tool.id}. {lang === 'as' ? tool.nameAs : tool.nameEn}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-1">
                      {lang === 'as' ? tool.descAs : tool.descEn}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mb-5">
              {t.sections.recent}
            </h2>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0D172B]">
              {recentTools.map((tool) => (
                <button
                  key={tool.slug}
                  type="button"
                  onClick={() => navigate(`/tool/${tool.slug}`)}
                  className="w-full text-left px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-900/50 flex items-center justify-between gap-4 cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {tool.id}. {lang === 'as' ? tool.nameAs : tool.nameEn}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-1">
                      {lang === 'as' ? tool.descAs : tool.descEn}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Us & How It Works */}
      <section className="bg-white dark:bg-[#0B1528]/60 border-y border-slate-200 dark:border-slate-800 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mb-6">
              {t.sections.whyTitle}
            </h2>
            <div className="space-y-5">
              {[
                {
                  num: '01.',
                  title: lang === 'as' ? 'সম্পূৰ্ণ ১০০টা কাৰ্যকৰী সঁজুলি' : 'All 100 Genuine Working Tools',
                  body: lang === 'as' ? 'কোনো ভুৱা বুটাম নাই — প্ৰতিটো সঁজুলিয়ে প্ৰকৃত ইনপুট লৈ সঠিক ফলাফল দিয়ে।' : 'Every single tool executes real calculations, file conversions, or server-secured AI inference.',
                },
                {
                  num: '02.',
                  title: lang === 'as' ? 'ব্ৰাউজাৰ-প্ৰথম গোপনীয়তা' : 'Browser-Local File Security',
                  body: lang === 'as' ? 'ছবি আৰু PDF ফাইলবোৰ আপোনাৰ ডিভাইচৰ পৰা বাহিৰলৈ নোযোৱাকৈ কাম কৰে।' : 'Image, PDF, Text, Developer, and Utility tools run locally on your device without uploading files.',
                },
                {
                  num: '03.',
                  title: lang === 'as' ? 'অসমীয়া আৰু ইংৰাজী সমৰ্থন' : 'Built for Assam & Global Users',
                  body: lang === 'as' ? 'ভাৰতীয় GST হিচাপ, অসমীয়া অনুবাদ আৰু দ্বিভাষিক ইণ্টাৰফেছ উপলব্ধ।' : 'Full English and Assamese interface, Indian GST slabs, GSTIN invoices, and regional land units.',
                },
              ].map((item) => (
                <div key={item.num} className="flex gap-4">
                  <span className="font-mono text-sm font-bold text-blue-700 dark:text-blue-400 pt-0.5">{item.num}</span>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">{item.title}</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mb-6">
              {t.sections.howTitle}
            </h2>
            <div className="space-y-5">
              {[
                {
                  num: '01.',
                  title: lang === 'as' ? 'সঁজুলি বাছি লওক' : 'Choose Your Tool',
                  body: lang === 'as' ? '১০টা বিভাগৰ পৰা বা মূল চাৰ্চ বাৰৰ পৰা আপোনাক লগা সঁজুলিটো খোলক।' : 'Search by keyword or browse any of the 10 dedicated sections.',
                },
                {
                  num: '02.',
                  title: lang === 'as' ? 'তথ্য বা ফাইল দিয়ক' : 'Provide Input or File',
                  body: lang === 'as' ? 'টেক্সট লিখক, ছবি/PDF বাছি লওক বা প্ৰয়োজনীয় মান সংযোগ কৰক।' : 'Enter your text, upload images or PDFs, or configure parameters.',
                },
                {
                  num: '03.',
                  title: lang === 'as' ? 'ফলাফল কপি বা ডাউনলোড কৰক' : 'Copy, Print, or Download',
                  body: lang === 'as' ? 'তাৎক্ষণিকভাৱে ফলাফল কপি কৰক অথবা PDF/PNG/CSV হিচাপে ডাউনলোড কৰক।' : 'Get instant results ready to copy, print to PDF, or export cleanly.',
                },
              ].map((step) => (
                <div key={step.num} className="flex gap-4">
                  <span className="font-mono text-sm font-bold text-blue-700 dark:text-blue-400 pt-0.5">{step.num}</span>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">{step.title}</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{step.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ & Contact Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {t.sections.faqTitle}
              </h2>
              <button type="button" onClick={() => navigate('/faq')} className="text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer">
                {t.nav.faq} →
              </button>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0D172B]">
              {faqs.map((f, i) => (
                <div key={i} className="p-5">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">{f.q}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5">{f.a}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#0B1528] text-white p-7 space-y-5 h-full flex flex-col justify-between">
              <div className="space-y-3">
                <h2 className="font-display text-2xl font-bold">{t.sections.contactTitle}</h2>
                <p className="text-sm text-slate-300">
                  {lang === 'as'
                    ? 'ব্যৱসায়িক সহায়, নতুন সঁজুলিৰ পৰামৰ্শ বা কাৰিকৰী যোগাযোগৰ বাবে আমাৰ সৈতে কথা পাতক।'
                    : 'Need support, custom enterprise tools, or have feedback? Reach our team directly.'}
                </p>
                <div className="space-y-2 pt-2 text-sm text-slate-300">
                  <p className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-blue-400 shrink-0" />
                    <span>{t.location} · {t.pin}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-blue-400 shrink-0" />
                    <a href={`mailto:${t.email}`} className="text-blue-300 hover:text-white">{t.email}</a>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="w-full py-3 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {t.nav.contact}
              </button>
            </div>
          </div>
        </div>
      </section>

      <AffiliatePartnersSection context="home" />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
        <ShareBar
          title={t.brand}
          description={t.tagline}
          path="/"
          kind="directory"
        />
      </section>
    </div>
  );
}
