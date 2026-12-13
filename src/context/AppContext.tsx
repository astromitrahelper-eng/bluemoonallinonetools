import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { DICT, Lang } from '../data/i18n';
import { AffiliatePartnerItem, BUILT_IN_AFFILIATES } from '../data/affiliates';
import { CATEGORIES, TOOLS, ToolCategory, ToolItem } from '../data/tools';
import {
  addFirebaseHistoryEntry,
  auth,
  clearFirebaseHistory,
  loadFirebaseUserData,
  setFirebaseFavorite,
  signInWithGooglePopup,
  signOutFirebase,
  syncFirebaseUserProfile,
} from '../firebase';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  bio: string;
  location: string;
  preferredLang: 'en' | 'as';
  photoURL?: string;
  authProvider?: 'google' | 'local';
  createdAt: string;
  lastLoginAt: string;
}

export interface HistoryItem {
  id: string;
  toolSlug: string;
  summary: string;
  createdAt: string;
}

export interface AdItem {
  id: string;
  title: string;
  description: string;
  placement: 'home-top' | 'tool-sidebar' | 'footer-banner';
  targetUrl: string;
  ctaText: string;
  active: boolean;
  clicks: number;
}

export interface SiteContentData {
  heroTitleEn: string;
  heroTitleAs: string;
  heroSubtitleEn: string;
  heroSubtitleAs: string;
  announcementEn: string;
  announcementAs: string;
  aboutStoryEn: string;
  aboutStoryAs: string;
  socialLinks: {
    facebook: string;
    youtube: string;
    instagram: string;
    twitter: string;
    linkedin: string;
  };
}

export interface SiteSettingsData {
  maintenanceMode: boolean;
  registrationOpen: boolean;
  enableAds: boolean;
  defaultLang: 'en' | 'as';
  googleMapsQuery: string;
  primaryDomain: string;
}

interface ToolOverrideMap {
  [slug: string]: {
    slug: string;
    id?: number;
    categoryId?: string;
    nameEn?: string;
    nameAs?: string;
    descEn?: string;
    descAs?: string;
    enabled?: boolean;
    isPopular?: boolean;
    isFeatured?: boolean;
    isRecent?: boolean;
    isCustom?: boolean;
    customPrompt?: string;
  };
}

interface CategoryOverrideMap {
  [id: string]: {
    id: string;
    nameEn?: string;
    nameAs?: string;
    descEn?: string;
    descAs?: string;
  };
}

interface AppContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  t: (typeof DICT)['en'] | (typeof DICT)['as'];
  path: string;
  navigate: (to: string) => void;
  goBack: () => void;
  user: UserProfile | null;
  token: string | null;
  firebaseUid: string | null;
  authReady: boolean;
  loginWithGoogle: () => Promise<void>;
  setAuthSession: (token: string, user: UserProfile) => void;
  updateUserLocal: (user: UserProfile) => void;
  logout: () => void;
  favorites: string[];
  toggleFavorite: (toolSlug: string) => Promise<void>;
  history: HistoryItem[];
  clearHistory: () => Promise<void>;
  recordToolUse: (toolSlug: string, summary: string) => void;
  categories: ToolCategory[];
  tools: ToolItem[];
  siteContent: SiteContentData;
  siteSettings: SiteSettingsData;
  ads: AdItem[];
  affiliates: AffiliatePartnerItem[];
  usageCounters: { totalRuns: number; perTool: Record<string, number> };
  refreshBootstrap: () => Promise<void>;
  refreshUserData: () => Promise<void>;
}

const DEFAULT_CONTENT: SiteContentData = {
  heroTitleEn: DICT.en.hero.title,
  heroTitleAs: DICT.as.hero.title,
  heroSubtitleEn: DICT.en.hero.subtitle,
  heroSubtitleAs: DICT.as.hero.subtitle,
  announcementEn: '',
  announcementAs: '',
  aboutStoryEn:
    'Founded in Hojai, Assam, BLUEMOON CK ENTERPRISES builds accessible, fast, bilingual digital tools for students, creators, developers, and growing businesses across India and worldwide.',
  aboutStoryAs:
    'অসমৰ হোজাইত প্ৰতিষ্ঠিত BLUEMOON CK ENTERPRISES-এ ছাত্ৰ-ছাত্ৰী, নিৰ্মাতা, ডেভেলপাৰ আৰু ব্যৱসায়ীসকলৰ বাবে দ্ৰুত আৰু দ্বিভাষিক ডিজিটেল সঁজুলি প্ৰস্তুত কৰে।',
  socialLinks: {
    facebook: 'https://facebook.com',
    youtube: 'https://youtube.com',
    instagram: 'https://instagram.com',
    twitter: 'https://x.com',
    linkedin: 'https://linkedin.com',
  },
};

const DEFAULT_SETTINGS: SiteSettingsData = {
  maintenanceMode: false,
  registrationOpen: true,
  enableAds: true,
  defaultLang: 'en',
  googleMapsQuery: 'Hojai, Assam 782428, India',
  primaryDomain: 'blumoonckenterprise.org',
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem('bmck_lang');
      return saved === 'as' ? 'as' : 'en';
    } catch {
      return 'en';
    }
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('bmck_theme');
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [path, setPath] = useState<string>(() => window.location.pathname || '/');
  const [navDepth, setNavDepth] = useState(0);
  // Token strictly held in React memory (never persisted to localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [firebaseUid, setFirebaseUid] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('bmck_guest_favs');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem('bmck_guest_history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [toolOverrides, setToolOverrides] = useState<ToolOverrideMap>({});
  const [categoryOverrides, setCategoryOverrides] = useState<CategoryOverrideMap>({});
  const [siteContent, setSiteContent] = useState<SiteContentData>(DEFAULT_CONTENT);
  const [siteSettings, setSiteSettings] = useState<SiteSettingsData>(DEFAULT_SETTINGS);
  const lastTrackedPathRef = useRef<string | null>(null);
  const [ads, setAds] = useState<AdItem[]>([]);
  const [serverAffiliates, setServerAffiliates] = useState<AffiliatePartnerItem[]>([]);
  const [usageCounters, setUsageCounters] = useState<{ totalRuns: number; perTool: Record<string, number> }>({
    totalRuns: 0,
    perTool: {},
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('bmck_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    document.documentElement.lang = next === 'as' ? 'as' : 'en';
    try {
      localStorage.setItem('bmck_lang', next);
    } catch {
      // ignore
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setPath(window.location.pathname || '/');
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    const clean = to.startsWith('/') ? to : `/${to}`;
    if (clean !== window.location.pathname) {
      window.history.pushState({}, '', clean);
      setNavDepth((d) => d + 1);
    }
    setPath(clean);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const goBack = useCallback(() => {
    if (navDepth > 0 && window.history.length > 1) {
      setNavDepth((d) => Math.max(0, d - 1));
      window.history.back();
    } else {
      navigate('/');
    }
  }, [navDepth, navigate]);

  const refreshBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap');
      if (!res.ok) return;
      const data = await res.json();
      if (data.siteContent) setSiteContent(data.siteContent);
      if (data.siteSettings) setSiteSettings(data.siteSettings);
      if (Array.isArray(data.ads)) setAds(data.ads);
      if (Array.isArray(data.affiliates)) setServerAffiliates(data.affiliates);
      if (data.toolOverrides) setToolOverrides(data.toolOverrides);
      if (data.categoryOverrides) setCategoryOverrides(data.categoryOverrides);
      if (data.usageCounters) setUsageCounters(data.usageCounters);
    } catch {
      // offline/transient fallback preserves defaults
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  const refreshUserData = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/user/data', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.favorites)) setFavorites(data.favorites);
      if (Array.isArray(data.history)) setHistory(data.history);
    } catch {
      // ignore
    }
  }, [token]);

  const langRef = useRef<Lang>(lang);
  langRef.current = lang;

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setFirebaseUid(null);
        setAuthReady(true);
        return;
      }
      setFirebaseUid(fbUser.uid);
      try {
        const profile = await syncFirebaseUserProfile(fbUser, langRef.current);
        const fbData = await loadFirebaseUserData(fbUser.uid);
        setUser({
          id: profile.uid,
          name: profile.name,
          email: profile.email,
          role: 'user',
          bio: profile.bio,
          location: profile.location,
          preferredLang: profile.preferredLang,
          photoURL: profile.photoURL,
          authProvider: 'google',
          createdAt: profile.createdAt,
          lastLoginAt: new Date().toISOString(),
        });
        setFavorites(fbData.favorites);
        setHistory(fbData.history);
      } catch (err) {
        console.error('Firebase profile sync failed:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  const loginWithGoogle = useCallback(async () => {
    const fbUser = await signInWithGooglePopup();
    setFirebaseUid(fbUser.uid);
    const profile = await syncFirebaseUserProfile(fbUser, langRef.current);
    const fbData = await loadFirebaseUserData(fbUser.uid);
    setToken(null);
    setUser({
      id: profile.uid,
      name: profile.name,
      email: profile.email,
      role: 'user',
      bio: profile.bio,
      location: profile.location,
      preferredLang: profile.preferredLang,
      photoURL: profile.photoURL,
      authProvider: 'google',
      createdAt: profile.createdAt,
      lastLoginAt: new Date().toISOString(),
    });
    setFavorites(fbData.favorites);
    setHistory(fbData.history);
  }, []);

  const setAuthSession = useCallback((nextToken: string, nextUser: UserProfile) => {
    setToken(nextToken);
    setUser({ ...nextUser, authProvider: 'local' });
    if (nextUser.preferredLang === 'as' || nextUser.preferredLang === 'en') {
      setLang(nextUser.preferredLang);
    }
  }, [setLang]);

  useEffect(() => {
    if (token) {
      refreshUserData();
    }
  }, [token, refreshUserData]);

  const updateUserLocal = useCallback((nextUser: UserProfile) => {
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setFirebaseUid(null);
    setUser(null);
    signOutFirebase().catch(() => {});
    try {
      const savedFavs = localStorage.getItem('bmck_guest_favs');
      setFavorites(savedFavs ? JSON.parse(savedFavs) : []);
      const savedHist = localStorage.getItem('bmck_guest_history');
      setHistory(savedHist ? JSON.parse(savedHist) : []);
    } catch {
      setFavorites([]);
      setHistory([]);
    }
  }, []);

  const toggleFavorite = useCallback(
    async (toolSlug: string) => {
      if (firebaseUid) {
        const exists = favorites.includes(toolSlug);
        const next = exists ? favorites.filter((s) => s !== toolSlug) : [toolSlug, ...favorites];
        setFavorites(next);
        try {
          await setFirebaseFavorite(firebaseUid, toolSlug, !exists);
        } catch (err) {
          setFavorites(favorites);
          throw err;
        }
        return;
      }
      if (token) {
        try {
          const res = await fetch('/api/user/favorites', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ toolSlug }),
          });
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data.favorites)) {
              setFavorites(data.favorites);
              return;
            }
          }
        } catch {
          // fallback below
        }
      }
      setFavorites((prev) => {
        const exists = prev.includes(toolSlug);
        const next = exists ? prev.filter((s) => s !== toolSlug) : [toolSlug, ...prev];
        try {
          localStorage.setItem('bmck_guest_favs', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [firebaseUid, favorites, token]
  );

  const recordToolUse = useCallback(
    (toolSlug: string, summary: string) => {
      const item: HistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        toolSlug,
        summary,
        createdAt: new Date().toISOString(),
      };
      setHistory((prev) => {
        const next = [item, ...prev.filter((h) => !(h.toolSlug === toolSlug && h.summary === summary))].slice(0, 50);
        if (!token && !firebaseUid) {
          try {
            localStorage.setItem('bmck_guest_history', JSON.stringify(next));
          } catch {
            // ignore
          }
        }
        return next;
      });

      if (firebaseUid) {
        addFirebaseHistoryEntry(firebaseUid, toolSlug, summary).catch(() => {});
      }

      fetch('/api/track-usage', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ toolSlug, summary }),
      }).catch(() => {});
    },
    [token, firebaseUid]
  );

  const clearHistory = useCallback(async () => {
    setHistory([]);
    if (firebaseUid) {
      await clearFirebaseHistory(firebaseUid).catch(() => {});
      return;
    }
    if (token) {
      await fetch('/api/user/history', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    } else {
      try {
        localStorage.removeItem('bmck_guest_history');
      } catch {
        // ignore
      }
    }
  }, [token, firebaseUid]);

  const categories = useMemo<ToolCategory[]>(() => {
    return CATEGORIES.map((cat) => {
      const ov = categoryOverrides[cat.id];
      return ov ? { ...cat, ...ov } : cat;
    });
  }, [categoryOverrides]);

  const tools = useMemo<ToolItem[]>(() => {
    const base = TOOLS.map((tool) => {
      const ov = toolOverrides[tool.slug];
      return ov ? { ...tool, ...ov } : tool;
    }).filter((t) => t.enabled !== false);

    const custom = Object.values(toolOverrides)
      .filter((o) => o.isCustom && o.enabled !== false)
      .map((o) => ({
        id: o.id || 103,
        slug: o.slug,
        categoryId: o.categoryId || 'ai-tools',
        nameEn: o.nameEn || o.slug,
        nameAs: o.nameAs || o.nameEn || o.slug,
        descEn: o.descEn || '',
        descAs: o.descAs || o.descEn || '',
        keywords: ['custom', 'ai'],
        requiresAI: true,
        isCustom: true,
        isRecent: o.isRecent ?? true,
        isFeatured: o.isFeatured,
        isPopular: o.isPopular,
      }));

    return [...base, ...custom];
  }, [toolOverrides]);

  // Dynamic SEO metadata sync per route
  useEffect(() => {
    let title = 'BLUEMOON CK ENTERPRISES – Your Digital World, All in One Place';
    let desc =
      'Access 100 free online AI, Image, PDF, Text, Developer, Calculator, SEO, Social Media, Business & Utility tools at BLUEMOON CK ENTERPRISES.';

    if (path.startsWith('/tool/')) {
      const slug = path.replace('/tool/', '');
      const tool = tools.find((t) => t.slug === slug);
      if (tool) {
        title = `${lang === 'as' ? tool.nameAs : tool.nameEn} – BLUEMOON CK ENTERPRISES`;
        desc = lang === 'as' ? tool.descAs : tool.descEn;
      }
    } else if (path.startsWith('/category/')) {
      const slug = path.replace('/category/', '');
      const cat = categories.find((c) => c.slug === slug);
      if (cat) {
        title = `${lang === 'as' ? cat.nameAs : cat.nameEn} – BLUEMOON CK ENTERPRISES`;
        desc = lang === 'as' ? cat.descAs : cat.descEn;
      }
    } else if (path === '/tools') {
      title = 'All 100 Digital & AI Tools – BLUEMOON CK ENTERPRISES';
    } else if (path === '/categories') {
      title = '10 Tool Categories & 100 Subcategories – BLUEMOON CK ENTERPRISES';
    } else if (path === '/about') {
      title = 'About Us – BLUEMOON CK ENTERPRISES (Hojai, Assam)';
    } else if (path === '/contact') {
      title = 'Contact Us – BLUEMOON CK ENTERPRISES';
    } else if (path === '/faq') {
      title = 'FAQ – BLUEMOON CK ENTERPRISES';
    } else if (path === '/help') {
      title = 'Help Center – BLUEMOON CK ENTERPRISES';
    } else if (path === '/admin') {
      title = 'Admin Dashboard – BLUEMOON CK ENTERPRISES';
    } else if (path === '/dashboard') {
      title = 'User Dashboard – BLUEMOON CK ENTERPRISES';
    } else if (path === '/privacy-policy') {
      title = 'Privacy Policy – BLUEMOON CK ENTERPRISES';
      desc = 'Privacy Policy, Google AdSense advertising disclosures, and data protection practices for blumoonckenterprise.org.';
    } else if (path === '/terms-and-conditions') {
      title = 'Terms & Conditions – BLUEMOON CK ENTERPRISES';
      desc = 'Terms of use, intellectual property, and service rules for BLUEMOON CK ENTERPRISES.';
    } else if (path === '/disclaimer') {
      title = 'Disclaimer & Affiliate Disclosure – BLUEMOON CK ENTERPRISES';
      desc = 'General tool disclaimers and Amazon Associates affiliate disclosure for BLUEMOON CK ENTERPRISES.';
    } else if (path === '/cookie-policy') {
      title = 'Cookie Policy – BLUEMOON CK ENTERPRISES';
      desc = 'Cookie, local storage, and Google AdSense ad-personalization management policy for blumoonckenterprise.org.';
    } else if (path === '/refund-policy') {
      title = 'Refund Policy – BLUEMOON CK ENTERPRISES';
      desc = 'Free platform access and custom enterprise service refund terms for BLUEMOON CK ENTERPRISES.';
    } else if (path === '/favorites') {
      title = 'Saved Favorite Tools – BLUEMOON CK ENTERPRISES';
    } else if (path === '/recent') {
      title = 'Recently Used Tools – BLUEMOON CK ENTERPRISES';
    } else if (path === '/login') {
      title = 'Sign In – BLUEMOON CK ENTERPRISES';
    } else if (path === '/register') {
      title = 'Create Free Account – BLUEMOON CK ENTERPRISES';
    }

    document.title = title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', desc);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', title);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', desc);
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) {
      canonical.setAttribute('href', `https://${siteSettings.primaryDomain || 'blumoonckenterprise.org'}${path}`);
    }

    if (lastTrackedPathRef.current === null) {
      lastTrackedPathRef.current = path;
    } else if (lastTrackedPathRef.current !== path) {
      lastTrackedPathRef.current = path;
      const w = window as unknown as { gtag?: (...args: unknown[]) => void };
      if (typeof w.gtag === 'function') {
        w.gtag('event', 'page_view', {
          page_path: path,
          page_title: title,
          page_location: window.location.href,
        });
      }
    }
  }, [path, lang, tools, categories, siteSettings.primaryDomain]);

  const affiliates = useMemo<AffiliatePartnerItem[]>(() => {
    const map = new Map<string, AffiliatePartnerItem>();
    for (const item of BUILT_IN_AFFILIATES) {
      if (item.active) map.set(item.id, item);
    }
    for (const item of serverAffiliates) {
      if (item.active) map.set(item.id, item);
    }
    return Array.from(map.values());
  }, [serverAffiliates]);

  const value: AppContextValue = {
    lang,
    setLang,
    theme,
    toggleTheme,
    t: DICT[lang],
    path,
    navigate,
    goBack,
    user,
    token,
    firebaseUid,
    authReady,
    loginWithGoogle,
    setAuthSession,
    updateUserLocal,
    logout,
    favorites,
    toggleFavorite,
    history,
    clearHistory,
    recordToolUse,
    categories,
    tools,
    siteContent,
    siteSettings,
    ads,
    affiliates,
    usageCounters,
    refreshBootstrap,
    refreshUserData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
