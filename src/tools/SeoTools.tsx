import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { CopyButton, DownloadTextButton, ProcessResetBar } from '../components/ToolActions';

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'are', 'was', 'were', 'be', 'been', 'this', 'that', 'it', 'as', 'from', 'you', 'your', 'we', 'our',
]);

const DEFAULT_SEO_CHECKLIST = [
  { id: 'c1', group: 'Technical', label: 'XML Sitemap submitted and valid (/sitemap.xml)' },
  { id: 'c2', group: 'Technical', label: 'Robots.txt configured properly without blocking core pages' },
  { id: 'c3', group: 'Technical', label: 'Canonical URLs specified on every page' },
  { id: 'c4', group: 'Technical', label: 'HTTPS enabled across all routes and subdomains' },
  { id: 'c5', group: 'On-Page', label: 'Unique Title Tag (30–60 characters) with primary keyword' },
  { id: 'c6', group: 'On-Page', label: 'Compelling Meta Description (120–160 characters)' },
  { id: 'c7', group: 'On-Page', label: 'Single clear H1 heading and sequential H2/H3 structure' },
  { id: 'c8', group: 'On-Page', label: 'Descriptive alt text on all content images' },
  { id: 'c9', group: 'Performance', label: 'Mobile-friendly responsive layout & fast LCP' },
  { id: 'c10', group: 'Social & Schema', label: 'Open Graph & Schema.org JSON-LD structured data added' },
];

export function SeoTools({ slug }: { slug: string }) {
  const { recordToolUse } = useApp();

  // Meta / OG / SERP state
  const [title, setTitle] = useState('BLUEMOON CK ENTERPRISES – 100 Digital & AI Tools');
  const [description, setDescription] = useState('Access 100 free online AI, Image, PDF, Text, Developer, Calculator, SEO, Business & Utility tools at BLUEMOON CK ENTERPRISES.');
  const [url, setUrl] = useState('https://blumoonckenterprise.org/tools');
  const [siteName, setSiteName] = useState('BLUEMOON CK ENTERPRISES');
  const [keywords, setKeywords] = useState('ai tools, pdf tools, gst calculator, hojai assam');
  const [author, setAuthor] = useState('CK Publisher');
  const [robots, setRobots] = useState('index, follow');
  const [ogImage, setOgImage] = useState('https://blumoonckenterprise.org/og-cover.jpg');

  // Keyword density / heading / slug state
  const [content, setContent] = useState('');
  const [excludeStop, setExcludeStop] = useState(true);
  const [slugSep, setSlugSep] = useState<'-' | '_'>('-');

  // Robots.txt state
  const [userAgent, setUserAgent] = useState('*');
  const [allowPaths, setAllowPaths] = useState('/');
  const [disallowPaths, setDisallowPaths] = useState('/admin\n/api/');
  const [sitemapUrl, setSitemapUrl] = useState('https://blumoonckenterprise.org/sitemap.xml');

  // Sitemap state
  const [sitemapUrls, setSitemapUrls] = useState('https://blumoonckenterprise.org/\nhttps://blumoonckenterprise.org/tools\nhttps://blumoonckenterprise.org/contact');
  const [changeFreq, setChangeFreq] = useState('weekly');
  const [priority, setPriority] = useState('0.8');

  // Checklist state
  const [checkedIds, setCheckedIds] = useState<string[]>(['c1', 'c2', 'c5']);

  // Meta Tag Generator (#61)
  if (slug === 'meta-tag-generator') {
    const html = [
      `<title>${title}</title>`,
      `<meta name="description" content="${description}" />`,
      keywords ? `<meta name="keywords" content="${keywords}" />` : '',
      author ? `<meta name="author" content="${author}" />` : '',
      `<meta name="robots" content="${robots}" />`,
      url ? `<link rel="canonical" href="${url}" />` : '',
      `<meta name="viewport" content="width=device-width, initial-scale=1.0" />`,
    ]
      .filter(Boolean)
      .join('\n');

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Page Title ({title.length}/60)</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Canonical URL</label>
            <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">Meta Description ({description.length}/160)</label>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Keywords</label>
            <input type="text" value={keywords} onChange={(e) => setKeywords(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Robots Directive</label>
            <select value={robots} onChange={(e) => setRobots(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
              <option value="index, follow">index, follow</option>
              <option value="noindex, follow">noindex, follow</option>
              <option value="noindex, nofollow">noindex, nofollow</option>
            </select>
          </div>
        </div>
        <div className="flex gap-2">
          <CopyButton text={html} label="Copy Meta HTML" />
          <DownloadTextButton text={html} filename="meta-tags.html" label="Download HTML" />
        </div>
        <pre className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#081020] p-4 text-xs font-mono overflow-x-auto">{html}</pre>
      </div>
    );
  }

  // Meta Description Checker (#62)
  if (slug === 'meta-description-checker') {
    const len = description.length;
    const estPx = Math.round(len * 5.8);
    const status = len === 0 ? 'Empty' : len < 120 ? 'Too Short (aim 120–160 chars)' : len <= 160 ? 'Optimal Length' : 'Too Long (may truncate)';
    return (
      <div className="space-y-5">
        <div>
          <label className="block text-xs font-semibold mb-1">Meta Description</label>
          <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Target Keyword (Optional)</label>
          <input type="text" value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="e.g. digital tools" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Character Count</p>
            <p className="text-2xl font-bold tabular-nums mt-1">{len} / 160</p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Estimated Width</p>
            <p className="text-2xl font-bold tabular-nums mt-1">{estPx}px / 920px</p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Assessment</p>
            <p className={`text-sm font-bold mt-1.5 ${len >= 120 && len <= 160 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>{status}</p>
          </div>
        </div>
      </div>
    );
  }

  // Keyword Density Checker (#63)
  if (slug === 'keyword-density-checker') {
    const words = useMemo(() => {
      const cleaned = content.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').split(/\s+/).filter(Boolean);
      return excludeStop ? cleaned.filter((w) => !STOP_WORDS.has(w) && w.length > 1) : cleaned;
    }, [content, excludeStop]);

    const freqs = useMemo(() => {
      const map: Record<string, number> = {};
      words.forEach((w) => (map[w] = (map[w] || 0) + 1));
      return Object.entries(map)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20);
    }, [words]);

    return (
      <div className="space-y-5">
        <textarea
          rows={7}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Paste article or webpage copy to analyze keyword density..."
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-3 text-sm"
        />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={excludeStop} onChange={(e) => setExcludeStop(e.target.checked)} />
            <span>Ignore common stop words (the, and, of, in...)</span>
          </label>
          <span className="text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-400">
            Analyzed Words: {words.length}
          </span>
        </div>

        {freqs.length > 0 && (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-xs sm:text-sm tabular-nums">
              <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2.5 text-left">Keyword</th>
                  <th className="px-4 py-2.5 text-right">Count</th>
                  <th className="px-4 py-2.5 text-right">Density (%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {freqs.map(([word, count]) => (
                  <tr key={word}>
                    <td className="px-4 py-2 font-medium">{word}</td>
                    <td className="px-4 py-2 text-right">{count}</td>
                    <td className="px-4 py-2 text-right font-semibold text-blue-700 dark:text-blue-400">
                      {((count / words.length) * 100).toFixed(2)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // Robots.txt Generator (#64)
  if (slug === 'robots-txt-generator') {
    const robotsTxt = [
      `User-agent: ${userAgent || '*'}`,
      ...allowPaths.split('\n').filter(Boolean).map((p) => `Allow: ${p.trim()}`),
      ...disallowPaths.split('\n').filter(Boolean).map((p) => `Disallow: ${p.trim()}`),
      '',
      sitemapUrl ? `Sitemap: ${sitemapUrl}` : '',
    ]
      .filter((l, i, a) => !(l === '' && a[i - 1] === ''))
      .join('\n');

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">User-Agent</label>
            <input type="text" value={userAgent} onChange={(e) => setUserAgent(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Sitemap URL</label>
            <input type="url" value={sitemapUrl} onChange={(e) => setSitemapUrl(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Allow Paths (one per line)</label>
            <textarea rows={3} value={allowPaths} onChange={(e) => setAllowPaths(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Disallow Paths (one per line)</label>
            <textarea rows={3} value={disallowPaths} onChange={(e) => setDisallowPaths(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
          </div>
        </div>
        <div className="flex gap-2">
          <CopyButton text={robotsTxt} />
          <DownloadTextButton text={robotsTxt} filename="robots.txt" />
        </div>
        <pre className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#081020] p-4 text-xs font-mono">{robotsTxt}</pre>
      </div>
    );
  }

  // Sitemap Generator (#65)
  if (slug === 'sitemap-generator') {
    const today = new Date().toISOString().slice(0, 10);
    const urls = sitemapUrls.split('\n').map((u) => u.trim()).filter(Boolean);
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map(
        (u) => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${changeFreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`
      ),
      '</urlset>',
    ].join('\n');

    return (
      <div className="space-y-5">
        <div>
          <label className="block text-xs font-semibold mb-1">Page URLs (one per line)</label>
          <textarea rows={5} value={sitemapUrls} onChange={(e) => setSitemapUrls(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Change Frequency</label>
            <select value={changeFreq} onChange={(e) => setChangeFreq(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
              {['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly'].map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Priority</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
              {['1.0', '0.9', '0.8', '0.7', '0.5'].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        </div>
        <div className="flex gap-2">
          <CopyButton text={xml} label="Copy XML" />
          <DownloadTextButton text={xml} filename="sitemap.xml" mimeType="application/xml" label="Download sitemap.xml" />
        </div>
        <pre className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#081020] p-4 text-xs font-mono overflow-x-auto max-h-72">{xml}</pre>
      </div>
    );
  }

  // Slug Generator (#66)
  if (slug === 'slug-generator') {
    const rawWords = content
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const filtered = excludeStop ? rawWords.filter((w) => !STOP_WORDS.has(w)) : rawWords;
    const resultSlug = filtered.join(slugSep);

    return (
      <div className="space-y-5">
        <div>
          <label className="block text-xs font-semibold mb-1">Article Title or Phrase</label>
          <input
            type="text"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="e.g. How to Start an Online Business in Hojai, Assam (2026 Guide)"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-5 items-center text-sm">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold">Separator:</span>
            <button type="button" onClick={() => setSlugSep('-')} className={`px-3 py-1 rounded text-xs font-mono cursor-pointer ${slugSep === '-' ? 'bg-blue-700 text-white' : 'border border-slate-200 dark:border-slate-700'}`}>Hyphen (-)</button>
            <button type="button" onClick={() => setSlugSep('_')} className={`px-3 py-1 rounded text-xs font-mono cursor-pointer ${slugSep === '_' ? 'bg-blue-700 text-white' : 'border border-slate-200 dark:border-slate-700'}`}>Underscore (_)</button>
          </div>
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
            <input type="checkbox" checked={excludeStop} onChange={(e) => setExcludeStop(e.target.checked)} />
            <span>Remove stop words</span>
          </label>
        </div>
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4 flex items-center justify-between gap-4">
          <code className="text-sm font-mono text-blue-700 dark:text-blue-400 break-all">{resultSlug || 'your-generated-slug'}</code>
          <CopyButton text={resultSlug} />
        </div>
      </div>
    );
  }

  // Open Graph Preview (#67) & SERP Snippet Preview (#68)
  if (slug === 'open-graph-preview' || slug === 'serp-snippet-preview') {
    const ogTags = `<meta property="og:type" content="website" />\n<meta property="og:site_name" content="${siteName}" />\n<meta property="og:title" content="${title}" />\n<meta property="og:description" content="${description}" />\n<meta property="og:url" content="${url}" />\n<meta property="og:image" content="${ogImage}" />`;
    let hostname = 'blumoonckenterprise.org';
    try {
      hostname = new URL(url).hostname;
    } catch {
      // ignore
    }

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Title ({title.length}/60)</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description ({description.length}/160)</label>
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Page URL</label>
            <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
          </div>
          {slug === 'open-graph-preview' && (
            <>
              <div>
                <label className="block text-xs font-semibold mb-1">Site Name</label>
                <input type="text" value={siteName} onChange={(e) => setSiteName(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">OG Image URL</label>
                <input type="url" value={ogImage} onChange={(e) => setOgImage(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              </div>
              <CopyButton text={ogTags} label="Copy Open Graph HTML" />
            </>
          )}
        </div>

        <div className="lg:col-span-6 space-y-4">
          <p className="text-xs font-semibold text-slate-500">Live Preview</p>
          {slug === 'open-graph-preview' ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-900">
              <div className="h-44 bg-gradient-to-br from-[#0B1528] to-blue-800 flex items-center justify-center text-white p-6 text-center">
                <div>
                  <p className="text-xs text-blue-200">{siteName}</p>
                  <p className="font-display font-bold text-lg mt-1">{title}</p>
                </div>
              </div>
              <div className="p-4 border-t border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 uppercase">{hostname}</p>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5 line-clamp-1">{title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">{description}</p>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-1.5">
              <p className="text-xs text-slate-600 dark:text-slate-400 truncate">{url}</p>
              <h3 className="text-lg font-medium text-blue-700 dark:text-blue-400 leading-snug">{title.slice(0, 60)}{title.length > 60 ? '...' : ''}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{description.slice(0, 160)}{description.length > 160 ? '...' : ''}</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Heading Structure Checker (#69)
  if (slug === 'heading-structure-checker') {
    const headings = useMemo(() => {
      const list: { level: number; text: string }[] = [];
      const htmlMatches = content.matchAll(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi);
      for (const m of htmlMatches) {
        list.push({ level: Number(m[1]), text: m[2].replace(/<[^>]+>/g, '').trim() });
      }
      if (list.length === 0) {
        content.split('\n').forEach((line) => {
          const md = line.match(/^(#{1,6})\s+(.+)$/);
          if (md) list.push({ level: md[1].length, text: md[2].trim() });
        });
      }
      return list;
    }, [content]);

    const h1Count = headings.filter((h) => h.level === 1).length;
    const issues: string[] = [];
    if (headings.length > 0 && h1Count === 0) issues.push('Missing H1 tag.');
    if (h1Count > 1) issues.push(`Multiple H1 tags found (${h1Count}). Aim for 1 primary H1.`);
    headings.forEach((h, i) => {
      if (i > 0 && h.level > headings[i - 1].level + 1) {
        issues.push(`Skipped heading level from H${headings[i - 1].level} to H${h.level} ("${h.text}").`);
      }
    });

    return (
      <div className="space-y-5">
        <textarea
          rows={6}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Paste HTML (<h1>...</h1>) or Markdown (# Heading) to audit heading hierarchy..."
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-3 text-sm font-mono"
        />
        {issues.length > 0 && (
          <div className="rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs text-amber-800 dark:text-amber-300 space-y-1">
            {issues.map((iss, idx) => <p key={idx}>{iss}</p>)}
          </div>
        )}
        <div className="space-y-1.5">
          {headings.map((h, i) => (
            <div key={i} style={{ paddingLeft: `${(h.level - 1) * 18}px` }} className="text-sm flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-blue-700 dark:text-blue-400">H{h.level}</span>
              <span>{h.text}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Website SEO Checklist (#70)
  const pct = Math.round((checkedIds.length / DEFAULT_SEO_CHECKLIST.length) * 100);
  const exportMarkdown = DEFAULT_SEO_CHECKLIST.map(
    (item) => `- [${checkedIds.includes(item.id) ? 'x' : ' '}] (${item.group}) ${item.label}`
  ).join('\n');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold tabular-nums">Completion: {checkedIds.length} / {DEFAULT_SEO_CHECKLIST.length} ({pct}%)</p>
          <div className="w-64 h-2 rounded-full bg-slate-200 dark:bg-slate-800 mt-1.5 overflow-hidden">
            <div className="h-full bg-blue-700 transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="flex gap-2">
          <DownloadTextButton text={exportMarkdown} filename="seo-checklist.md" label="Export Checklist" />
          <ProcessResetBar onReset={() => { setCheckedIds([]); recordToolUse(slug, 'Reset SEO checklist'); }} />
        </div>
      </div>
      <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
        {DEFAULT_SEO_CHECKLIST.map((item) => {
          const checked = checkedIds.includes(item.id);
          return (
            <label key={item.id} className="flex items-center gap-3 px-4 py-3 text-sm cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900/50">
              <input
                type="checkbox"
                checked={checked}
                onChange={() =>
                  setCheckedIds((prev) => (checked ? prev.filter((id) => id !== item.id) : [...prev, item.id]))
                }
              />
              <span className="text-xs font-semibold text-blue-700 dark:text-blue-400 w-24 shrink-0">{item.group}</span>
              <span className={checked ? 'line-through text-slate-400' : ''}>{item.label}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
