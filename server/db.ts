import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { AffiliatePartnerItem } from '../src/data/affiliates.ts';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  recoveryHash: string;
  role: 'user' | 'admin';
  bio: string;
  location: string;
  preferredLang: 'en' | 'as';
  createdAt: string;
  lastLoginAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  bio: string;
  location: string;
  preferredLang: 'en' | 'as';
  createdAt: string;
  lastLoginAt: string;
}

export interface FavoriteRecord {
  userId: string;
  toolSlug: string;
  createdAt: string;
}

export interface HistoryRecord {
  id: string;
  userId: string;
  toolSlug: string;
  summary: string;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'replied';
  createdAt: string;
}

export interface AdBanner {
  id: string;
  title: string;
  description: string;
  placement: 'home-top' | 'tool-sidebar' | 'footer-banner';
  targetUrl: string;
  ctaText: string;
  active: boolean;
  clicks: number;
  createdAt: string;
}

export interface ToolOverride {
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
}

export interface CategoryOverride {
  id: string;
  nameEn?: string;
  nameAs?: string;
  descEn?: string;
  descAs?: string;
}

export interface SiteContent {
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

export interface SiteSettings {
  maintenanceMode: boolean;
  registrationOpen: boolean;
  enableAds: boolean;
  defaultLang: 'en' | 'as';
  googleMapsQuery: string;
  primaryDomain: string;
}

export interface DatabaseSchema {
  users: StoredUser[];
  favorites: FavoriteRecord[];
  history: HistoryRecord[];
  contactMessages: ContactMessage[];
  ads: AdBanner[];
  affiliates: AffiliatePartnerItem[];
  toolOverrides: Record<string, ToolOverride>;
  categoryOverrides: Record<string, CategoryOverride>;
  siteContent: SiteContent;
  siteSettings: SiteSettings;
  adminClaimHash: string | null;
  usageCounters: {
    totalRuns: number;
    perTool: Record<string, number>;
    dailyRuns: Record<string, number>;
  };
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const RUNTIME_SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const DEFAULT_DB: DatabaseSchema = {
  users: [],
  favorites: [],
  history: [],
  contactMessages: [],
  ads: [
    {
      id: 'ad-default-1',
      title: 'BLUEMOON CK Business Suite',
      description: 'Generate GST-compliant invoices, receipts, and quotations directly in your browser.',
      placement: 'home-top',
      targetUrl: '/tool/gst-invoice-template',
      ctaText: 'Open GST Invoice Tool',
      active: false,
      clicks: 0,
      createdAt: new Date().toISOString(),
    },
  ],
  affiliates: [],
  toolOverrides: {},
  categoryOverrides: {},
  siteContent: {
    heroTitleEn: '100 Practical Digital & AI Tools in One Workspace',
    heroTitleAs: '১০০টা ব্যৱহাৰিক ডিজিটেল আৰু AI সঁজুলি একেটা মঞ্চত',
    heroSubtitleEn:
      'From server-secured Gemini AI writing and Assamese translation to browser-local PDF processing, image editing, GST invoicing, and developer utilities.',
    heroSubtitleAs:
      'সুৰক্ষিত AI লেখা আৰু অসমীয়া অনুবাদৰ পৰা আৰম্ভ কৰি ব্ৰাউজাৰতে PDF, ছবি সম্পাদনা, GST ইনভইচ আৰু ডেভেলপাৰ সঁজুলি ব্যৱহাৰ কৰক।',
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
  },
  siteSettings: {
    maintenanceMode: false,
    registrationOpen: true,
    enableAds: true,
    defaultLang: 'en',
    googleMapsQuery: 'Hojai, Assam 782428, India',
    primaryDomain: 'blumoonckenterprise.org',
  },
  adminClaimHash: null,
  usageCounters: {
    totalRuns: 0,
    perTool: {},
    dailyRuns: {},
  },
};

function loadDb(): DatabaseSchema {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_DB, null, 2), 'utf8');
      return structuredClone(DEFAULT_DB);
    }
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      ...structuredClone(DEFAULT_DB),
      ...parsed,
      siteContent: {
        ...DEFAULT_DB.siteContent,
        ...(parsed.siteContent || {}),
        socialLinks: {
          ...DEFAULT_DB.siteContent.socialLinks,
          ...(parsed.siteContent?.socialLinks || {}),
        },
      },
      siteSettings: {
        ...DEFAULT_DB.siteSettings,
        ...(parsed.siteSettings || {}),
      },
      usageCounters: {
        ...DEFAULT_DB.usageCounters,
        ...(parsed.usageCounters || {}),
      },
      affiliates: Array.isArray(parsed.affiliates) ? parsed.affiliates : [],
    };
  } catch {
    return structuredClone(DEFAULT_DB);
  }
}

let dbCache: DatabaseSchema = loadDb();

export function getDb(): DatabaseSchema {
  return dbCache;
}

export function saveDb(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(dbCache, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function hashSecret(value: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(value, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifySecret(value: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(value, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export interface TokenPayload {
  sub: string;
  role: 'user' | 'admin';
  email: string;
  exp: number;
}

export function signToken(payload: Omit<TokenPayload, 'exp'>, ttlSeconds = 60 * 60 * 24 * 7): string {
  const fullPayload: TokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', RUNTIME_SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expected = crypto.createHmac('sha256', RUNTIME_SESSION_SECRET).update(encoded).digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function toPublicUser(u: StoredUser): PublicUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    bio: u.bio,
    location: u.location,
    preferredLang: u.preferredLang,
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt,
  };
}
