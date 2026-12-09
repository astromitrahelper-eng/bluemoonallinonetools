import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Plus, Shield, Trash2 } from 'lucide-react';
import { AdItem, SiteContentData, SiteSettingsData, useApp, UserProfile } from '../context/AppContext';
import type { AffiliatePartnerItem } from '../data/affiliates';

interface ContactMsg {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'replied';
  createdAt: string;
}

interface AdminOverview {
  stats: {
    totalUsers: number;
    totalTools: number;
    totalCategories: number;
    totalRuns: number;
    totalMessages: number;
    unreadMessages: number;
  };
  usageCounters: {
    totalRuns: number;
    perTool: Record<string, number>;
    dailyRuns: Record<string, number>;
  };
  users: UserProfile[];
  messages: ContactMsg[];
  ads: AdItem[];
  affiliates?: AffiliatePartnerItem[];
  toolOverrides: Record<string, { slug: string; nameEn?: string; nameAs?: string; descEn?: string; enabled?: boolean; isCustom?: boolean }>;
  siteContent: SiteContentData;
  siteSettings: SiteSettingsData;
}

export function AdminPage() {
  const { user, token, setAuthSession, tools, categories, refreshBootstrap } = useApp();

  const [needsClaim, setNeedsClaim] = useState(false);
  const [hasEnvPasscode, setHasEnvPasscode] = useState(false);
  const [statusChecked, setStatusChecked] = useState(false);

  const [adminEmail, setAdminEmail] = useState('blumoonckenterprise@gmail.com');
  const [adminPassword, setAdminPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<'overview' | 'tools' | 'categories' | 'users' | 'messages' | 'ads' | 'affiliates' | 'content' | 'settings'>('overview');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);

  // Add New Tool form
  const [newToolName, setNewToolName] = useState('');
  const [newToolNameAs, setNewToolNameAs] = useState('');
  const [newToolCat, setNewToolCat] = useState('ai-tools');
  const [newToolDesc, setNewToolDesc] = useState('');
  const [newToolPrompt, setNewToolPrompt] = useState('');

  // Edit tool inline
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [editNameEn, setEditNameEn] = useState('');
  const [editDescEn, setEditDescEn] = useState('');

  // Edit category inline
  const [editCatId, setEditCatId] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatDesc, setEditCatDesc] = useState('');

  // Add Ad form
  const [adTitle, setAdTitle] = useState('');
  const [adDesc, setAdDesc] = useState('');
  const [adPlacement, setAdPlacement] = useState<'home-top' | 'tool-sidebar' | 'footer-banner'>('home-top');
  const [adUrl, setAdUrl] = useState('/tools');
  const [adCta, setAdCta] = useState('Explore Now');

  // Add Affiliate Link form
  const [affTitleEn, setAffTitleEn] = useState('');
  const [affTitleAs, setAffTitleAs] = useState('');
  const [affStore, setAffStore] = useState('Amazon India');
  const [affCategoryTag, setAffCategoryTag] = useState('Shop Gear');
  const [affDescEn, setAffDescEn] = useState('');
  const [affPriceNote, setAffPriceNote] = useState('');
  const [affImageUrl, setAffImageUrl] = useState('');
  const [affUrl, setAffUrl] = useState('');
  const [affCta, setAffCta] = useState('Check Price');
  const [affPlacement, setAffPlacement] = useState<'all' | 'business' | 'pdf-image' | 'home'>('all');

  // Content & Settings drafts
  const [contentDraft, setContentDraft] = useState<SiteContentData | null>(null);
  const [settingsDraft, setSettingsDraft] = useState<SiteSettingsData | null>(null);

  useEffect(() => {
    fetch('/api/admin/status')
      .then((r) => r.json())
      .then((d) => {
        setNeedsClaim(Boolean(d.needsClaim));
        setHasEnvPasscode(Boolean(d.hasEnvPasscode));
        setStatusChecked(true);
      })
      .catch(() => setStatusChecked(true));
  }, []);

  const fetchOverview = useCallback(async () => {
    if (!token || user?.role !== 'admin') return;
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as AdminOverview;
      setOverview(data);
      setContentDraft(data.siteContent);
      setSettingsDraft(data.siteSettings);
    } catch {
      // ignore
    }
  }, [token, user]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (adminPassword.length < 8) return setAuthError('Password must be at least 8 characters.');
    if (adminPassword !== confirmPassword) return setAuthError('Passwords do not match.');
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Claim failed.');
      setNeedsClaim(false);
      setAuthSession(data.token, data.user);
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Unable to claim admin access.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: adminEmail, password: adminPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid administrator credentials.');
      setAuthSession(data.token, data.user);
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const flashMsg = (m: string) => {
    setActionErr(null);
    setActionMsg(m);
    setTimeout(() => setActionMsg(null), 3000);
  };

  // Show Claim or Login screen if not authenticated as admin
  if (!user || user.role !== 'admin' || !token) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-7 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-700 text-white flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
                {needsClaim ? 'Initialize Admin Password' : 'Protected Admin Access'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {needsClaim
                  ? 'First-time setup: claim administrator access for BLUEMOON CK ENTERPRISES.'
                  : hasEnvPasscode
                  ? 'Sign in with your administrator passcode or admin account.'
                  : 'Sign in with your administrator password.'}
              </p>
            </div>
          </div>

          {!statusChecked ? (
            <p className="text-sm text-slate-500">Checking security status...</p>
          ) : needsClaim ? (
            <form onSubmit={handleClaimAdmin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Set Admin Password (8+ chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Confirm Admin Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm"
                />
              </div>
              {authError && <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300">{authError}</div>}
              <button type="submit" disabled={authLoading} className="w-full py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer">
                {authLoading ? 'Securing...' : 'Claim Admin Access'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Admin Email</label>
                <input
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Admin Password / Passcode</label>
                <input
                  type="password"
                  required
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm"
                />
              </div>
              {authError && <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300">{authError}</div>}
              <button type="submit" disabled={authLoading} className="w-full py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer">
                {authLoading ? 'Verifying...' : 'Sign In to Admin Dashboard'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const tabs: { id: typeof tab; label: string }[] = [
    { id: 'overview', label: 'Analytics' },
    { id: 'tools', label: 'Tools' },
    { id: 'categories', label: 'Categories' },
    { id: 'users', label: 'Users' },
    { id: 'messages', label: `Messages (${overview?.stats.unreadMessages || 0})` },
    { id: 'ads', label: 'Advertisements' },
    { id: 'affiliates', label: `Affiliates (${overview?.affiliates?.length || 0})` },
    { id: 'content', label: 'Website Content' },
    { id: 'settings', label: 'Settings' },
  ];

  const topUsedTools = Object.entries(overview?.usageCounters.perTool || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">Role-Based Admin Console</p>
          <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">Admin Dashboard</h1>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                tab === item.id
                  ? 'bg-blue-700 text-white'
                  : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {actionMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-3 text-sm text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4" />
          <span>{actionMsg}</span>
        </div>
      )}
      {actionErr && (
        <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-sm text-red-700 dark:text-red-300">
          {actionErr}
        </div>
      )}

      {/* TAB 1: OVERVIEW & ANALYTICS */}
      {tab === 'overview' && overview && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-5">
              <p className="text-xs text-slate-500">Total Registered Users</p>
              <p className="text-3xl font-bold mt-1">{overview.stats.totalUsers}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-5">
              <p className="text-xs text-slate-500">Active Tools</p>
              <p className="text-3xl font-bold text-blue-700 dark:text-blue-400 mt-1">{overview.stats.totalTools}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-5">
              <p className="text-xs text-slate-500">Tool Categories</p>
              <p className="text-3xl font-bold mt-1">{overview.stats.totalCategories}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-5">
              <p className="text-xs text-slate-500">Total Tool Executions</p>
              <p className="text-3xl font-bold mt-1">{overview.stats.totalRuns}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-6 space-y-4">
              <h2 className="text-base font-bold">Most Used Tools</h2>
              {topUsedTools.length === 0 ? (
                <p className="text-sm text-slate-500">Usage analytics will appear as tools are executed.</p>
              ) : (
                <div className="space-y-2 tabular-nums text-sm">
                  {topUsedTools.map(([slug, count]) => (
                    <div key={slug} className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                      <span className="font-mono text-xs">{slug}</span>
                      <span className="font-bold">{count} runs</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-6 space-y-4">
              <h2 className="text-base font-bold">Recent Contact Inquiries ({overview.stats.totalMessages})</h2>
              {overview.messages.length === 0 ? (
                <p className="text-sm text-slate-500">No contact messages yet.</p>
              ) : (
                <div className="space-y-3 text-sm">
                  {overview.messages.slice(0, 4).map((m) => (
                    <div key={m.id} className="py-2 border-b border-slate-100 dark:border-slate-800">
                      <p className="font-semibold">{m.subject}</p>
                      <p className="text-xs text-slate-500">{m.name} ({m.email}) · {m.status}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MANAGE TOOLS */}
      {tab === 'tools' && (
        <div className="space-y-8">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch('/api/admin/tools', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                  nameEn: newToolName,
                  nameAs: newToolNameAs || newToolName,
                  categoryId: newToolCat,
                  descEn: newToolDesc,
                  customPrompt: newToolPrompt,
                }),
              });
              const data = await res.json();
              if (!res.ok) return setActionErr(data.error || 'Could not add tool.');
              setNewToolName('');
              setNewToolNameAs('');
              setNewToolDesc('');
              setNewToolPrompt('');
              await refreshBootstrap();
              await fetchOverview();
              flashMsg('New custom AI tool added.');
            }}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-6 space-y-4"
          >
            <h2 className="text-lg font-bold">Add New Tool</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Tool Name (English)</label>
                <input type="text" required value={newToolName} onChange={(e) => setNewToolName(e.target.value)} placeholder="e.g. AI Resume Reviewer" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Tool Name (Assamese)</label>
                <input type="text" value={newToolNameAs} onChange={(e) => setNewToolNameAs(e.target.value)} placeholder="অসমীয়া নাম" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Category</label>
                <select value={newToolCat} onChange={(e) => setNewToolCat(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm">
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.number}. {c.nameEn}</option>)}
                </select>
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold mb-1">Description</label>
                <input type="text" required value={newToolDesc} onChange={(e) => setNewToolDesc(e.target.value)} placeholder="Short tool description..." className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold mb-1">AI System Instruction (for custom tool)</label>
                <input type="text" value={newToolPrompt} onChange={(e) => setNewToolPrompt(e.target.value)} placeholder="e.g. Review the provided resume and suggest improvements..." className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
              </div>
            </div>
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer">
              <Plus className="w-4 h-4" /> Add Tool
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2.5 text-left">#</th>
                  <th className="px-4 py-2.5 text-left">Tool Name</th>
                  <th className="px-4 py-2.5 text-left">Category</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {tools.map((tl) => (
                  <tr key={tl.slug}>
                    <td className="px-4 py-2.5 font-mono tabular-nums">{tl.id}</td>
                    <td className="px-4 py-2.5">
                      {editingSlug === tl.slug ? (
                        <div className="space-y-1.5">
                          <input type="text" value={editNameEn} onChange={(e) => setEditNameEn(e.target.value)} className="w-full rounded border border-slate-300 dark:border-slate-700 px-2 py-1 text-xs" />
                          <input type="text" value={editDescEn} onChange={(e) => setEditDescEn(e.target.value)} className="w-full rounded border border-slate-300 dark:border-slate-700 px-2 py-1 text-xs" />
                        </div>
                      ) : (
                        <div>
                          <p className="font-semibold">{tl.nameEn}</p>
                          <p className="text-xs text-slate-500 line-clamp-1">{tl.descEn}</p>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-xs">{tl.categoryId}</td>
                    <td className="px-4 py-2.5 text-right space-x-2 whitespace-nowrap">
                      {editingSlug === tl.slug ? (
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/admin/tools/${tl.slug}`, {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                              body: JSON.stringify({ nameEn: editNameEn, descEn: editDescEn }),
                            });
                            setEditingSlug(null);
                            await refreshBootstrap();
                            flashMsg('Tool updated.');
                          }}
                          className="text-xs font-semibold text-emerald-600 cursor-pointer"
                        >
                          Save
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSlug(tl.slug);
                            setEditNameEn(tl.nameEn);
                            setEditDescEn(tl.descEn);
                          }}
                          className="text-xs font-semibold text-blue-700 dark:text-blue-400 cursor-pointer"
                        >
                          Edit
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/tools/${tl.slug}`, {
                            method: 'DELETE',
                            headers: { Authorization: `Bearer ${token}` },
                          });
                          await refreshBootstrap();
                          await fetchOverview();
                          flashMsg('Tool removed/disabled.');
                        }}
                        className="text-xs font-semibold text-red-600 cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: CATEGORIES */}
      {tab === 'categories' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] divide-y divide-slate-200 dark:divide-slate-800">
          {categories.map((cat) => (
            <div key={cat.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              {editCatId === cat.id ? (
                <div className="flex-1 space-y-2">
                  <input type="text" value={editCatName} onChange={(e) => setEditCatName(e.target.value)} className="w-full rounded border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-sm" />
                  <input type="text" value={editCatDesc} onChange={(e) => setEditCatDesc(e.target.value)} className="w-full rounded border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs" />
                </div>
              ) : (
                <div>
                  <p className="font-bold text-sm">{cat.number}. {cat.nameEn} · {cat.nameAs}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{cat.descEn}</p>
                </div>
              )}
              <div>
                {editCatId === cat.id ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/categories/${cat.id}`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                        body: JSON.stringify({ nameEn: editCatName, descEn: editCatDesc }),
                      });
                      setEditCatId(null);
                      await refreshBootstrap();
                      flashMsg('Category updated.');
                    }}
                    className="px-3 py-1.5 rounded bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Save
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditCatId(cat.id);
                      setEditCatName(cat.nameEn);
                      setEditCatDesc(cat.descEn);
                    }}
                    className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    Edit Category
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: USERS */}
      {tab === 'users' && overview && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] overflow-x-auto">
          {overview.users.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">No registered users yet.</p>
          ) : (
            <table className="w-full text-xs sm:text-sm">
              <thead className="bg-slate-100 dark:bg-slate-900">
                <tr>
                  <th className="px-4 py-2.5 text-left">Name</th>
                  <th className="px-4 py-2.5 text-left">Email</th>
                  <th className="px-4 py-2.5 text-left">Role</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {overview.users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-2.5 font-semibold">{u.name}</td>
                    <td className="px-4 py-2.5">{u.email}</td>
                    <td className="px-4 py-2.5">
                      <select
                        value={u.role}
                        onChange={async (e) => {
                          await fetch(`/api/admin/users/${u.id}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                            body: JSON.stringify({ role: e.target.value }),
                          });
                          await fetchOverview();
                          flashMsg('User role updated.');
                        }}
                        className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs"
                      >
                        <option value="user">user</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/users/${u.id}`, {
                            method: 'DELETE',
                            headers: { Authorization: `Bearer ${token}` },
                          });
                          await fetchOverview();
                          flashMsg('User deleted.');
                        }}
                        className="text-red-600 text-xs font-semibold cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* TAB 5: MESSAGES */}
      {tab === 'messages' && overview && (
        <div className="space-y-4">
          {overview.messages.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-8 text-center text-sm text-slate-500">
              No contact messages received yet.
            </div>
          ) : (
            overview.messages.map((m) => (
              <div key={m.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold">{m.subject}</h3>
                    <p className="text-xs text-slate-500">{m.name} · {m.email} · {new Date(m.createdAt).toLocaleString()}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={m.status}
                      onChange={async (e) => {
                        await fetch(`/api/admin/messages/${m.id}`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                          body: JSON.stringify({ status: e.target.value }),
                        });
                        await fetchOverview();
                        flashMsg('Message status updated.');
                      }}
                      className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs"
                    >
                      <option value="new">New</option>
                      <option value="read">Read</option>
                      <option value="replied">Replied</option>
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/admin/messages/${m.id}`, {
                          method: 'DELETE',
                          headers: { Authorization: `Bearer ${token}` },
                        });
                        await fetchOverview();
                      }}
                      className="text-red-600 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 pt-1">{m.message}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 6: ADVERTISEMENTS */}
      {tab === 'ads' && overview && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch('/api/admin/ads', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ title: adTitle, description: adDesc, placement: adPlacement, targetUrl: adUrl, ctaText: adCta, active: true }),
              });
              const data = await res.json();
              if (!res.ok) return setActionErr(data.error || 'Could not add ad.');
              setAdTitle('');
              setAdDesc('');
              await refreshBootstrap();
              await fetchOverview();
              flashMsg('Advertisement created.');
            }}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-6 space-y-4"
          >
            <h2 className="text-lg font-bold">Create Advertisement Banner</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input type="text" required value={adTitle} onChange={(e) => setAdTitle(e.target.value)} placeholder="Ad Title" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
              <select value={adPlacement} onChange={(e) => setAdPlacement(e.target.value as typeof adPlacement)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm">
                <option value="home-top">Homepage Top</option>
                <option value="tool-sidebar">Tool Sidebar</option>
                <option value="footer-banner">Footer Banner</option>
              </select>
              <input type="text" value={adDesc} onChange={(e) => setAdDesc(e.target.value)} placeholder="Short description" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
              <div className="grid grid-cols-2 gap-2">
                <input type="text" required value={adUrl} onChange={(e) => setAdUrl(e.target.value)} placeholder="Target URL (/tools)" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
                <input type="text" value={adCta} onChange={(e) => setAdCta(e.target.value)} placeholder="CTA Button" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
              </div>
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer">Save Advertisement</button>
          </form>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] divide-y divide-slate-200 dark:divide-slate-800">
            {overview.ads.map((ad) => (
              <div key={ad.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-bold text-sm">{ad.title} · <span className="font-mono text-xs text-blue-700 dark:text-blue-400">{ad.placement}</span></p>
                  <p className="text-xs text-slate-500">{ad.description} · Clicks: {ad.clicks}</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/ads/${ad.id}`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                        body: JSON.stringify({ active: !ad.active }),
                      });
                      await refreshBootstrap();
                      await fetchOverview();
                    }}
                    className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${ad.active ? 'bg-emerald-600 text-white' : 'border border-slate-300 dark:border-slate-700'}`}
                  >
                    {ad.active ? 'Active' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/ads/${ad.id}`, {
                        method: 'DELETE',
                        headers: { Authorization: `Bearer ${token}` },
                      });
                      await refreshBootstrap();
                      await fetchOverview();
                    }}
                    className="text-red-600 text-xs font-semibold cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6B: AFFILIATE LINKS & PARTNERS */}
      {tab === 'affiliates' && overview && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch('/api/admin/affiliates', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                  titleEn: affTitleEn,
                  titleAs: affTitleAs || affTitleEn,
                  storeName: affStore,
                  categoryTag: affCategoryTag,
                  descriptionEn: affDescEn,
                  priceNote: affPriceNote,
                  imageUrl: affImageUrl,
                  affiliateUrl: affUrl,
                  ctaText: affCta,
                  placement: affPlacement,
                  active: true,
                }),
              });
              const data = await res.json();
              if (!res.ok) return setActionErr(data.error || 'Could not save affiliate link.');
              setAffTitleEn('');
              setAffTitleAs('');
              setAffDescEn('');
              setAffPriceNote('');
              setAffImageUrl('');
              setAffUrl('');
              await refreshBootstrap();
              await fetchOverview();
              flashMsg('Affiliate partner link added.');
            }}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-6 space-y-4"
          >
            <div>
              <h2 className="text-lg font-bold">Add Recommended Shop Gear / Affiliate Link</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                All links automatically include rel=&quot;sponsored noopener noreferrer&quot; and affiliate disclosure for AdSense &amp; SEO compliance.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <input type="text" required value={affTitleEn} onChange={(e) => setAffTitleEn(e.target.value)} placeholder="Product / Partner Title (English)" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
              <input type="text" value={affTitleAs} onChange={(e) => setAffTitleAs(e.target.value)} placeholder="Product Title (Assamese, optional)" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
              <input type="text" value={affStore} onChange={(e) => setAffStore(e.target.value)} placeholder="Store Name (e.g. Amazon India)" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
              <input type="text" value={affCategoryTag} onChange={(e) => setAffCategoryTag(e.target.value)} placeholder="Tag (e.g. Thermal Printer, Hosting)" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
              <input type="text" value={affPriceNote} onChange={(e) => setAffPriceNote(e.target.value)} placeholder="Price / Offer note (e.g. ~₹2,499)" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
              <select value={affPlacement} onChange={(e) => setAffPlacement(e.target.value as typeof affPlacement)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm">
                <option value="all">Home + Relevant Tools</option>
                <option value="home">Home Page Only</option>
                <option value="business">Business &amp; Billing Tools</option>
                <option value="pdf-image">PDF &amp; Image Tools</option>
              </select>
              <input type="url" required value={affUrl} onChange={(e) => setAffUrl(e.target.value)} placeholder="Full Affiliate URL (https://...)" className="sm:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
              <input type="text" value={affCta} onChange={(e) => setAffCta(e.target.value)} placeholder="Button Label (Check Price)" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
              <input type="text" value={affImageUrl} onChange={(e) => setAffImageUrl(e.target.value)} placeholder="Product Image URL (optional)" className="sm:col-span-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
              <input type="text" value={affDescEn} onChange={(e) => setAffDescEn(e.target.value)} placeholder="Short helpful description (e.g. Prints 3-inch GST shop bills fast)" className="sm:col-span-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer">
              Save Affiliate Link
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] divide-y divide-slate-200 dark:divide-slate-800">
            {(!overview.affiliates || overview.affiliates.length === 0) ? (
              <div className="p-6 text-sm text-slate-500">
                No dynamic affiliate links saved yet. Add links above or share them in chat to include in your codebase.
              </div>
            ) : (
              overview.affiliates.map((item) => (
                <div key={item.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-sm truncate">
                      {item.titleEn} · <span className="font-mono text-xs text-blue-700 dark:text-blue-400">{item.storeName}</span>
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {item.categoryTag} · {item.placement} · Clicks: {item.clicks} · {item.affiliateUrl}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/admin/affiliates/${item.id}`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                          body: JSON.stringify({ active: !item.active }),
                        });
                        await refreshBootstrap();
                        await fetchOverview();
                      }}
                      className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${item.active ? 'bg-emerald-600 text-white' : 'border border-slate-300 dark:border-slate-700'}`}
                    >
                      {item.active ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/admin/affiliates/${item.id}`, {
                          method: 'DELETE',
                          headers: { Authorization: `Bearer ${token}` },
                        });
                        await refreshBootstrap();
                        await fetchOverview();
                      }}
                      className="text-red-600 text-xs font-semibold cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 7: WEBSITE CONTENT */}
      {tab === 'content' && contentDraft && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await fetch('/api/admin/content', {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify(contentDraft),
            });
            await refreshBootstrap();
            flashMsg('Website content updated.');
          }}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-6 space-y-4"
        >
          <h2 className="text-lg font-bold">Manage Website Content & Social Links</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Hero Headline (English)</label>
              <input type="text" value={contentDraft.heroTitleEn} onChange={(e) => setContentDraft({ ...contentDraft, heroTitleEn: e.target.value })} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Hero Headline (Assamese)</label>
              <input type="text" value={contentDraft.heroTitleAs} onChange={(e) => setContentDraft({ ...contentDraft, heroTitleAs: e.target.value })} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Top Announcement (English, optional)</label>
              <input type="text" value={contentDraft.announcementEn} onChange={(e) => setContentDraft({ ...contentDraft, announcementEn: e.target.value })} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Top Announcement (Assamese, optional)</label>
              <input type="text" value={contentDraft.announcementAs} onChange={(e) => setContentDraft({ ...contentDraft, announcementAs: e.target.value })} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">About Us Story (English)</label>
              <textarea rows={3} value={contentDraft.aboutStoryEn} onChange={(e) => setContentDraft({ ...contentDraft, aboutStoryEn: e.target.value })} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Facebook URL</label>
              <input type="url" value={contentDraft.socialLinks.facebook} onChange={(e) => setContentDraft({ ...contentDraft, socialLinks: { ...contentDraft.socialLinks, facebook: e.target.value } })} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">YouTube URL</label>
              <input type="url" value={contentDraft.socialLinks.youtube} onChange={(e) => setContentDraft({ ...contentDraft, socialLinks: { ...contentDraft.socialLinks, youtube: e.target.value } })} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
          </div>
          <button type="submit" className="px-5 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer">
            Save Website Content
          </button>
        </form>
      )}

      {/* TAB 8: WEBSITE SETTINGS */}
      {tab === 'settings' && settingsDraft && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await fetch('/api/admin/settings', {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify(settingsDraft),
            });
            await refreshBootstrap();
            flashMsg('Website settings saved.');
          }}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-6 space-y-4"
        >
          <h2 className="text-lg font-bold">Website Settings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Primary Domain</label>
              <input type="text" value={settingsDraft.primaryDomain} onChange={(e) => setSettingsDraft({ ...settingsDraft, primaryDomain: e.target.value })} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Google Maps Location Query</label>
              <input type="text" value={settingsDraft.googleMapsQuery} onChange={(e) => setSettingsDraft({ ...settingsDraft, googleMapsQuery: e.target.value })} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={settingsDraft.registrationOpen} onChange={(e) => setSettingsDraft({ ...settingsDraft, registrationOpen: e.target.checked })} />
              <span>Allow new user registrations</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={settingsDraft.enableAds} onChange={(e) => setSettingsDraft({ ...settingsDraft, enableAds: e.target.checked })} />
              <span>Enable advertisement placements</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={settingsDraft.maintenanceMode} onChange={(e) => setSettingsDraft({ ...settingsDraft, maintenanceMode: e.target.checked })} />
              <span>Maintenance mode</span>
            </label>
          </div>
          <button type="submit" className="px-5 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer">
            Save Settings
          </button>
        </form>
      )}
    </div>
  );
}
