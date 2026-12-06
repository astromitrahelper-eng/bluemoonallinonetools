import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CategoryIcon } from '../components/CategoryIcon';
import { ShareBar, CompactShareLink } from '../components/ShareBar';
import { ToolShell } from '../components/ToolShell';
import { CATEGORY_PHOTOS } from '../data/categoryMedia';
import { ToolRenderer } from '../tools/ToolRenderer';

export function AllToolsPage() {
  const { lang, t, categories, tools, navigate } = useApp();
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tools.filter((tool) => {
      if (selectedCat !== 'all' && tool.categoryId !== selectedCat) return false;
      if (!q) return true;
      return (
        tool.nameEn.toLowerCase().includes(q) ||
        tool.nameAs.toLowerCase().includes(q) ||
        tool.descEn.toLowerCase().includes(q) ||
        tool.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [tools, search, selectedCat]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
          {tools.length} {lang === 'as' ? 'টা সঁজুলি উপলব্ধ' : 'Tools Available'}
        </p>
        <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">{t.nav.allTools}</h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          {lang === 'as'
            ? '১০টা বিভাগৰ সকলো ১০০টা সঁজুলি বিচাৰক আৰু ফিল্টাৰ কৰক।'
            : 'Search and filter every working tool across all 10 sections.'}
        </p>
      </div>

      {/* Search & Category Filter */}
      <div className="space-y-4">
        <div className="relative max-w-xl">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.hero.searchPlaceholder}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D172B] pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-700"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCat('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCat === 'all'
                ? 'bg-blue-700 text-white'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
          >
            All ({tools.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCat(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCat === cat.id
                  ? 'bg-blue-700 text-white'
                  : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
              }`}
            >
              {cat.number}. {lang === 'as' ? cat.nameAs : cat.nameEn}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-10 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-400">No tools matched "{search}".</p>
          <button
            type="button"
            onClick={() => { setSearch(''); setSelectedCat('all'); }}
            className="mt-3 px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((tool) => {
            const cat = categories.find((c) => c.id === tool.categoryId);
            return (
              <button
                key={tool.slug}
                type="button"
                onClick={() => navigate(`/tool/${tool.slug}`)}
                className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-5 hover:border-blue-600 dark:hover:border-blue-500 transition-colors cursor-pointer flex flex-col justify-between gap-3"
              >
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    #{String(tool.id).padStart(2, '0')} · {cat ? (lang === 'as' ? cat.nameAs : cat.nameEn) : ''}
                  </p>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                    {lang === 'as' ? tool.nameAs : tool.nameEn}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5">
                    {lang === 'as' ? tool.descAs : tool.descEn}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400">
                  {lang === 'as' ? 'ব্যৱহাৰ কৰক' : 'Launch Tool'} <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      )}

      <ShareBar
        title={t.nav.allTools}
        description={lang === 'as' ? '১০টা বিভাগৰ ১০০টা কাৰ্যকৰী ডিজিটেল আৰু AI সঁজুলি।' : '100 working digital and AI tools across 10 sections.'}
        path="/tools"
        kind="directory"
      />
    </div>
  );
}

export function CategoriesPage() {
  const { lang, t, categories, tools, navigate } = useApp();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="space-y-2">
        <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
          {categories.length} Sections · {tools.length} Subcategories
        </p>
        <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">{t.nav.categories}</h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          {lang === 'as'
            ? '১০টা মূল বিভাগ আৰু তাৰ অধীনৰ ১০০টা উপ-শ্ৰেণীৰ সম্পূৰ্ণ সূচী।'
            : 'Complete directory of all 10 main sections and 100 subcategories.'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {categories.map((cat) => {
          const catTools = tools.filter((item) => item.categoryId === cat.id);
          const photoUrl = CATEGORY_PHOTOS[cat.id];
          return (
            <div
              key={cat.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0">
                    <CategoryIcon icon={cat.icon} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                      Section {String(cat.number).padStart(2, '0')} · {catTools.length} tools
                    </p>
                    <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                      {lang === 'as' ? cat.nameAs : cat.nameEn}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
                      {lang === 'as' ? cat.descAs : cat.descEn}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {photoUrl && (
                    <div className="w-28 aspect-video rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shrink-0">
                      <img
                        src={photoUrl}
                        alt={lang === 'as' ? cat.nameAs : cat.nameEn}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate(cat.route)}
                    className="px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open Section
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {catTools.map((tool) => (
                  <button
                    key={tool.slug}
                    type="button"
                    onClick={() => navigate(`/tool/${tool.slug}`)}
                    className="text-left px-3 py-2 rounded-lg text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:text-blue-700 dark:hover:text-blue-300 transition-colors cursor-pointer"
                  >
                    <span className="font-mono text-xs text-slate-400 mr-1.5">{tool.id}.</span>
                    {lang === 'as' ? tool.nameAs : tool.nameEn}
                  </button>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'as' ? 'এই বিভাগ শ্বেয়াৰ কৰক' : 'Share section'}
                </span>
                <CompactShareLink
                  title={lang === 'as' ? cat.nameAs : cat.nameEn}
                  path={cat.route}
                />
              </div>
            </div>
          );
        })}
      </div>

      <ShareBar
        title={t.nav.categories}
        description={lang === 'as' ? '১০টা মূল বিভাগ আৰু ১০০টা সঁজুলি।' : '10 main tool sections and 100 specialized tools.'}
        path="/categories"
        kind="directory"
      />
    </div>
  );
}

export function CategoryPage({ categorySlug }: { categorySlug: string }) {
  const { lang, t, categories, tools, navigate } = useApp();
  const category = categories.find((c) => c.slug === categorySlug);

  if (!category) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold">Category Not Found</h1>
        <button type="button" onClick={() => navigate('/categories')} className="px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer">
          View All Categories
        </button>
      </div>
    );
  }

  const catTools = tools.filter((item) => item.categoryId === category.id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <nav className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <a href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }} className="hover:text-blue-700">{t.nav.home}</a>
        <span>/</span>
        <a href="/categories" onClick={(e) => { e.preventDefault(); navigate('/categories'); }} className="hover:text-blue-700">{t.nav.categories}</a>
        <span>/</span>
        <span className="text-slate-900 dark:text-white font-medium">{lang === 'as' ? category.nameAs : category.nameEn}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="lg:col-span-8 flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0 mt-1">
            <CategoryIcon icon={category.icon} className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
              Section {String(category.number).padStart(2, '0')} · {catTools.length} Tools
            </p>
            <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
              {lang === 'as' ? category.nameAs : category.nameEn}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-3xl">
              {lang === 'as' ? category.descAs : category.descEn}
            </p>
          </div>
        </div>
        {CATEGORY_PHOTOS[category.id] && (
          <div className="lg:col-span-4">
            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 aspect-video bg-slate-100 dark:bg-slate-900">
              <img
                src={CATEGORY_PHOTOS[category.id]}
                alt={lang === 'as' ? category.nameAs : category.nameEn}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {catTools.map((tool) => (
          <button
            key={tool.slug}
            type="button"
            onClick={() => navigate(`/tool/${tool.slug}`)}
            className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-5 hover:border-blue-600 dark:hover:border-blue-500 transition-colors cursor-pointer flex flex-col justify-between gap-3"
          >
            <div>
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">#{String(tool.id).padStart(2, '0')}</p>
              <h2 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                {lang === 'as' ? tool.nameAs : tool.nameEn}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5">
                {lang === 'as' ? tool.descAs : tool.descEn}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400">
              {lang === 'as' ? 'সঁজুলি খোলক' : 'Open Tool'} <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        ))}
      </div>

      <ShareBar
        title={lang === 'as' ? category.nameAs : category.nameEn}
        description={lang === 'as' ? category.descAs : category.descEn}
        path={category.route}
        kind="category"
      />
    </div>
  );
}

export function ToolPage({ toolSlug }: { toolSlug: string }) {
  const { tools, navigate } = useApp();
  const tool = tools.find((item) => item.slug === toolSlug);

  if (!tool) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold">Tool Not Found</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">The requested tool is unavailable or disabled.</p>
        <button type="button" onClick={() => navigate('/tools')} className="px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer">
          Browse All Tools
        </button>
      </div>
    );
  }

  return (
    <ToolShell tool={tool}>
      <ToolRenderer tool={tool} />
    </ToolShell>
  );
}
