import React, { useState } from 'react';
import { CheckCircle2, Download, Globe, HelpCircle, Mail, MapPin, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';

const ABOUT_IMG = '/src/assets/images/about_assam_studio_1795803131979.jpg';
const BRAND_LOGO_IMG = '/src/assets/images/bluemoon_brand_logo_org_1796568295729.jpg';

export function AboutPage() {
  const { lang, t, siteContent, navigate } = useApp();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-6 space-y-5 flex flex-col justify-center">
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
            {t.location} · {t.pin}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white text-balance">
            {lang === 'as' ? 'BLUEMOON CK ENTERPRISES-ৰ বিষয়ে' : 'About BLUEMOON CK ENTERPRISES'}
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            {lang === 'as' ? siteContent.aboutStoryAs : siteContent.aboutStoryEn}
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {lang === 'as'
              ? 'আমাৰ লক্ষ্য হ’ল অসম তথা বিশ্বৰ ব্যৱহাৰকাৰীসকলক একেখন ঠাইতে ১০০টা নিৰ্ভৰযোগ্য AI, ছবি, PDF, টেক্সট, ডেভেলপাৰ, কেলকুলেটৰ, SEO আৰু ব্যৱসায়িক সঁজুলি প্ৰদান কৰা।'
              : 'Our mission is to unify 100 practical AI, Image, PDF, Text, Developer, Calculator, SEO, Social Media, Business, and File Utility tools inside one fast, bilingual platform accessible on mobile and desktop.'}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/tools')}
              className="px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
            >
              {t.hero.ctaPrimary}
            </button>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="px-5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer"
            >
              {t.nav.contact}
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 h-full min-h-[280px]">
            <img
              src={ABOUT_IMG}
              alt="BLUEMOON CK ENTERPRISES engineering team workspace in Hojai, Assam"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-slate-200 dark:border-slate-800 pt-10">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Official Entity</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
            BLUEMOON CK ENTERPRISES<br />
            Created by CK Publisher<br />
            Official Website: blumoonckenterprise.org
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Headquarters</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
            Hojai, Assam, India<br />
            PIN Code: 782428<br />
            IST (UTC+5:30)
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Direct Contact</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
            Email: <a href={`mailto:${t.email}`} className="text-blue-700 dark:text-blue-400 hover:underline">{t.email}</a><br />
            Support Languages: English & Assamese
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {lang === 'as' ? 'অফিচিয়েল কৰ্পোৰেট ব্ৰেণ্ড ল’গ’' : 'Official Corporate Brand Identity'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              BLUEMOON CK ENTERPRISES · blumoonckenterprise.org
            </p>
          </div>
          <a
            href={BRAND_LOGO_IMG}
            download="bluemoon-ck-enterprises-brand-logo.jpg"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>{lang === 'as' ? 'ল’গ’ ডাউনলোড কৰক (16:9)' : 'Download Official Logo (16:9)'}</span>
          </a>
        </div>
        <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50">
          <img
            src={BRAND_LOGO_IMG}
            alt="BLUEMOON CK ENTERPRISES official corporate brand logo banner"
            className="w-full aspect-video object-contain"
          />
        </div>
      </section>
    </div>
  );
}

export function ContactPage() {
  const { lang, t, siteSettings } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const mapsQuery = encodeURIComponent(siteSettings.googleMapsQuery || 'Hojai, Assam 782428, India');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (name.trim().length < 2) return setError('Please enter your full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Please enter a valid email address.');
    if (subject.trim().length < 3) return setError('Please enter a subject.');
    if (message.trim().length < 10) return setError('Message must be at least 10 characters.');

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send message.');
      setSuccess(data.message || 'Message received.');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">{t.nav.contact}</h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          {lang === 'as'
            ? 'প্ৰশ্ন, ব্যৱসায়িক অনুসন্ধান বা কাৰিকৰী সহায়ৰ বাবে তলৰ ফৰ্মখন পূৰণ কৰক।'
            : 'Reach BLUEMOON CK ENTERPRISES for support, partnerships, or tool feedback.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Subject</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="How can we help?"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Message</label>
              <textarea
                rows={5}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your message here..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-sm text-red-700 dark:text-red-300">
                {error}
              </div>
            )}
            {success && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-3 text-sm text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Sending...' : 'Send Message'}</span>
            </button>
          </form>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Official Contact Information</h2>
            <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
              <p className="font-semibold text-slate-900 dark:text-white">BLUEMOON CK ENTERPRISES</p>
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-blue-700 dark:text-blue-400 mt-0.5 shrink-0" />
                <span>Hojai, Assam, India · PIN: 782428</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                <a href={`mailto:${t.email}`} className="text-blue-700 dark:text-blue-400 hover:underline">
                  {t.email}
                </a>
              </p>
              <p className="flex items-start gap-2">
                <Globe className="w-4 h-4 text-blue-700 dark:text-blue-400 mt-0.5 shrink-0" />
                <span>
                  Official Website:{' '}
                  <a
                    href="https://blumoonckenterprise.org"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-700 dark:text-blue-400 hover:underline font-medium"
                  >
                    blumoonckenterprise.org
                  </a>
                </span>
              </p>
            </div>
          </div>

          {/* Location Map Section (Google Maps Embed when configured, clean OpenStreetMap + directions link fallback) */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 dark:text-white">Hojai, Assam Location</span>
              <a
                href={`https://maps.google.com/?q=${mapsQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
              >
                Open in Google Maps →
              </a>
            </div>
            {mapsApiKey ? (
              <iframe
                title="BLUEMOON CK ENTERPRISES Location Map"
                className="w-full h-60 border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                src={`https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(mapsApiKey)}&q=${mapsQuery}`}
              />
            ) : (
              <div className="p-6 bg-gradient-to-br from-blue-50 to-slate-100 dark:from-slate-900 dark:to-[#081020] space-y-2">
                <p className="text-sm font-bold text-slate-900 dark:text-white">Hojai, Assam 782428, India</p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Coordinates: 26.0029° N, 92.8522° E · Interactive Google Maps embed activates automatically when <code className="font-mono">VITE_GOOGLE_MAPS_API_KEY</code> is configured.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function FaqPage() {
  const { lang, t, navigate } = useApp();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const items = [
    {
      q: lang === 'as' ? 'BLUEMOON CK ENTERPRISES-ত কিমানটা সঁজুলি আছে?' : 'How many tools are available on BLUEMOON CK ENTERPRISES?',
      a: lang === 'as' ? 'ইয়াত ১০টা মূল শ্ৰেণীৰ অধীনত মুঠ ১০০টা সম্পূৰ্ণ কাৰ্যকৰী উপ-শ্ৰেণী আছে।' : 'There are 100 working tools organized across 10 core categories: AI, Image, PDF, Text, Developer, Calculator, SEO, Social Media, Business, and File & Utility Tools.',
    },
    {
      q: 'Do I need to pay or subscribe to use the tools?',
      a: 'All 100 tools are free to use directly in your browser. Creating a free account lets you save favorite tools and track recent activity.',
    },
    {
      q: 'Are my PDFs and Images uploaded to a server?',
      a: 'No. Image resizing, compression, cropping, background removal, PDF merging, splitting, and text extraction execute 100% locally inside your browser.',
    },
    {
      q: 'How do AI Tools and Assamese Translation work?',
      a: 'AI tools communicate with our secure backend route (/api/ai/run), which invokes Gemini AI without exposing any API keys to your browser.',
    },
    {
      q: 'Does the GST Calculator & GST Invoice Template follow Indian GST rules?',
      a: 'Yes. Both tools support 5%, 12%, 18%, and 28% Indian GST slabs, CGST + SGST intra-state splits, IGST inter-state splits, and HSN/SAC codes.',
    },
    {
      q: 'How can I contact BLUEMOON CK ENTERPRISES?',
      a: 'Email us at blumoonckenterprise@gmail.com or submit a message via the Contact Us page. Our office is located in Hojai, Assam, India (PIN: 782428).',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">{t.nav.faq}</h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          Answers to common questions about our 100 digital tools, privacy, accounts, and support.
        </p>
      </div>

      <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0D172B]">
        {items.map((item, idx) => {
          const open = openIdx === idx;
          return (
            <div key={idx}>
              <button
                type="button"
                onClick={() => setOpenIdx(open ? null : idx)}
                className="w-full text-left px-6 py-4 flex items-center justify-between gap-4 font-semibold text-sm sm:text-base text-slate-900 dark:text-white cursor-pointer"
              >
                <span>{item.q}</span>
                <span className="text-blue-700 dark:text-blue-400 font-mono text-lg">{open ? '−' : '+'}</span>
              </button>
              {open && <div className="px-6 pb-5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.a}</div>}
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-[#0D172B] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold">Still need help?</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">Visit our Help Center or send us a direct message.</p>
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={() => navigate('/help')} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer">
            Help Center
          </button>
          <button type="button" onClick={() => navigate('/contact')} className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer">
            Contact Us
          </button>
        </div>
      </div>
    </div>
  );
}

export function HelpCenterPage() {
  const { navigate, categories } = useApp();

  const guides = [
    {
      title: 'Using AI Tools in English & Assamese',
      body: 'Open any AI tool (1–10), choose your tone, format, or target language (including অসমীয়া), enter your prompt, and click Process. Output can be copied or downloaded as .txt.',
      link: '/category/ai-tools',
      cta: 'Go to AI Tools',
    },
    {
      title: 'Processing PDFs & Images Privately',
      body: 'Upload your files inside Image Tools or PDF Tools. Processing happens inside your browser via Canvas, pdf-lib, and pdfjs-dist so sensitive documents never leave your device.',
      link: '/category/pdf-tools',
      cta: 'Go to PDF Tools',
    },
    {
      title: 'Generating GST Invoices & Business Ledgers',
      body: 'Use our Invoice, Receipt, Quotation, and GST Invoice Template tools to customize line items, tax rates, and click Print / Save as PDF for clean A4 output.',
      link: '/category/business-tools',
      cta: 'Go to Business Tools',
    },
    {
      title: 'Managing Favorites, History & Bilingual Mode',
      body: 'Register a free account to sync Favorites and Recently Used Tools. Switch anytime between English and অসমীয়া or Light and Dark mode using the workspace toolbar.',
      link: '/dashboard',
      cta: 'Open User Dashboard',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-blue-400">
          <HelpCircle className="w-4 h-4" />
          <span>Documentation & Guides</span>
        </div>
        <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">Help Center</h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl">
          Step-by-step guidance for getting the most out of BLUEMOON CK ENTERPRISES tools.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {guides.map((g) => (
          <div key={g.title} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-6 flex flex-col justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{g.title}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">{g.body}</p>
            </div>
            <div>
              <button type="button" onClick={() => navigate(g.link)} className="text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer">
                {g.cta} →
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-6">
        <h2 className="text-lg font-bold mb-4">Quick Jump to All 10 Sections</h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => navigate(c.route)}
              className="text-left p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-600 text-xs font-semibold cursor-pointer"
            >
              {c.number}. {c.nameEn}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
