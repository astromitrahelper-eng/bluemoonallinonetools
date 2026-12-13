import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { NextFunction, Request, Response } from 'express';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import {
  getDb,
  hashSecret,
  saveDb,
  signToken,
  toPublicUser,
  TokenPayload,
  verifySecret,
  verifyToken,
} from './server/db.ts';
import { runAiTool, runAssistantChat } from './server/ai.ts';
import { CATEGORIES, TOOLS } from './src/data/tools.ts';

dotenv.config();

interface AuthedRequest extends Request {
  auth?: TokenPayload;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function extractBearer(req: Request): TokenPayload | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  if (!token) return null;
  return verifyToken(token);
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const payload = extractBearer(req);
  if (!payload) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  req.auth = payload;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const payload = extractBearer(req);
  if (!payload || payload.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  req.auth = payload;
  next();
}

function sanitizeShortText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isSafeHttpUrl(val: string): boolean {
  if (!val) return false;
  if (val.startsWith('/')) return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Basic security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Dynamic SEO & AdSense endpoints: robots.txt, ads.txt & sitemap.xml
  app.get('/robots.txt', (req, res) => {
    const db = getDb();
    const baseUrl = process.env.APP_URL || `https://${db.siteSettings.primaryDomain || req.get('host')}`;
    res.type('text/plain').send(
      `User-agent: Mediapartners-Google\nAllow: /\n\nUser-agent: Googlebot\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nUser-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${baseUrl.replace(/\/$/, '')}/sitemap.xml\n`
    );
  });

  app.get('/ads.txt', (_req, res) => {
    res.type('text/plain').send('google.com, pub-1753273427496061, DIRECT, f08c47fec0942fa0\n');
  });

  app.get('/sitemap.xml', (req, res) => {
    const db = getDb();
    const baseUrl = (process.env.APP_URL || `https://${db.siteSettings.primaryDomain || req.get('host')}`).replace(/\/$/, '');
    const staticRoutes = [
      '/',
      '/about',
      '/tools',
      '/categories',
      '/contact',
      '/faq',
      '/help',
      '/privacy-policy',
      '/terms-and-conditions',
      '/disclaimer',
      '/cookie-policy',
      '/refund-policy',
    ];
    const categoryRoutes = CATEGORIES.map((c) => c.route);
    const activeToolSlugs = [
      ...TOOLS.filter((t) => db.toolOverrides[t.slug]?.enabled !== false).map((t) => `/tool/${t.slug}`),
      ...Object.values(db.toolOverrides)
        .filter((o) => o.isCustom && o.enabled !== false)
        .map((o) => `/tool/${o.slug}`),
    ];

    const allUrls = [...staticRoutes, ...categoryRoutes, ...activeToolSlugs];
    const today = new Date().toISOString().split('T')[0];

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...allUrls.map(
        (route) =>
          `  <url>\n    <loc>${baseUrl}${route}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${route === '/' ? 'daily' : 'weekly'}</changefreq>\n    <priority>${route === '/' ? '1.0' : route.startsWith('/category/') ? '0.9' : '0.8'}</priority>\n  </url>`
      ),
      '</urlset>',
    ].join('\n');

    res.type('application/xml').send(xml);
  });

  // Public bootstrap data
  app.get('/api/bootstrap', (_req, res) => {
    const db = getDb();
    res.json({
      siteContent: db.siteContent,
      siteSettings: db.siteSettings,
      ads: db.siteSettings.enableAds ? db.ads.filter((a) => a.active) : [],
      affiliates: db.affiliates.filter((a) => a.active),
      toolOverrides: db.toolOverrides,
      categoryOverrides: db.categoryOverrides,
      usageCounters: {
        totalRuns: db.usageCounters.totalRuns,
        perTool: db.usageCounters.perTool,
      },
    });
  });

  // Track tool usage & user history
  app.post('/api/track-usage', (req, res) => {
    const toolSlug = sanitizeShortText(req.body?.toolSlug, 100);
    const summary = sanitizeShortText(req.body?.summary, 200);
    if (!toolSlug) {
      res.status(400).json({ error: 'toolSlug is required' });
      return;
    }

    const db = getDb();
    db.usageCounters.totalRuns += 1;
    db.usageCounters.perTool[toolSlug] = (db.usageCounters.perTool[toolSlug] || 0) + 1;
    const dayKey = new Date().toISOString().slice(0, 10);
    db.usageCounters.dailyRuns[dayKey] = (db.usageCounters.dailyRuns[dayKey] || 0) + 1;

    const auth = extractBearer(req);
    if (auth && auth.sub !== 'env-admin') {
      db.history.unshift({
        id: crypto.randomUUID(),
        userId: auth.sub,
        toolSlug,
        summary: summary || 'Processed tool',
        createdAt: new Date().toISOString(),
      });
      if (db.history.length > 1000) {
        db.history = db.history.slice(0, 1000);
      }
    }

    saveDb();
    res.json({ ok: true });
  });

  // Track ad click
  app.post('/api/ads/:id/click', (req, res) => {
    const db = getDb();
    const ad = db.ads.find((a) => a.id === req.params.id);
    if (ad) {
      ad.clicks += 1;
      saveDb();
    }
    res.json({ ok: true });
  });

  // Track affiliate link click
  app.post('/api/affiliates/:id/click', (req, res) => {
    const db = getDb();
    const item = db.affiliates.find((a) => a.id === req.params.id);
    if (item) {
      item.clicks += 1;
      saveDb();
    }
    res.json({ ok: true });
  });

  // Public contact form
  app.post('/api/contact', (req, res) => {
    const name = sanitizeShortText(req.body?.name, 100);
    const email = sanitizeShortText(req.body?.email, 160).toLowerCase();
    const subject = sanitizeShortText(req.body?.subject, 160);
    const message = sanitizeShortText(req.body?.message, 3000);

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!EMAIL_RE.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (subject.length < 3) {
      res.status(400).json({ error: 'Please enter a subject.' });
      return;
    }
    if (message.length < 10) {
      res.status(400).json({ error: 'Please enter a message of at least 10 characters.' });
      return;
    }

    const db = getDb();
    db.contactMessages.unshift({
      id: crypto.randomUUID(),
      name,
      email,
      subject,
      message,
      status: 'new',
      createdAt: new Date().toISOString(),
    });
    saveDb();

    res.status(201).json({
      ok: true,
      message: 'Thank you. Your message has been received by BLUEMOON CK ENTERPRISES.',
    });
  });

  // Server-side Gemini AI execution route
  app.post('/api/ai/run', async (req, res) => {
    const toolSlug = sanitizeShortText(req.body?.toolSlug, 100);
    const input = sanitizeShortText(req.body?.input, 12000);
    const options = typeof req.body?.options === 'object' && req.body.options !== null ? req.body.options : {};

    if (!toolSlug || !input) {
      res.status(400).json({ error: 'Please provide input text before running the AI tool.' });
      return;
    }

    const db = getDb();
    const customPrompt = db.toolOverrides[toolSlug]?.customPrompt;

    try {
      const result = await runAiTool({
        toolSlug,
        input,
        options: {
          tone: sanitizeShortText(options.tone, 60),
          length: sanitizeShortText(options.length, 60),
          targetLanguage: sanitizeShortText(options.targetLanguage, 60),
          sourceLanguage: sanitizeShortText(options.sourceLanguage, 60),
          format: sanitizeShortText(options.format, 80),
          audience: sanitizeShortText(options.audience, 120),
          keywords: sanitizeShortText(options.keywords, 200),
          platform: sanitizeShortText(options.platform, 60),
          mode: sanitizeShortText(options.mode, 60),
          context: sanitizeShortText(options.context, 4000),
          customPrompt,
        },
      });
      res.json(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'AI service error occurred.';
      res.status(502).json({ error: msg });
    }
  });

  // Bilingual Help & Tool-Guide Chatbot Route
  app.post('/api/chat', async (req, res) => {
    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const lang = req.body?.lang === 'as' ? 'as' : 'en';
    const currentPath = sanitizeShortText(req.body?.currentPath, 160) || '/';

    const messages = rawMessages
      .slice(-14)
      .map((item: unknown): { role: 'user' | 'assistant'; text: string } | null => {
        const obj = typeof item === 'object' && item !== null ? (item as Record<string, unknown>) : {};
        const role = obj.role === 'assistant' ? 'assistant' : obj.role === 'user' ? 'user' : null;
        const text = sanitizeShortText(obj.text, 4000);
        return role && text ? { role: role as 'user' | 'assistant', text } : null;
      })
      .filter((m: { role: 'user' | 'assistant'; text: string } | null): m is { role: 'user' | 'assistant'; text: string } => m !== null);

    if (messages.length === 0 || messages[messages.length - 1].role !== 'user') {
      res.status(400).json({ error: 'Please enter a message before sending.' });
      return;
    }

    const db = getDb();
    try {
      const result = await runAssistantChat({
        messages,
        lang,
        currentPath,
        toolOverrides: db.toolOverrides,
      });
      res.json(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reach assistant service.';
      res.status(502).json({ error: msg });
    }
  });

  // User Auth Routes
  app.post('/api/auth/register', (req, res) => {
    const db = getDb();
    if (!db.siteSettings.registrationOpen) {
      res.status(403).json({ error: 'New registrations are currently paused by the administrator.' });
      return;
    }

    const name = sanitizeShortText(req.body?.name, 80);
    const email = sanitizeShortText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const recoveryPhrase = sanitizeShortText(req.body?.recoveryPhrase, 100);
    const preferredLang = req.body?.preferredLang === 'as' ? 'as' : 'en';

    if (name.length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!EMAIL_RE.test(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }
    if (recoveryPhrase.length < 4) {
      res.status(400).json({ error: 'Please set a recovery phrase (at least 4 characters) for password resets.' });
      return;
    }
    if (db.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const user = {
      id: crypto.randomUUID(),
      name,
      email,
      passwordHash: hashSecret(password),
      recoveryHash: hashSecret(recoveryPhrase.toLowerCase()),
      role: 'user' as const,
      bio: '',
      location: 'Assam, India',
      preferredLang: preferredLang as 'en' | 'as',
      createdAt: now,
      lastLoginAt: now,
    };
    db.users.push(user);
    saveDb();

    const token = signToken({ sub: user.id, role: user.role, email: user.email });
    res.status(201).json({ token, user: toPublicUser(user) });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = sanitizeShortText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!EMAIL_RE.test(email) || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const db = getDb();
    const user = db.users.find((u) => u.email === email);
    if (!user || !verifySecret(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    user.lastLoginAt = new Date().toISOString();
    saveDb();

    const token = signToken({ sub: user.id, role: user.role, email: user.email });
    res.json({ token, user: toPublicUser(user) });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const email = sanitizeShortText(req.body?.email, 160).toLowerCase();
    const recoveryPhrase = sanitizeShortText(req.body?.recoveryPhrase, 100).toLowerCase();
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!EMAIL_RE.test(email) || !recoveryPhrase || newPassword.length < 8) {
      res.status(400).json({ error: 'Provide a valid email, recovery phrase, and new password (8+ chars).' });
      return;
    }

    const db = getDb();
    const user = db.users.find((u) => u.email === email);
    if (!user || !user.recoveryHash || !verifySecret(recoveryPhrase, user.recoveryHash)) {
      res.status(401).json({ error: 'Invalid email or account recovery phrase.' });
      return;
    }

    user.passwordHash = hashSecret(newPassword);
    saveDb();
    res.json({ ok: true, message: 'Password updated successfully. You can now sign in.' });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    if (req.auth!.sub === 'env-admin' || req.auth!.sub === 'claimed-admin') {
      res.json({
        user: {
          id: req.auth!.sub,
          name: 'BLUEMOON CK Admin',
          email: req.auth!.email,
          role: 'admin',
          bio: 'Platform Administrator',
          location: 'Hojai, Assam, India',
          preferredLang: db.siteSettings.defaultLang,
          createdAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
        },
      });
      return;
    }
    const user = db.users.find((u) => u.id === req.auth!.sub);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: toPublicUser(user) });
  });

  app.patch('/api/auth/profile', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.auth!.sub);
    if (!user) {
      res.status(404).json({ error: 'User profile not editable for passcode session.' });
      return;
    }

    const name = sanitizeShortText(req.body?.name, 80);
    const bio = sanitizeShortText(req.body?.bio, 300);
    const location = sanitizeShortText(req.body?.location, 100);
    const preferredLang = req.body?.preferredLang === 'as' ? 'as' : req.body?.preferredLang === 'en' ? 'en' : user.preferredLang;

    if (name.length >= 2) user.name = name;
    user.bio = bio;
    user.location = location;
    user.preferredLang = preferredLang;
    saveDb();
    res.json({ user: toPublicUser(user) });
  });

  app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters.' });
      return;
    }
    const db = getDb();
    const user = db.users.find((u) => u.id === req.auth!.sub);
    if (!user || !verifySecret(currentPassword, user.passwordHash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    user.passwordHash = hashSecret(newPassword);
    saveDb();
    res.json({ ok: true });
  });

  // User Favorites & History
  app.get('/api/user/data', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const userId = req.auth!.sub;
    const favorites = db.favorites.filter((f) => f.userId === userId).map((f) => f.toolSlug);
    const history = db.history.filter((h) => h.userId === userId).slice(0, 50);
    res.json({ favorites, history });
  });

  app.post('/api/user/favorites', requireAuth, (req: AuthedRequest, res) => {
    const toolSlug = sanitizeShortText(req.body?.toolSlug, 100);
    if (!toolSlug) {
      res.status(400).json({ error: 'toolSlug is required' });
      return;
    }
    const db = getDb();
    const userId = req.auth!.sub;
    const existingIdx = db.favorites.findIndex((f) => f.userId === userId && f.toolSlug === toolSlug);
    let saved = false;
    if (existingIdx >= 0) {
      db.favorites.splice(existingIdx, 1);
    } else {
      db.favorites.unshift({ userId, toolSlug, createdAt: new Date().toISOString() });
      saved = true;
    }
    saveDb();
    const favorites = db.favorites.filter((f) => f.userId === userId).map((f) => f.toolSlug);
    res.json({ saved, favorites });
  });

  app.delete('/api/user/history', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const userId = req.auth!.sub;
    db.history = db.history.filter((h) => h.userId !== userId);
    saveDb();
    res.json({ ok: true });
  });

  // Admin Auth & First-Run Claim Routes
  app.get('/api/admin/status', (_req, res) => {
    const db = getDb();
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const hasEnvPasscode = Boolean(envPasscode);
    const needsClaim = !hasEnvPasscode && !db.adminClaimHash;
    res.json({ needsClaim, hasEnvPasscode });
  });

  app.post('/api/admin/claim', (req, res) => {
    const db = getDb();
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode || db.adminClaimHash) {
      res.status(403).json({ error: 'Admin password has already been configured.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 8) {
      res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
      return;
    }
    db.adminClaimHash = hashSecret(password);
    saveDb();
    const token = signToken({ sub: 'claimed-admin', role: 'admin', email: 'blumoonckenterprise@gmail.com' });
    res.status(201).json({
      token,
      user: {
        id: 'claimed-admin',
        name: 'BLUEMOON CK Admin',
        email: 'blumoonckenterprise@gmail.com',
        role: 'admin',
        bio: 'Platform Administrator',
        location: 'Hojai, Assam, India',
        preferredLang: db.siteSettings.defaultLang,
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
      },
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const db = getDb();
    const email = sanitizeShortText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();

    if (!password) {
      res.status(400).json({ error: 'Admin password or passcode is required.' });
      return;
    }

    // 1. Check ADMIN_PASSCODE env override (always takes precedence when set)
    if (envPasscode) {
      const a = Buffer.from(password);
      const b = Buffer.from(envPasscode);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        const token = signToken({ sub: 'env-admin', role: 'admin', email: email || 'blumoonckenterprise@gmail.com' });
        res.json({
          token,
          user: {
            id: 'env-admin',
            name: 'BLUEMOON CK Admin',
            email: email || 'blumoonckenterprise@gmail.com',
            role: 'admin',
            bio: 'Platform Administrator',
            location: 'Hojai, Assam, India',
            preferredLang: db.siteSettings.defaultLang,
            createdAt: new Date().toISOString(),
            lastLoginAt: new Date().toISOString(),
          },
        });
        return;
      }
    }

    // 2. Check claimed admin password hash (only when envPasscode is unset)
    if (!envPasscode && db.adminClaimHash && verifySecret(password, db.adminClaimHash)) {
      const token = signToken({ sub: 'claimed-admin', role: 'admin', email: email || 'blumoonckenterprise@gmail.com' });
      res.json({
        token,
        user: {
          id: 'claimed-admin',
          name: 'BLUEMOON CK Admin',
          email: email || 'blumoonckenterprise@gmail.com',
          role: 'admin',
          bio: 'Platform Administrator',
          location: 'Hojai, Assam, India',
          preferredLang: db.siteSettings.defaultLang,
          createdAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
        },
      });
      return;
    }

    // 3. Check registered user with role === 'admin'
    if (email) {
      const user = db.users.find((u) => u.email === email && u.role === 'admin');
      if (user && verifySecret(password, user.passwordHash)) {
        user.lastLoginAt = new Date().toISOString();
        saveDb();
        const token = signToken({ sub: user.id, role: 'admin', email: user.email });
        res.json({ token, user: toPublicUser(user) });
        return;
      }
    }

    res.status(401).json({ error: 'Invalid administrator credentials.' });
  });

  // Protected Admin CRUD Routes
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const db = getDb();
    const customToolsCount = Object.values(db.toolOverrides).filter((t) => t.isCustom).length;
    res.json({
      stats: {
        totalUsers: db.users.length,
        totalTools: TOOLS.length + customToolsCount,
        totalCategories: CATEGORIES.length,
        totalRuns: db.usageCounters.totalRuns,
        totalMessages: db.contactMessages.length,
        unreadMessages: db.contactMessages.filter((m) => m.status === 'new').length,
      },
      usageCounters: db.usageCounters,
      users: db.users.map(toPublicUser),
      messages: db.contactMessages,
      ads: db.ads,
      affiliates: db.affiliates,
      toolOverrides: db.toolOverrides,
      categoryOverrides: db.categoryOverrides,
      siteContent: db.siteContent,
      siteSettings: db.siteSettings,
    });
  });

  app.post('/api/admin/tools', requireAdmin, (req, res) => {
    const nameEn = sanitizeShortText(req.body?.nameEn, 100);
    const nameAs = sanitizeShortText(req.body?.nameAs, 100) || nameEn;
    const descEn = sanitizeShortText(req.body?.descEn, 300);
    const descAs = sanitizeShortText(req.body?.descAs, 300) || descEn;
    const categoryId = sanitizeShortText(req.body?.categoryId, 60);
    const customPrompt = sanitizeShortText(req.body?.customPrompt, 1000);

    if (!nameEn || !descEn || !CATEGORIES.some((c) => c.id === categoryId)) {
      res.status(400).json({ error: 'Valid nameEn, descEn, and categoryId are required.' });
      return;
    }

    const slug =
      sanitizeShortText(req.body?.slug, 80)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-|-$/g, '') ||
      nameEn
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

    const db = getDb();
    if (TOOLS.some((t) => t.slug === slug) || db.toolOverrides[slug]?.isCustom) {
      res.status(409).json({ error: 'A tool with this slug already exists.' });
      return;
    }

    const nextId = TOOLS.length + 1 + Object.values(db.toolOverrides).filter((t) => t.isCustom).length;
    db.toolOverrides[slug] = {
      slug,
      id: nextId,
      categoryId,
      nameEn,
      nameAs,
      descEn,
      descAs,
      enabled: true,
      isCustom: true,
      isRecent: true,
      customPrompt: customPrompt || 'Provide a clear, structured, helpful response for the user input.',
    };
    saveDb();
    res.status(201).json({ tool: db.toolOverrides[slug] });
  });

  app.patch('/api/admin/tools/:slug', requireAdmin, (req, res) => {
    const slug = sanitizeShortText(req.params.slug, 100);
    const db = getDb();
    const existing = db.toolOverrides[slug] || { slug };
    db.toolOverrides[slug] = {
      ...existing,
      slug,
      ...(typeof req.body?.nameEn === 'string' ? { nameEn: sanitizeShortText(req.body.nameEn, 100) } : {}),
      ...(typeof req.body?.nameAs === 'string' ? { nameAs: sanitizeShortText(req.body.nameAs, 100) } : {}),
      ...(typeof req.body?.descEn === 'string' ? { descEn: sanitizeShortText(req.body.descEn, 300) } : {}),
      ...(typeof req.body?.descAs === 'string' ? { descAs: sanitizeShortText(req.body.descAs, 300) } : {}),
      ...(typeof req.body?.enabled === 'boolean' ? { enabled: req.body.enabled } : {}),
      ...(typeof req.body?.isPopular === 'boolean' ? { isPopular: req.body.isPopular } : {}),
      ...(typeof req.body?.isFeatured === 'boolean' ? { isFeatured: req.body.isFeatured } : {}),
      ...(typeof req.body?.isRecent === 'boolean' ? { isRecent: req.body.isRecent } : {}),
      ...(typeof req.body?.customPrompt === 'string' ? { customPrompt: sanitizeShortText(req.body.customPrompt, 1000) } : {}),
    };
    saveDb();
    res.json({ tool: db.toolOverrides[slug] });
  });

  app.delete('/api/admin/tools/:slug', requireAdmin, (req, res) => {
    const slug = sanitizeShortText(req.params.slug, 100);
    const db = getDb();
    if (db.toolOverrides[slug]?.isCustom) {
      delete db.toolOverrides[slug];
    } else {
      db.toolOverrides[slug] = { ...(db.toolOverrides[slug] || { slug }), slug, enabled: false };
    }
    saveDb();
    res.json({ ok: true });
  });

  app.patch('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const id = sanitizeShortText(req.params.id, 60);
    if (!CATEGORIES.some((c) => c.id === id)) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    const db = getDb();
    db.categoryOverrides[id] = {
      id,
      ...(typeof req.body?.nameEn === 'string' ? { nameEn: sanitizeShortText(req.body.nameEn, 80) } : {}),
      ...(typeof req.body?.nameAs === 'string' ? { nameAs: sanitizeShortText(req.body.nameAs, 80) } : {}),
      ...(typeof req.body?.descEn === 'string' ? { descEn: sanitizeShortText(req.body.descEn, 240) } : {}),
      ...(typeof req.body?.descAs === 'string' ? { descAs: sanitizeShortText(req.body.descAs, 240) } : {}),
    };
    saveDb();
    res.json({ category: db.categoryOverrides[id] });
  });

  app.patch('/api/admin/users/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (req.body?.role === 'admin' || req.body?.role === 'user') {
      user.role = req.body.role;
      saveDb();
    }
    res.json({ user: toPublicUser(user) });
  });

  app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const idx = db.users.findIndex((u) => u.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    db.users.splice(idx, 1);
    db.favorites = db.favorites.filter((f) => f.userId !== req.params.id);
    db.history = db.history.filter((h) => h.userId !== req.params.id);
    saveDb();
    res.json({ ok: true });
  });

  app.patch('/api/admin/messages/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const msg = db.contactMessages.find((m) => m.id === req.params.id);
    if (!msg) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    if (req.body?.status === 'new' || req.body?.status === 'read' || req.body?.status === 'replied') {
      msg.status = req.body.status;
      saveDb();
    }
    res.json({ message: msg });
  });

  app.delete('/api/admin/messages/:id', requireAdmin, (req, res) => {
    const db = getDb();
    db.contactMessages = db.contactMessages.filter((m) => m.id !== req.params.id);
    saveDb();
    res.json({ ok: true });
  });

  app.post('/api/admin/ads', requireAdmin, (req, res) => {
    const title = sanitizeShortText(req.body?.title, 100);
    const description = sanitizeShortText(req.body?.description, 240);
    const targetUrl = sanitizeShortText(req.body?.targetUrl, 300);
    const ctaText = sanitizeShortText(req.body?.ctaText, 40) || 'Learn More';
    const placement =
      req.body?.placement === 'tool-sidebar' || req.body?.placement === 'footer-banner'
        ? req.body.placement
        : 'home-top';

    if (!title || !isSafeHttpUrl(targetUrl)) {
      res.status(400).json({ error: 'Valid title and http/https or relative targetUrl are required.' });
      return;
    }

    const db = getDb();
    const ad = {
      id: crypto.randomUUID(),
      title,
      description,
      placement: placement as 'home-top' | 'tool-sidebar' | 'footer-banner',
      targetUrl,
      ctaText,
      active: req.body?.active !== false,
      clicks: 0,
      createdAt: new Date().toISOString(),
    };
    db.ads.unshift(ad);
    saveDb();
    res.status(201).json({ ad });
  });

  app.patch('/api/admin/ads/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const ad = db.ads.find((a) => a.id === req.params.id);
    if (!ad) {
      res.status(404).json({ error: 'Ad not found.' });
      return;
    }
    if (typeof req.body?.active === 'boolean') ad.active = req.body.active;
    if (typeof req.body?.title === 'string') ad.title = sanitizeShortText(req.body.title, 100);
    if (typeof req.body?.description === 'string') ad.description = sanitizeShortText(req.body.description, 240);
    if (typeof req.body?.targetUrl === 'string' && isSafeHttpUrl(req.body.targetUrl)) {
      ad.targetUrl = sanitizeShortText(req.body.targetUrl, 300);
    }
    saveDb();
    res.json({ ad });
  });

  app.delete('/api/admin/ads/:id', requireAdmin, (req, res) => {
    const db = getDb();
    db.ads = db.ads.filter((a) => a.id !== req.params.id);
    saveDb();
    res.json({ ok: true });
  });

  // Admin Affiliate Links CRUD
  app.post('/api/admin/affiliates', requireAdmin, (req, res) => {
    const titleEn = sanitizeShortText(req.body?.titleEn, 120);
    const titleAs = sanitizeShortText(req.body?.titleAs, 120) || titleEn;
    const storeName = sanitizeShortText(req.body?.storeName, 60) || 'Partner Store';
    const categoryTag = sanitizeShortText(req.body?.categoryTag, 60) || 'Shop Gear';
    const descriptionEn = sanitizeShortText(req.body?.descriptionEn, 260);
    const descriptionAs = sanitizeShortText(req.body?.descriptionAs, 260) || descriptionEn;
    const priceNote = sanitizeShortText(req.body?.priceNote, 40);
    const rawImageUrl = sanitizeShortText(req.body?.imageUrl, 500);
    const imageUrl = rawImageUrl && isSafeHttpUrl(rawImageUrl) ? rawImageUrl : undefined;
    const affiliateUrl = sanitizeShortText(req.body?.affiliateUrl, 500);
    const ctaText = sanitizeShortText(req.body?.ctaText, 40) || 'Check Price';
    const rawPlacement = req.body?.placement;
    const placement =
      rawPlacement === 'business' || rawPlacement === 'pdf-image' || rawPlacement === 'home'
        ? rawPlacement
        : 'all';

    if (!titleEn || !isSafeHttpUrl(affiliateUrl) || affiliateUrl.startsWith('/')) {
      res.status(400).json({ error: 'Valid product title and full http:// or https:// affiliate URL are required.' });
      return;
    }

    const db = getDb();
    const item = {
      id: crypto.randomUUID(),
      titleEn,
      titleAs,
      storeName,
      categoryTag,
      descriptionEn,
      descriptionAs,
      priceNote,
      ...(imageUrl ? { imageUrl } : {}),
      affiliateUrl,
      ctaText,
      placement: placement as 'all' | 'business' | 'pdf-image' | 'home',
      active: req.body?.active !== false,
      clicks: 0,
      createdAt: new Date().toISOString(),
    };
    db.affiliates.unshift(item);
    saveDb();
    res.status(201).json({ affiliate: item });
  });

  app.patch('/api/admin/affiliates/:id', requireAdmin, (req, res) => {
    const db = getDb();
    const item = db.affiliates.find((a) => a.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Affiliate link not found.' });
      return;
    }
    if (typeof req.body?.active === 'boolean') item.active = req.body.active;
    if (typeof req.body?.titleEn === 'string') item.titleEn = sanitizeShortText(req.body.titleEn, 120);
    if (typeof req.body?.titleAs === 'string') item.titleAs = sanitizeShortText(req.body.titleAs, 120);
    if (typeof req.body?.storeName === 'string') item.storeName = sanitizeShortText(req.body.storeName, 60);
    if (typeof req.body?.descriptionEn === 'string') item.descriptionEn = sanitizeShortText(req.body.descriptionEn, 260);
    if (typeof req.body?.priceNote === 'string') item.priceNote = sanitizeShortText(req.body.priceNote, 40);
    if (typeof req.body?.imageUrl === 'string' && isSafeHttpUrl(req.body.imageUrl)) {
      item.imageUrl = sanitizeShortText(req.body.imageUrl, 500);
    }
    if (
      typeof req.body?.affiliateUrl === 'string' &&
      isSafeHttpUrl(req.body.affiliateUrl) &&
      !req.body.affiliateUrl.startsWith('/')
    ) {
      item.affiliateUrl = sanitizeShortText(req.body.affiliateUrl, 500);
    }
    saveDb();
    res.json({ affiliate: item });
  });

  app.delete('/api/admin/affiliates/:id', requireAdmin, (req, res) => {
    const db = getDb();
    db.affiliates = db.affiliates.filter((a) => a.id !== req.params.id);
    saveDb();
    res.json({ ok: true });
  });

  app.patch('/api/admin/content', requireAdmin, (req, res) => {
    const db = getDb();
    const body = req.body || {};
    db.siteContent = {
      ...db.siteContent,
      ...(typeof body.heroTitleEn === 'string' ? { heroTitleEn: sanitizeShortText(body.heroTitleEn, 160) } : {}),
      ...(typeof body.heroTitleAs === 'string' ? { heroTitleAs: sanitizeShortText(body.heroTitleAs, 160) } : {}),
      ...(typeof body.heroSubtitleEn === 'string' ? { heroSubtitleEn: sanitizeShortText(body.heroSubtitleEn, 320) } : {}),
      ...(typeof body.heroSubtitleAs === 'string' ? { heroSubtitleAs: sanitizeShortText(body.heroSubtitleAs, 320) } : {}),
      ...(typeof body.announcementEn === 'string' ? { announcementEn: sanitizeShortText(body.announcementEn, 240) } : {}),
      ...(typeof body.announcementAs === 'string' ? { announcementAs: sanitizeShortText(body.announcementAs, 240) } : {}),
      ...(typeof body.aboutStoryEn === 'string' ? { aboutStoryEn: sanitizeShortText(body.aboutStoryEn, 1000) } : {}),
      ...(typeof body.aboutStoryAs === 'string' ? { aboutStoryAs: sanitizeShortText(body.aboutStoryAs, 1000) } : {}),
      socialLinks: {
        facebook: isSafeHttpUrl(body.socialLinks?.facebook)
          ? sanitizeShortText(body.socialLinks.facebook, 240)
          : db.siteContent.socialLinks.facebook,
        youtube: isSafeHttpUrl(body.socialLinks?.youtube)
          ? sanitizeShortText(body.socialLinks.youtube, 240)
          : db.siteContent.socialLinks.youtube,
        instagram: isSafeHttpUrl(body.socialLinks?.instagram)
          ? sanitizeShortText(body.socialLinks.instagram, 240)
          : db.siteContent.socialLinks.instagram,
        twitter: isSafeHttpUrl(body.socialLinks?.twitter)
          ? sanitizeShortText(body.socialLinks.twitter, 240)
          : db.siteContent.socialLinks.twitter,
        linkedin: isSafeHttpUrl(body.socialLinks?.linkedin)
          ? sanitizeShortText(body.socialLinks.linkedin, 240)
          : db.siteContent.socialLinks.linkedin,
      },
    };
    saveDb();
    res.json({ siteContent: db.siteContent });
  });

  app.patch('/api/admin/settings', requireAdmin, (req, res) => {
    const db = getDb();
    const body = req.body || {};
    db.siteSettings = {
      ...db.siteSettings,
      ...(typeof body.maintenanceMode === 'boolean' ? { maintenanceMode: body.maintenanceMode } : {}),
      ...(typeof body.registrationOpen === 'boolean' ? { registrationOpen: body.registrationOpen } : {}),
      ...(typeof body.enableAds === 'boolean' ? { enableAds: body.enableAds } : {}),
      ...(body.defaultLang === 'en' || body.defaultLang === 'as' ? { defaultLang: body.defaultLang } : {}),
      ...(typeof body.googleMapsQuery === 'string'
        ? { googleMapsQuery: sanitizeShortText(body.googleMapsQuery, 200) }
        : {}),
      ...(typeof body.primaryDomain === 'string' ? { primaryDomain: sanitizeShortText(body.primaryDomain, 100) } : {}),
    };
    saveDb();
    res.json({ siteSettings: db.siteSettings });
  });

  // Frontend middleware / static serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const templateHtml = fs.existsSync(path.join(distDir, 'index.html'))
      ? fs.readFileSync(path.join(distDir, 'index.html'), 'utf8')
      : '';

    const escapeHtml = (str: string) =>
      str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    app.use(express.static(distDir, { index: false }));
    app.get('*', (req, res) => {
      if (!templateHtml) {
        res.sendFile(path.join(distDir, 'index.html'));
        return;
      }

      const cleanPath = req.path === '/' ? '/' : req.path.replace(/\/+$/, '');
      const db = getDb();
      const domain = db.siteSettings.primaryDomain || 'blumoonckenterprise.org';
      const canonicalUrl = `https://${domain}${cleanPath === '/' ? '/' : cleanPath}`;

      let pageTitle = 'BLUEMOON CK ENTERPRISES – Your Digital World, All in One Place';
      let pageDesc =
        'Access 100 free online AI, Image, PDF, Text, Developer, Calculator, SEO, Social Media, Business & Utility tools at BLUEMOON CK ENTERPRISES.';
      let pageSummary =
        'BLUEMOON CK ENTERPRISES offers 100+ free bilingual (English & Assamese) digital utilities across AI, Image, PDF, Text, Developer, Calculator, SEO, Social Media, Business, and File tools.';

      if (cleanPath.startsWith('/tool/')) {
        const slug = cleanPath.replace('/tool/', '');
        const tool = TOOLS.find((t) => t.slug === slug);
        if (tool) {
          pageTitle = `${tool.nameEn} – BLUEMOON CK ENTERPRISES`;
          pageDesc = tool.descEn;
          pageSummary = `${tool.nameEn}: ${tool.descEn} Free online tool in English and Assamese.`;
        }
      } else if (cleanPath.startsWith('/category/')) {
        const slug = cleanPath.replace('/category/', '');
        const cat = CATEGORIES.find((c) => c.slug === slug);
        if (cat) {
          pageTitle = `${cat.nameEn} – BLUEMOON CK ENTERPRISES`;
          pageDesc = cat.descEn;
          pageSummary = `${cat.nameEn}: ${cat.descEn}`;
        }
      } else if (cleanPath === '/tools') {
        pageTitle = 'All 100 Digital & AI Tools – BLUEMOON CK ENTERPRISES';
      } else if (cleanPath === '/categories') {
        pageTitle = '10 Tool Categories & 100 Subcategories – BLUEMOON CK ENTERPRISES';
      } else if (cleanPath === '/about') {
        pageTitle = 'About Us – BLUEMOON CK ENTERPRISES (Hojai, Assam)';
        pageDesc = 'Learn about BLUEMOON CK ENTERPRISES in Hojai, Assam, India – creator of 100 free bilingual digital tools.';
      } else if (cleanPath === '/contact') {
        pageTitle = 'Contact Us – BLUEMOON CK ENTERPRISES';
        pageDesc = 'Contact BLUEMOON CK ENTERPRISES (blumoonckenterprise@gmail.com) in Hojai, Assam 782428, India.';
      } else if (cleanPath === '/privacy-policy') {
        pageTitle = 'Privacy Policy – BLUEMOON CK ENTERPRISES';
        pageDesc = 'Privacy Policy, Google AdSense advertising cookies, and data protection practices for blumoonckenterprise.org.';
        pageSummary = 'Read our Privacy Policy including local-first processing, Google AdSense advertising cookie disclosures, opt-out links, and contact details.';
      } else if (cleanPath === '/terms-and-conditions') {
        pageTitle = 'Terms & Conditions – BLUEMOON CK ENTERPRISES';
        pageDesc = 'Terms and Conditions for using BLUEMOON CK ENTERPRISES online tools and services.';
      } else if (cleanPath === '/disclaimer') {
        pageTitle = 'Disclaimer & Affiliate Disclosure – BLUEMOON CK ENTERPRISES';
        pageDesc = 'Tool disclaimers and Amazon Associates affiliate marketing disclosures for blumoonckenterprise.org.';
      } else if (cleanPath === '/cookie-policy') {
        pageTitle = 'Cookie Policy – BLUEMOON CK ENTERPRISES';
        pageDesc = 'Cookie usage, local storage, and Google AdSense ad-personalization management policy.';
      } else if (cleanPath === '/refund-policy') {
        pageTitle = 'Refund Policy – BLUEMOON CK ENTERPRISES';
        pageDesc = 'Free platform access and custom enterprise service refund terms for BLUEMOON CK ENTERPRISES.';
      } else if (cleanPath === '/faq') {
        pageTitle = 'FAQ – BLUEMOON CK ENTERPRISES';
      } else if (cleanPath === '/help') {
        pageTitle = 'Help Center – BLUEMOON CK ENTERPRISES';
      }

      const safeTitle = escapeHtml(pageTitle);
      const safeDesc = escapeHtml(pageDesc);
      const safeCanon = escapeHtml(canonicalUrl);
      const safeSummary = escapeHtml(pageSummary);

      const html = templateHtml
        .replace(/<title>[^<]*<\/title>/, `<title>${safeTitle}</title>`)
        .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/, `<meta name="description" content="${safeDesc}" />`)
        .replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${safeTitle}" />`)
        .replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${safeDesc}" />`)
        .replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${safeCanon}" />`)
        .replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${safeCanon}" />`)
        .replace(
          /<noscript>[\s\S]*?<\/noscript>/,
          `<noscript><main style="max-width:960px;margin:2rem auto;padding:1rem;font-family:sans-serif;line-height:1.6;"><h1>${safeTitle}</h1><p>${safeSummary}</p><nav><a href="/">Home</a> · <a href="/tools">All 100 Tools</a> · <a href="/categories">Categories</a> · <a href="/about">About Us</a> · <a href="/contact">Contact Us</a> · <a href="/privacy-policy">Privacy Policy</a> · <a href="/terms-and-conditions">Terms</a> · <a href="/disclaimer">Disclaimer</a> · <a href="/cookie-policy">Cookie Policy</a></nav></main></noscript>`
        );

      res.type('text/html').send(html);
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`BLUEMOON CK ENTERPRISES running on http://0.0.0.0:${port}`);
  });
}

startServer();
