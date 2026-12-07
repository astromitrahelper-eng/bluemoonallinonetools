import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Heart, History, Trash2, User as UserIcon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { updateFirebaseUserProfile } from '../firebase';

export function UserDashboardPage() {
  const { lang, t, user, favorites, history, tools, navigate } = useApp();
  const favTools = tools.filter((item) => favorites.includes(item.slug));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
            {user ? `Welcome, ${user.name}` : t.nav.dashboard}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {user
              ? `${user.email} · ${user.location || 'Assam, India'}`
              : 'Sign in to sync your favorite tools and usage history across devices.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {user ? (
            <button type="button" onClick={() => navigate('/profile')} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">
              {t.nav.profile}
            </button>
          ) : (
            <button type="button" onClick={() => navigate('/login')} className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer">
              {t.nav.signIn}
            </button>
          )}
          <button type="button" onClick={() => navigate('/tools')} className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer">
            {t.nav.allTools}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-5">
          <p className="text-xs text-slate-500">Saved Favorites</p>
          <p className="text-3xl font-bold text-blue-700 dark:text-blue-400 mt-1">{favTools.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-5">
          <p className="text-xs text-slate-500">Recent Tool Runs</p>
          <p className="text-3xl font-bold text-slate-900 dark:text-white mt-1">{history.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-5">
          <p className="text-xs text-slate-500">Available Tools</p>
          <p className="text-3xl font-bold text-slate-900 dark:text-white mt-1">{tools.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">{t.nav.favorites}</h2>
            <button type="button" onClick={() => navigate('/favorites')} className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer">
              View All →
            </button>
          </div>
          {favTools.length === 0 ? (
            <p className="text-sm text-slate-500">No favorite tools saved yet. Open any tool and click Save Favorite.</p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {favTools.slice(0, 6).map((item) => (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => navigate(`/tool/${item.slug}`)}
                  className="w-full text-left py-3 flex items-center justify-between text-sm font-medium hover:text-blue-700 cursor-pointer"
                >
                  <span>{item.id}. {lang === 'as' ? item.nameAs : item.nameEn}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">{t.nav.recent}</h2>
            <button type="button" onClick={() => navigate('/recent')} className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer">
              View History →
            </button>
          </div>
          {history.length === 0 ? (
            <p className="text-sm text-slate-500">No recent activity yet. Run any tool to see your history here.</p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {history.slice(0, 6).map((h) => {
                const tool = tools.find((x) => x.slug === h.toolSlug);
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => navigate(`/tool/${h.toolSlug}`)}
                    className="w-full text-left py-3 flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-semibold">{tool ? (lang === 'as' ? tool.nameAs : tool.nameEn) : h.toolSlug}</p>
                      <p className="text-xs text-slate-500">{h.summary}</p>
                    </div>
                    <span className="text-xs font-mono text-slate-400 shrink-0">{new Date(h.createdAt).toLocaleDateString()}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function UserProfilePage() {
  const { user, token, firebaseUid, updateUserLocal, setLang, navigate, logout } = useApp();
  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [location, setLocation] = useState(user?.location || '');
  const [preferredLang, setPreferredLang] = useState<'en' | 'as'>(user?.preferredLang || 'en');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <UserIcon className="w-10 h-10 mx-auto text-blue-700" />
        <h1 className="text-2xl font-bold">Sign in to view your Profile</h1>
        <button type="button" onClick={() => navigate('/login')} className="px-5 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer">
          Sign In
        </button>
      </div>
    );
  }

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    if (firebaseUid) {
      try {
        await updateFirebaseUserProfile(firebaseUid, { name, bio, location, preferredLang });
        updateUserLocal({ ...user, name: name.trim().slice(0, 100) || user.name, bio: bio.trim().slice(0, 300), location: location.trim().slice(0, 100), preferredLang });
        setLang(preferredLang);
        setMsg('Profile synced to Firebase.');
      } catch {
        setErr('Could not update Firebase profile.');
      }
      return;
    }
    const res = await fetch('/api/auth/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name, bio, location, preferredLang }),
    });
    const data = await res.json();
    if (!res.ok) return setErr(data.error || 'Could not update profile.');
    updateUserLocal(data.user);
    setMsg('Profile updated.');
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) return setErr(data.error || 'Could not change password.');
    setCurrentPassword('');
    setNewPassword('');
    setMsg('Password updated successfully.');
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="font-display text-3xl font-extrabold">User Profile</h1>
          <p className="text-sm text-slate-500 mt-1">{user.email} · Role: {user.role}</p>
        </div>
        <button type="button" onClick={() => { logout(); navigate('/'); }} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">
          Sign Out
        </button>
      </div>

      {msg && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-3 text-sm text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4" />
          <span>{msg}</span>
        </div>
      )}
      {err && <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-sm text-red-700 dark:text-red-300">{err}</div>}

      <form onSubmit={saveProfile} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-6 space-y-4">
        <h2 className="text-lg font-bold">Profile Details</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Full Name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Location</label>
            <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Bio</label>
          <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Preferred Language</label>
          <select value={preferredLang} onChange={(e) => setPreferredLang(e.target.value as 'en' | 'as')} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm">
            <option value="en">English</option>
            <option value="as">Assamese (অসমীয়া)</option>
          </select>
        </div>
        <button type="submit" className="px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer">
          Save Profile
        </button>
      </form>

      {user.authProvider !== 'google' && user.id !== 'env-admin' && user.id !== 'claimed-admin' && (
        <form onSubmit={changePassword} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-6 space-y-4">
          <h2 className="text-lg font-bold">Change Password</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Current Password</label>
              <input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">New Password (8+ chars)</label>
              <input type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
          </div>
          <button type="submit" className="px-5 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-sm font-semibold cursor-pointer">
            Update Password
          </button>
        </form>
      )}
    </div>
  );
}

export function FavoritesPage() {
  const { lang, t, favorites, tools, toggleFavorite, navigate } = useApp();
  const favTools = tools.filter((item) => favorites.includes(item.slug));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="font-display text-3xl font-extrabold">{t.nav.favorites}</h1>
          <p className="text-sm text-slate-500 mt-1">{favTools.length} saved tools</p>
        </div>
        <button type="button" onClick={() => navigate('/tools')} className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer">
          Browse All Tools
        </button>
      </div>

      {favTools.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-12 text-center space-y-3">
          <Heart className="w-8 h-8 mx-auto text-slate-400" />
          <p className="text-sm text-slate-600 dark:text-slate-400">You have not saved any favorite tools yet.</p>
          <button type="button" onClick={() => navigate('/tools')} className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer">
            Explore Tools
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {favTools.map((tool) => (
            <div key={tool.slug} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-5 flex flex-col justify-between gap-4">
              <div>
                <h2 className="text-base font-bold">{tool.id}. {lang === 'as' ? tool.nameAs : tool.nameEn}</h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{lang === 'as' ? tool.descAs : tool.descEn}</p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <button type="button" onClick={() => navigate(`/tool/${tool.slug}`)} className="text-xs font-semibold text-blue-700 dark:text-blue-400 cursor-pointer">
                  Open Tool →
                </button>
                <button type="button" onClick={() => toggleFavorite(tool.slug)} className="text-xs text-red-600 hover:underline cursor-pointer">
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function RecentToolsPage() {
  const { lang, t, history, clearHistory, tools, navigate } = useApp();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="font-display text-3xl font-extrabold">{t.nav.recent}</h1>
          <p className="text-sm text-slate-500 mt-1">Recent tool usage activity</p>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={clearHistory}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-red-600 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear History
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] p-12 text-center space-y-3">
          <History className="w-8 h-8 mx-auto text-slate-400" />
          <p className="text-sm text-slate-600 dark:text-slate-400">No tool history recorded yet.</p>
          <button type="button" onClick={() => navigate('/tools')} className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer">
            Start Using Tools
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] divide-y divide-slate-200 dark:divide-slate-800">
          {history.map((item) => {
            const tool = tools.find((x) => x.slug === item.toolSlug);
            return (
              <div key={item.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <button type="button" onClick={() => navigate(`/tool/${item.toolSlug}`)} className="text-sm font-bold text-slate-900 dark:text-white hover:text-blue-700 cursor-pointer">
                    {tool ? `${tool.id}. ${lang === 'as' ? tool.nameAs : tool.nameEn}` : item.toolSlug}
                  </button>
                  <p className="text-xs text-slate-500 mt-0.5">{item.summary}</p>
                </div>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  {new Date(item.createdAt).toLocaleString()}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
