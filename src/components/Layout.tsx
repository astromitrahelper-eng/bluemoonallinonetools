import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  Globe,
  Heart,
  History,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Shield,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HelpChatbot } from './HelpChatbot';

const BRAND_EMBLEM_IMG = '/src/assets/images/bluemoon_emblem_icon_1795805138697.jpg';

export function Layout({ children }: { children: React.ReactNode }) {
  const { lang, setLang, theme, toggleTheme, t, path, navigate, goBack, user, logout, categories, siteContent, ads } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cookieNoticeVisible, setCookieNoticeVisible] = useState(() => {
    try {
      return localStorage.getItem('bmck_cookie_notice_v1') !== 'accepted';
    } catch {
      return false;
    }
  });
  const mobileDrawerRef = useRef<HTMLDivElement>(null);

  const dismissCookieNotice = () => {
    setCookieNoticeVisible(false);
    try {
      localStorage.setItem('bmck_cookie_notice_v1', 'accepted');
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [path]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navLinks = [
    { label: t.nav.home, to: '/' },
    { label: t.nav.allTools, to: '/tools' },
    { label: t.nav.categories, to: '/categories' },
    { label: t.nav.about, to: '/about' },
    { label: t.nav.contact, to: '/contact' },
  ];

  const announcement = lang === 'as' ? siteContent.announcementAs : siteContent.announcementEn;
  const footerBannerAd = ads.find((a) => a.placement === 'footer-banner' && a.active);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#070D1B] dark:text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#0B1528]/95 backdrop-blur-md no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand emblem + wordmark */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="inline-flex items-center gap-2.5 font-display text-base sm:text-lg font-extrabold tracking-tight text-[#0B1528] dark:text-white whitespace-nowrap shrink-0 hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
          >
            <img
              src={BRAND_EMBLEM_IMG}
              alt="BLUEMOON CK ENTERPRISES logo"
              className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 bg-white shrink-0"
            />
            <span>{t.brand}</span>
          </a>

          {/* Zone 2: 5 concise single-line text navigation links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            {navLinks.map((link) => {
              const active = path === link.to;
              return (
                <a
                  key={link.to}
                  href={link.to}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(link.to);
                  }}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? 'border-blue-700 text-blue-700 dark:border-blue-400 dark:text-blue-400 font-semibold'
                      : 'border-transparent hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action on desktop + mobile right-side dropdown button */}
          <div className="flex items-center gap-3 shrink-0 relative" ref={mobileDrawerRef}>
            <button
              type="button"
              onClick={() => navigate(user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/login')}
              className="hidden lg:inline-flex items-center px-4 py-2 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user ? (user.role === 'admin' ? t.nav.admin : t.nav.dashboard) : t.nav.signIn}
            </button>

            <button
              type="button"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            {/* Right-side dropdown navigation on mobile/tablet */}
            {mobileMenuOpen && (
              <div className="lg:hidden absolute right-0 top-14 w-80 max-w-[calc(100vw-2rem)] max-h-[80vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1B33] shadow-xl p-4 z-50">
                <div className="space-y-1 pb-3 border-b border-slate-200 dark:border-slate-800">
                  {navLinks.map((link) => (
                    <button
                      key={link.to}
                      type="button"
                      onClick={() => navigate(link.to)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                        path === link.to
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 font-semibold'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      {link.label}
                    </button>
                  ))}
                </div>

                <div className="py-3 border-b border-slate-200 dark:border-slate-800">
                  <p className="px-3 mb-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t.nav.categories}
                  </p>
                  <div className="grid grid-cols-1 gap-0.5">
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => navigate(cat.route)}
                        className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                      >
                        {cat.number}. {lang === 'as' ? cat.nameAs : cat.nameEn}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="py-3 border-b border-slate-200 dark:border-slate-800 space-y-1">
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 cursor-pointer"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    {t.nav.dashboard}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/favorites')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 cursor-pointer"
                  >
                    <Heart className="w-4 h-4" />
                    {t.nav.favorites}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/recent')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 cursor-pointer"
                  >
                    <History className="w-4 h-4" />
                    {t.nav.recent}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/admin')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 cursor-pointer"
                  >
                    <Shield className="w-4 h-4" />
                    {t.nav.admin}
                  </button>
                </div>

                <div className="pt-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setLang(lang === 'en' ? 'as' : 'en')}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      {lang === 'en' ? 'অসমীয়া' : 'English'}
                    </button>
                    <button
                      type="button"
                      onClick={toggleTheme}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                      {theme === 'light' ? 'Dark' : 'Light'}
                    </button>
                  </div>

                  {user ? (
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setMobileMenuOpen(false);
                      }}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-sm font-semibold cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      {t.auth.logoutBtn}
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => navigate('/login')}
                        className="px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
                      >
                        {t.nav.signIn}
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('/register')}
                        className="px-3 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer"
                      >
                        {t.nav.register}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Secondary Workspace Utility Toolbar (Theme, Language, User Shortcuts) */}
      <div className="border-b border-slate-200/80 dark:border-slate-800/80 bg-slate-100/70 dark:bg-[#091122] no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-4 text-slate-600 dark:text-slate-400">
            <span className="font-medium text-slate-700 dark:text-slate-300">{t.tagline}</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <button
              type="button"
              onClick={() => navigate('/favorites')}
              className="hidden sm:inline-flex items-center gap-1 hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Heart className="w-3.5 h-3.5" />
              {t.nav.favorites}
            </button>
            <button
              type="button"
              onClick={() => navigate('/recent')}
              className="hidden sm:inline-flex items-center gap-1 hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <History className="w-3.5 h-3.5" />
              {t.nav.recent}
            </button>
            <button
              type="button"
              onClick={() => navigate('/help')}
              className="hidden md:inline-flex items-center gap-1 hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.nav.help}
            </button>
          </div>

          <div className="flex items-center gap-3">
            {/* Bilingual Language Switcher */}
            <div className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'en'
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('as')}
                className={`px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'as'
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                অসমীয়া
              </button>
            </div>

            {/* Dark / Light Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Light or Dark theme"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
            </button>

            {user ? (
              <div className="hidden lg:flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => navigate('/profile')}
                  className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-400 font-medium whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserIcon className="w-3.5 h-3.5" />
                  <span className="max-w-[120px] truncate">{user.name}</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="text-slate-600 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.nav.admin}
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="text-slate-500 hover:text-red-600 dark:hover:text-red-400 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.auth.logoutBtn}
                </button>
              </div>
            ) : (
              <div className="hidden lg:flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => navigate('/register')}
                  className="text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 font-medium whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.nav.register}
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ChevronDown className="w-3 h-3" />
                  {t.nav.admin}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Optional Admin Announcement Banner */}
      {announcement && (
        <div className="bg-blue-700 text-white text-xs sm:text-sm py-2 px-4 text-center font-medium no-print">
          {announcement}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {path !== '/' && (
          <div className="border-b border-slate-200/70 dark:border-slate-800/70 bg-white/60 dark:bg-[#0B1528]/50 no-print">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={goBack}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{t.nav.back}</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Home className="w-3.5 h-3.5" />
                  <span>{t.nav.home}</span>
                </button>
              </div>
              <span className="text-xs font-mono text-slate-400 dark:text-slate-500 truncate hidden sm:inline">
                {path}
              </span>
            </div>
          </div>
        )}

        {children}

        {path !== '/' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 no-print">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
                {lang === 'as'
                  ? 'আগৰ পৃষ্ঠালৈ বা মূল গৃহপৃষ্ঠালৈ উভতি যাওক'
                  : 'Quick Navigation · Return to previous page or Home'}
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={goBack}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{t.nav.back}</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Home className="w-4 h-4" />
                  <span>{t.nav.backToHome}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Optional Footer Placement Advertisement (Managed via Admin) */}
      {footerBannerAd && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 mb-8 no-print">
          <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-gradient-to-r from-blue-50 to-slate-50 dark:from-blue-950/40 dark:to-slate-900 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">Sponsored</p>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{footerBannerAd.title}</h3>
              {footerBannerAd.description && (
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">{footerBannerAd.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                fetch(`/api/ads/${footerBannerAd.id}/click`, { method: 'POST' }).catch(() => {});
                if (footerBannerAd.targetUrl.startsWith('/')) {
                  navigate(footerBannerAd.targetUrl);
                } else {
                  window.location.href = footerBannerAd.targetUrl;
                }
              }}
              className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              {footerBannerAd.ctaText || 'Learn More'}
            </button>
          </div>
        </div>
      )}

      {/* Full-Width Professional Footer */}
      <footer className="bg-[#0B1528] text-slate-300 border-t border-slate-800 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
            {/* Brand Column */}
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <img
                  src={BRAND_EMBLEM_IMG}
                  alt="BLUEMOON CK ENTERPRISES logo"
                  className="w-11 h-11 rounded-lg object-cover bg-white border border-slate-700 shrink-0"
                />
                <div>
                  <h2 className="font-display text-lg font-extrabold tracking-tight text-white">{t.brand}</h2>
                  <p className="text-xs sm:text-sm text-blue-300 mt-0.5">{t.tagline}</p>
                </div>
              </div>
              <p className="text-sm text-slate-400 leading-relaxed">
                {lang === 'as' ? siteContent.aboutStoryAs : siteContent.aboutStoryEn}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-medium">
                {siteContent.socialLinks.facebook && (
                  <a
                    href={siteContent.socialLinks.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    Facebook
                  </a>
                )}
                {siteContent.socialLinks.youtube && (
                  <a
                    href={siteContent.socialLinks.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    YouTube
                  </a>
                )}
                {siteContent.socialLinks.instagram && (
                  <a
                    href={siteContent.socialLinks.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    Instagram
                  </a>
                )}
                {siteContent.socialLinks.twitter && (
                  <a
                    href={siteContent.socialLinks.twitter}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    X / Twitter
                  </a>
                )}
                {siteContent.socialLinks.linkedin && (
                  <a
                    href={siteContent.socialLinks.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    LinkedIn
                  </a>
                )}
              </div>
            </div>

            {/* Platform Links */}
            <div>
              <h3 className="text-sm font-semibold text-white mb-4">{t.footer.quickLinks}</h3>
              <ul className="space-y-2.5 text-sm">
                {[
                  { label: t.nav.home, to: '/' },
                  { label: t.nav.about, to: '/about' },
                  { label: t.nav.allTools, to: '/tools' },
                  { label: t.nav.categories, to: '/categories' },
                  { label: t.nav.contact, to: '/contact' },
                  { label: t.nav.faq, to: '/faq' },
                  { label: t.nav.help, to: '/help' },
                ].map((item) => (
                  <li key={item.to}>
                    <a
                      href={item.to}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(item.to);
                      }}
                      className="text-slate-400 hover:text-white transition-colors"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Legal Links */}
            <div>
              <h3 className="text-sm font-semibold text-white mb-4">{t.footer.legal}</h3>
              <ul className="space-y-2.5 text-sm">
                {[
                  { label: t.footer.privacy, to: '/privacy-policy' },
                  { label: t.footer.terms, to: '/terms-and-conditions' },
                  { label: t.footer.disclaimer, to: '/disclaimer' },
                  { label: t.footer.cookies, to: '/cookie-policy' },
                  { label: t.footer.refund, to: '/refund-policy' },
                ].map((item) => (
                  <li key={item.to}>
                    <a
                      href={item.to}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(item.to);
                      }}
                      className="text-slate-400 hover:text-white transition-colors"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact Details */}
            <div>
              <h3 className="text-sm font-semibold text-white mb-4">{t.footer.contact}</h3>
              <div className="space-y-2.5 text-sm text-slate-400">
                <p className="text-white font-medium">{t.brand}</p>
                <p>{t.location}</p>
                <p>{t.pin}</p>
                <p>
                  <a href={`mailto:${t.email}`} className="text-blue-300 hover:text-white transition-colors">
                    {t.email}
                  </a>
                </p>
                <p className="text-xs text-slate-400 pt-2">
                  Official Website:{' '}
                  <a
                    href="https://blumoonckenterprise.org"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-300 hover:text-white underline-offset-2 hover:underline"
                  >
                    blumoonckenterprise.org
                  </a>
                </p>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <p>{t.footer.copyright}</p>
            <p className="font-medium text-slate-300">{t.footer.creator}</p>
          </div>
        </div>
      </footer>

      {cookieNoticeVisible && (
        <div
          role="region"
          aria-label="Cookie and Advertising Notice"
          className="fixed bottom-4 left-4 z-30 max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-[#0D172B]/95 backdrop-blur-md shadow-xl p-4 no-print"
        >
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {lang === 'as'
              ? 'আমি ভাষা, থীম আৰু বিনামূলীয়া সঁজুলি সমৰ্থনৰ বাবে কুকিজ আৰু Google AdSense বিজ্ঞাপন ব্যৱহাৰ কৰোঁ।'
              : 'We use local storage and Google AdSense cookies to remember your preferences and keep all 100+ tools free.'}{' '}
            <button
              type="button"
              onClick={() => navigate('/privacy-policy')}
              className="text-blue-700 dark:text-blue-400 font-semibold hover:underline cursor-pointer"
            >
              {lang === 'as' ? 'গোপনীয়তা নীতি' : 'Privacy Policy'}
            </button>
            {' · '}
            <button
              type="button"
              onClick={() => navigate('/cookie-policy')}
              className="text-blue-700 dark:text-blue-400 font-semibold hover:underline cursor-pointer"
            >
              {lang === 'as' ? 'কুকিজ নীতি' : 'Cookie Policy'}
            </button>
          </p>
          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={dismissCookieNotice}
              className="px-3.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
            >
              {lang === 'as' ? 'ঠিক আছে' : 'Got It'}
            </button>
          </div>
        </div>
      )}

      <HelpChatbot />
    </div>
  );
}
