import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowDown,
  ArrowUp,
  Code2,
  Download,
  ExternalLink,
  Link2,
  ListMusic,
  Music,
  Pause,
  Play,
  Plus,
  QrCode,
  Repeat,
  Share2,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CopyButton, DownloadTextButton, ToolError } from '../components/ToolActions';

type StudioTab = 'player' | 'smart' | 'playlist';

interface PlaylistTrack {
  id: string;
  title: string;
  artist: string;
  url: string;
  kind: 'audio' | 'youtube' | 'spotify' | 'jiosaavn' | 'link';
}

function sanitizeHttpUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function encodePlaylistParam(tracks: PlaylistTrack[]): string {
  try {
    const compact = tracks.slice(0, 20).map((t) => ({
      t: t.title.slice(0, 80),
      a: t.artist.slice(0, 60),
      u: t.url.slice(0, 300),
      k: t.kind,
    }));
    const json = JSON.stringify(compact);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach((b) => {
      bin += String.fromCharCode(b);
    });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch {
    return '';
  }
}

function decodePlaylistParam(encoded: string): PlaylistTrack[] {
  try {
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4 === 0 ? base64 : base64 + '='.repeat(4 - (base64.length % 4));
    const bin = atob(pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item, idx) => {
        const safeUrl = sanitizeHttpUrl(String(item?.u || ''));
        if (!safeUrl) return null;
        const k = item?.k;
        const kind: PlaylistTrack['kind'] =
          k === 'audio' || k === 'youtube' || k === 'spotify' || k === 'jiosaavn' ? k : 'link';
        return {
          id: `shared-${idx}-${Date.now()}`,
          title: String(item?.t || 'Untitled Song').slice(0, 80),
          artist: String(item?.a || '').slice(0, 60),
          url: safeUrl,
          kind,
        };
      })
      .filter((x): x is PlaylistTrack => x !== null);
  } catch {
    return [];
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function SongLinkStudio() {
  const { lang, siteSettings, recordToolUse } = useApp();

  const initialParams = useMemo(() => {
    try {
      return new URLSearchParams(window.location.search);
    } catch {
      return new URLSearchParams();
    }
  }, []);

  const initialTab: StudioTab = (() => {
    const m = initialParams.get('mode');
    if (m === 'smart' || m === 'playlist' || m === 'player') return m;
    if (initialParams.get('yt') || initialParams.get('sp') || initialParams.get('js') || initialParams.get('am')) {
      return 'smart';
    }
    if (initialParams.get('pl')) return 'playlist';
    return 'player';
  })();

  const [tab, setTab] = useState<StudioTab>(initialTab);

  // --- TAB 1: Direct Audio / Song URL Player ---
  const [songTitle, setSongTitle] = useState(() => initialParams.get('title') || '');
  const [artistName, setArtistName] = useState(() => initialParams.get('artist') || '');
  const [audioUrl, setAudioUrl] = useState(() => sanitizeHttpUrl(initialParams.get('audio') || ''));
  const [localBlobUrl, setLocalBlobUrl] = useState<string>('');
  const [localFileName, setLocalFileName] = useState<string>('');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [loop, setLoop] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  // --- TAB 2: Smart Song Link & Music Bio Card ---
  const [smartTitle, setSmartTitle] = useState(() => initialParams.get('title') || '');
  const [smartArtist, setSmartArtist] = useState(() => initialParams.get('artist') || '');
  const [coverUrl, setCoverUrl] = useState(() => sanitizeHttpUrl(initialParams.get('cover') || ''));
  const [ytUrl, setYtUrl] = useState(() => sanitizeHttpUrl(initialParams.get('yt') || ''));
  const [ymUrl, setYmUrl] = useState(() => sanitizeHttpUrl(initialParams.get('ym') || ''));
  const [spUrl, setSpUrl] = useState(() => sanitizeHttpUrl(initialParams.get('sp') || ''));
  const [jsUrl, setJsUrl] = useState(() => sanitizeHttpUrl(initialParams.get('js') || ''));
  const [amUrl, setAmUrl] = useState(() => sanitizeHttpUrl(initialParams.get('am') || ''));
  const [smartAudioUrl, setSmartAudioUrl] = useState(() => sanitizeHttpUrl(initialParams.get('audio') || ''));

  // --- TAB 3: Playlist & Website Embed Builder ---
  const [playlistTitle, setPlaylistTitle] = useState(
    () => initialParams.get('ptitle') || 'My Music Playlist'
  );
  const [tracks, setTracks] = useState<PlaylistTrack[]>(() => {
    const fromUrl = initialParams.get('pl');
    if (fromUrl) {
      const decoded = decodePlaylistParam(fromUrl);
      if (decoded.length > 0) return decoded;
    }
    try {
      const saved = localStorage.getItem('bmck_song_playlist');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });
  const [newTrackTitle, setNewTrackTitle] = useState('');
  const [newTrackArtist, setNewTrackArtist] = useState('');
  const [newTrackUrl, setNewTrackUrl] = useState('');
  const [newTrackKind, setNewTrackKind] = useState<PlaylistTrack['kind']>('audio');
  const [activePlaylistAudioId, setActivePlaylistAudioId] = useState<string | null>(null);
  const playlistAudioRef = useRef<HTMLAudioElement | null>(null);

  // QR Code state
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    try {
      if (!initialParams.get('pl')) {
        localStorage.setItem('bmck_song_playlist', JSON.stringify(tracks));
      }
    } catch {
      // ignore
    }
  }, [tracks, initialParams]);

  useEffect(() => {
    return () => {
      if (localBlobUrl) {
        URL.revokeObjectURL(localBlobUrl);
      }
    };
  }, [localBlobUrl]);

  const effectiveAudioSrc = localBlobUrl || sanitizeHttpUrl(audioUrl);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.playbackRate = playbackRate;
    el.volume = muted ? 0 : volume;
    el.loop = loop;
  }, [playbackRate, volume, muted, loop]);

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el || !effectiveAudioSrc) return;
    setAudioError(null);
    try {
      if (el.paused) {
        await el.play();
        setIsPlaying(true);
        recordToolUse('song-url-link-studio', `Play: ${songTitle || 'Audio URL'}`.slice(0, 60));
      } else {
        el.pause();
        setIsPlaying(false);
      }
    } catch {
      setAudioError(
        lang === 'as'
          ? 'এই URL-ৰ পৰা অডিঅ’ পোনপটীয়াকৈ বাজিব পৰা নাই। অনুগ্ৰহ কৰি প্ৰত্যক্ষ .mp3 / .m4a / .ogg / .wav লিংক ব্যৱহাৰ কৰক।'
          : 'Unable to play this URL directly. Make sure it is a direct .mp3, .m4a, .ogg, or .wav audio URL with public CORS access.'
      );
      setIsPlaying(false);
    }
  };

  const handleLocalAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localBlobUrl) URL.revokeObjectURL(localBlobUrl);
    const url = URL.createObjectURL(file);
    setLocalBlobUrl(url);
    setLocalFileName(file.name);
    if (!songTitle.trim()) {
      setSongTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
    setAudioError(null);
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const baseOrigin = useMemo(() => {
    if (typeof window !== 'undefined' && window.location.origin.startsWith('http')) {
      return window.location.origin;
    }
    return `https://${siteSettings.primaryDomain || 'blumoonckenterprise.org'}`;
  }, [siteSettings.primaryDomain]);

  // Shareable URLs
  const sharePlayerUrl = useMemo(() => {
    const safe = sanitizeHttpUrl(audioUrl);
    if (!safe && !songTitle.trim()) return '';
    const p = new URLSearchParams();
    p.set('mode', 'player');
    if (songTitle.trim()) p.set('title', songTitle.trim().slice(0, 80));
    if (artistName.trim()) p.set('artist', artistName.trim().slice(0, 60));
    if (safe) p.set('audio', safe);
    return `${baseOrigin}/tool/song-url-link-studio?${p.toString()}`;
  }, [baseOrigin, audioUrl, songTitle, artistName]);

  const smartPlatforms = useMemo(() => {
    const items = [
      { key: 'YouTube', url: sanitizeHttpUrl(ytUrl), badge: 'bg-red-600 hover:bg-red-700 text-white' },
      { key: 'YouTube Music', url: sanitizeHttpUrl(ymUrl), badge: 'bg-rose-600 hover:bg-rose-700 text-white' },
      { key: 'Spotify', url: sanitizeHttpUrl(spUrl), badge: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
      { key: 'JioSaavn', url: sanitizeHttpUrl(jsUrl), badge: 'bg-teal-600 hover:bg-teal-700 text-white' },
      { key: 'Apple Music', url: sanitizeHttpUrl(amUrl), badge: 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 text-white' },
    ];
    return items.filter((item) => Boolean(item.url));
  }, [ytUrl, ymUrl, spUrl, jsUrl, amUrl]);

  const shareSmartUrl = useMemo(() => {
    const safeCover = sanitizeHttpUrl(coverUrl);
    const safeAudio = sanitizeHttpUrl(smartAudioUrl);
    if (!smartTitle.trim() && smartPlatforms.length === 0 && !safeAudio) return '';
    const p = new URLSearchParams();
    p.set('mode', 'smart');
    if (smartTitle.trim()) p.set('title', smartTitle.trim().slice(0, 80));
    if (smartArtist.trim()) p.set('artist', smartArtist.trim().slice(0, 60));
    if (safeCover) p.set('cover', safeCover);
    if (sanitizeHttpUrl(ytUrl)) p.set('yt', sanitizeHttpUrl(ytUrl));
    if (sanitizeHttpUrl(ymUrl)) p.set('ym', sanitizeHttpUrl(ymUrl));
    if (sanitizeHttpUrl(spUrl)) p.set('sp', sanitizeHttpUrl(spUrl));
    if (sanitizeHttpUrl(jsUrl)) p.set('js', sanitizeHttpUrl(jsUrl));
    if (sanitizeHttpUrl(amUrl)) p.set('am', sanitizeHttpUrl(amUrl));
    if (safeAudio) p.set('audio', safeAudio);
    return `${baseOrigin}/tool/song-url-link-studio?${p.toString()}`;
  }, [baseOrigin, smartTitle, smartArtist, coverUrl, ytUrl, ymUrl, spUrl, jsUrl, amUrl, smartAudioUrl, smartPlatforms.length]);

  const sharePlaylistUrl = useMemo(() => {
    if (tracks.length === 0) return '';
    const encoded = encodePlaylistParam(tracks);
    if (!encoded) return '';
    const p = new URLSearchParams();
    p.set('mode', 'playlist');
    if (playlistTitle.trim()) p.set('ptitle', playlistTitle.trim().slice(0, 80));
    p.set('pl', encoded);
    return `${baseOrigin}/tool/song-url-link-studio?${p.toString()}`;
  }, [baseOrigin, playlistTitle, tracks]);

  const activeShareUrl =
    tab === 'player' ? sharePlayerUrl : tab === 'smart' ? shareSmartUrl : sharePlaylistUrl;

  useEffect(() => {
    const canvas = qrCanvasRef.current;
    if (!canvas || !activeShareUrl) {
      setQrDataUrl('');
      return;
    }
    QRCode.toCanvas(canvas, activeShareUrl, { width: 170, margin: 2 }, (err) => {
      if (!err) {
        setQrDataUrl(canvas.toDataURL('image/png'));
      }
    });
  }, [activeShareUrl]);

  const playerEmbedHtml = useMemo(() => {
    const safe = sanitizeHttpUrl(audioUrl);
    if (!safe) return '';
    const safeTitle = escapeHtml(songTitle.trim() || 'Song Player');
    const safeArtist = escapeHtml(artistName.trim());
    return `<div style="max-width:460px;padding:16px;border:1px solid #cbd5e1;border-radius:12px;font-family:sans-serif;background:#f8fafc;">
  <div style="font-weight:700;font-size:15px;color:#0f172a;">${safeTitle}</div>
  ${safeArtist ? `<div style="font-size:12px;color:#475569;margin-bottom:8px;">${safeArtist}</div>` : ''}
  <audio controls preload="metadata" style="width:100%;margin-top:8px;" src="${escapeHtml(safe)}"></audio>
</div>`;
  }, [audioUrl, songTitle, artistName]);

  const smartBioText = useMemo(() => {
    const lines: string[] = [];
    if (smartTitle.trim()) {
      lines.push(smartArtist.trim() ? `${smartTitle.trim()} - ${smartArtist.trim()}` : smartTitle.trim());
    }
    if (shareSmartUrl) lines.push(`All Links: ${shareSmartUrl}`);
    smartPlatforms.forEach((p) => lines.push(`${p.key}: ${p.url}`));
    if (sanitizeHttpUrl(smartAudioUrl)) lines.push(`Direct Audio: ${sanitizeHttpUrl(smartAudioUrl)}`);
    return lines.join('\n');
  }, [smartTitle, smartArtist, shareSmartUrl, smartPlatforms, smartAudioUrl]);

  const playlistEmbedHtml = useMemo(() => {
    if (tracks.length === 0) return '';
    const items = tracks
      .map((t) => {
        const title = escapeHtml(t.title);
        const artist = t.artist ? ` — ${escapeHtml(t.artist)}` : '';
        const url = escapeHtml(t.url);
        if (t.kind === 'audio') {
          return `<li style="margin:10px 0;"><div style="font-weight:600;font-size:14px;">${title}${artist}</div><audio controls preload="none" style="width:100%;margin-top:4px;" src="${url}"></audio></li>`;
        }
        return `<li style="margin:8px 0;"><a href="${url}" target="_blank" rel="noopener noreferrer" style="color:#1d4ed8;font-weight:600;text-decoration:none;">${title}${artist} (${escapeHtml(t.kind.toUpperCase())}) →</a></li>`;
      })
      .join('\n  ');
    return `<div style="max-width:520px;padding:18px;border:1px solid #cbd5e1;border-radius:14px;font-family:sans-serif;background:#ffffff;">
  <h3 style="margin:0 0 12px;font-size:17px;color:#0f172a;">${escapeHtml(playlistTitle.trim() || 'Music Playlist')}</h3>
  <ul style="list-style:none;padding:0;margin:0;">
  ${items}
  </ul>
</div>`;
  }, [tracks, playlistTitle]);

  const addPlaylistTrack = () => {
    const safe = sanitizeHttpUrl(newTrackUrl);
    if (!newTrackTitle.trim() || !safe) {
      setAudioError(
        lang === 'as'
          ? 'অনুগ্ৰহ কৰি গীতৰ নাম আৰু এটা বৈধ https:// বা http:// লিংক লিখক।'
          : 'Please enter a track title and a valid https:// or http:// URL.'
      );
      return;
    }
    setAudioError(null);
    const nextTrack: PlaylistTrack = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: newTrackTitle.trim().slice(0, 80),
      artist: newTrackArtist.trim().slice(0, 60),
      url: safe,
      kind: newTrackKind,
    };
    setTracks((prev) => [...prev, nextTrack]);
    setNewTrackTitle('');
    setNewTrackArtist('');
    setNewTrackUrl('');
    recordToolUse('song-url-link-studio', `Added playlist track: ${nextTrack.title}`.slice(0, 60));
  };

  const moveTrack = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= tracks.length) return;
    setTracks((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
  };

  const activePlaylistTrack = tracks.find((t) => t.id === activePlaylistAudioId && t.kind === 'audio');

  const playNextPlaylistAudio = () => {
    const audioTracks = tracks.filter((t) => t.kind === 'audio');
    if (audioTracks.length === 0) return;
    const currentIdx = audioTracks.findIndex((t) => t.id === activePlaylistAudioId);
    const next = audioTracks[(currentIdx + 1) % audioTracks.length];
    setActivePlaylistAudioId(next.id);
  };

  return (
    <div className="space-y-6">
      {/* Studio Mode Switcher */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
        {[
          {
            id: 'player' as StudioTab,
            icon: Play,
            en: 'Song / Audio URL Player',
            as: 'অডিঅ’ URL প্লেয়াৰ',
          },
          {
            id: 'smart' as StudioTab,
            icon: Share2,
            en: 'Smart Music Link Card',
            as: 'স্মাৰ্ট মিউজিক লিংক কাৰ্ড',
          },
          {
            id: 'playlist' as StudioTab,
            icon: ListMusic,
            en: 'Website Playlist & Embed',
            as: 'ৱেবছাইট প্লেলিষ্ট আৰু এম্বেড',
          },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setAudioError(null);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-blue-700 text-white'
                  : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{lang === 'as' ? item.as : item.en}</span>
            </button>
          );
        })}
      </div>

      {audioError && <ToolError message={audioError} />}

      {/* TAB 1: AUDIO / SONG URL PLAYER */}
      {tab === 'player' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">
                {lang === 'as' ? 'গীতৰ নাম (Song Title)' : 'Song Title'}
              </label>
              <input
                type="text"
                value={songTitle}
                onChange={(e) => setSongTitle(e.target.value)}
                placeholder={lang === 'as' ? 'যেনে: মোৰ অসমীয়া গীত' : 'e.g. Evening Acoustic Track'}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                {lang === 'as' ? 'শিল্পী / চেনেলৰ নাম (Artist)' : 'Artist / Channel Name'}
              </label>
              <input
                type="text"
                value={artistName}
                onChange={(e) => setArtistName(e.target.value)}
                placeholder="e.g. Artist Name / Studio"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold">
              {lang === 'as'
                ? 'প্ৰত্যক্ষ অডিঅ’ URL (.mp3, .m4a, .ogg, .wav)'
                : 'Direct Song / Audio URL (.mp3, .m4a, .ogg, .wav)'}
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={audioUrl}
                onChange={(e) => {
                  setAudioUrl(e.target.value);
                  setLocalBlobUrl('');
                  setLocalFileName('');
                  setAudioError(null);
                  setIsPlaying(false);
                }}
                placeholder="https://example.com/song.mp3"
                className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-mono"
              />
              <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap">
                <Upload className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                <span>{lang === 'as' ? 'ডিভাইচৰ ফাইল পৰীক্ষা' : 'Test Local Audio'}</span>
                <input type="file" accept="audio/*" onChange={handleLocalAudioUpload} className="hidden" />
              </label>
            </div>
            {localFileName && (
              <p className="text-xs text-slate-500">
                {lang === 'as'
                  ? `ব্ৰাউজাৰত পৰীক্ষা চলি আছে: ${localFileName} (শ্বেয়াৰ লিংক বনাবলৈ ওপৰত https:// অডিঅ’ URL দিয়ক)`
                  : `Testing local file: ${localFileName} (Enter a public https:// audio URL above to generate a shareable link)`}
              </p>
            )}
          </div>

          {/* Interactive Audio Player Card */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#081020] p-5 space-y-4">
            <audio
              ref={audioRef}
              src={effectiveAudioSrc || undefined}
              onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime || 0)}
              onLoadedMetadata={() => setDuration(audioRef.current?.duration || 0)}
              onEnded={() => setIsPlaying(false)}
              onError={() => {
                if (effectiveAudioSrc) {
                  setIsPlaying(false);
                  setAudioError(
                    lang === 'as'
                      ? 'এই URL-ৰ অডিঅ’ লোড নহ’ল। নিশ্চিত কৰক যে লিংকটো প্ৰত্যক্ষ অডিঅ’ ফাইল (.mp3/.wav/.ogg) হয়।'
                      : 'Could not load audio from this URL. Ensure it points directly to a playable audio file (.mp3/.wav/.ogg).'
                  );
                }
              }}
            />

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0">
                  <Music className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-base text-slate-900 dark:text-white truncate">
                    {songTitle.trim() || (lang === 'as' ? 'গীতৰ শিৰোনাম' : 'Untitled Audio Track')}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {artistName.trim() || (effectiveAudioSrc ? 'Ready to Play' : lang === 'as' ? 'অডিঅ’ URL বা ফাইল যোগ কৰক' : 'Paste an audio URL or choose a file')}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={!effectiveAudioSrc}
                onClick={togglePlay}
                className="w-12 h-12 rounded-full bg-blue-700 hover:bg-blue-800 disabled:opacity-40 text-white flex items-center justify-center shrink-0 cursor-pointer"
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
              </button>
            </div>

            {/* Seek bar */}
            <div className="space-y-1">
              <input
                type="range"
                min={0}
                max={duration || 0}
                step={0.1}
                value={Math.min(currentTime, duration || 0)}
                disabled={!effectiveAudioSrc || !duration}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setCurrentTime(next);
                  if (audioRef.current) audioRef.current.currentTime = next;
                }}
                className="w-full accent-blue-700 cursor-pointer"
              />
              <div className="flex justify-between text-xs font-mono tabular-nums text-slate-500">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Speed, Volume, Loop controls */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {lang === 'as' ? 'গতি:' : 'Speed:'}
                </span>
                {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setPlaybackRate(rate)}
                    className={`px-2 py-1 rounded text-xs font-mono font-semibold cursor-pointer ${
                      playbackRate === rate
                        ? 'bg-blue-700 text-white'
                        : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setLoop((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                    loop
                      ? 'bg-blue-700 text-white'
                      : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                  <span>{lang === 'as' ? 'লুপ' : 'Loop'}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                    aria-label="Toggle Mute"
                  >
                    {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={muted ? 0 : volume}
                    onChange={(e) => {
                      setMuted(false);
                      setVolume(Number(e.target.value));
                    }}
                    className="w-20 accent-blue-700 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          {playerEmbedHtml && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1528] p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                  <Code2 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  {lang === 'as' ? 'যিকোনো ৱেবছাইটত লগোৱাৰ HTML ক’ড' : 'Website HTML Player Embed Code'}
                </span>
                <CopyButton text={playerEmbedHtml} label={lang === 'as' ? 'ক’ড কপি' : 'Copy HTML'} />
              </div>
              <pre className="text-xs font-mono bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border border-slate-200 dark:border-slate-800 overflow-x-auto text-slate-700 dark:text-slate-300">
                {playerEmbedHtml}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SMART SONG LINK & MUSIC BIO CARD */}
      {tab === 'smart' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {lang === 'as' ? 'গীতৰ নাম (Song Title)' : 'Song Title'}
                </label>
                <input
                  type="text"
                  value={smartTitle}
                  onChange={(e) => setSmartTitle(e.target.value)}
                  placeholder="Song Name"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {lang === 'as' ? 'শিল্পী / চেনেল (Artist)' : 'Artist / Label'}
                </label>
                <input
                  type="text"
                  value={smartArtist}
                  onChange={(e) => setSmartArtist(e.target.value)}
                  placeholder="Artist Name"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                {lang === 'as' ? 'কভাৰ ফটোৰ URL (ঐচ্ছিক)' : 'Cover Image URL (Optional)'}
              </label>
              <input
                type="url"
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                placeholder="https://example.com/cover.jpg"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">YouTube Link</label>
                <input
                  type="url"
                  value={ytUrl}
                  onChange={(e) => setYtUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">YouTube Music Link</label>
                <input
                  type="url"
                  value={ymUrl}
                  onChange={(e) => setYmUrl(e.target.value)}
                  placeholder="https://music.youtube.com/..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Spotify Link</label>
                <input
                  type="url"
                  value={spUrl}
                  onChange={(e) => setSpUrl(e.target.value)}
                  placeholder="https://open.spotify.com/track/..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">JioSaavn Link</label>
                <input
                  type="url"
                  value={jsUrl}
                  onChange={(e) => setJsUrl(e.target.value)}
                  placeholder="https://www.jiosaavn.com/song/..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Apple Music Link</label>
                <input
                  type="url"
                  value={amUrl}
                  onChange={(e) => setAmUrl(e.target.value)}
                  placeholder="https://music.apple.com/..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {lang === 'as' ? 'প্ৰত্যক্ষ MP3 প্ৰিভিউ URL (ঐচ্ছিক)' : 'Direct MP3 Preview URL (Optional)'}
                </label>
                <input
                  type="url"
                  value={smartAudioUrl}
                  onChange={(e) => setSmartAudioUrl(e.target.value)}
                  placeholder="https://example.com/preview.mp3"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>

            {smartBioText && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#081020] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">
                    {lang === 'as' ? 'YouTube / Instagram / WhatsApp-ৰ বাবে Bio লিখা' : 'Ready-to-Paste Bio & Description'}
                  </span>
                  <CopyButton text={smartBioText} label={lang === 'as' ? 'লিখা কপি' : 'Copy Bio'} />
                </div>
                <pre className="text-xs font-mono whitespace-pre-wrap break-all text-slate-700 dark:text-slate-300">
                  {smartBioText}
                </pre>
              </div>
            )}
          </div>

          {/* Live Smart Music Card Preview */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#081020] p-5 space-y-4">
              <div className="text-center space-y-3">
                {sanitizeHttpUrl(coverUrl) ? (
                  <img
                    src={sanitizeHttpUrl(coverUrl)}
                    alt={smartTitle || 'Song Cover'}
                    className="w-28 h-28 rounded-xl object-cover mx-auto border border-slate-200 dark:border-slate-700 shadow-sm"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-blue-700 text-white flex items-center justify-center mx-auto shadow-sm">
                    <Music className="w-9 h-9" />
                  </div>
                )}
                <div>
                  <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                    {smartTitle.trim() || (lang === 'as' ? 'আপোনাৰ গীতৰ নাম' : 'Your Song Title')}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {smartArtist.trim() || (lang === 'as' ? 'শিল্পী / চেনেলৰ নাম' : 'Artist / Official Release')}
                  </p>
                </div>
              </div>

              {sanitizeHttpUrl(smartAudioUrl) && (
                <audio controls preload="metadata" className="w-full" src={sanitizeHttpUrl(smartAudioUrl)} />
              )}

              <div className="space-y-2">
                {smartPlatforms.length === 0 ? (
                  <p className="text-center text-xs text-slate-500 py-4">
                    {lang === 'as'
                      ? 'বাওঁফালে YouTube, Spotify বা JioSaavn লিংক দিলে ইয়াত প্লে-বুটাম দেখা যাব।'
                      : 'Add YouTube, Spotify, JioSaavn, or Apple Music URLs on the left to build your link card.'}
                  </p>
                ) : (
                  smartPlatforms.map((item) => (
                    <a
                      key={item.key}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${item.badge}`}
                    >
                      <span>{lang === 'as' ? `${item.key}-ত শুনক` : `Listen on ${item.key}`}</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PLAYLIST & WEBSITE EMBED BUILDER */}
      {tab === 'playlist' && (
        <div className="space-y-6">
          <div>
            <label className="block text-xs font-semibold mb-1">
              {lang === 'as' ? 'প্লেলিষ্টৰ নাম (Playlist Title)' : 'Playlist Title'}
            </label>
            <input
              type="text"
              value={playlistTitle}
              onChange={(e) => setPlaylistTitle(e.target.value)}
              placeholder="My Assamese & Favorite Songs"
              className="w-full sm:max-w-md rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#081020] p-4">
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold mb-1">
                {lang === 'as' ? 'গীতৰ নাম' : 'Song Title'}
              </label>
              <input
                type="text"
                value={newTrackTitle}
                onChange={(e) => setNewTrackTitle(e.target.value)}
                placeholder="Song title..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">
                {lang === 'as' ? 'শিল্পী' : 'Artist'}
              </label>
              <input
                type="text"
                value={newTrackArtist}
                onChange={(e) => setNewTrackArtist(e.target.value)}
                placeholder="Artist..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">
                {lang === 'as' ? 'ধৰণ' : 'Platform'}
              </label>
              <select
                value={newTrackKind}
                onChange={(e) => setNewTrackKind(e.target.value as PlaylistTrack['kind'])}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              >
                <option value="audio">Direct Audio (.mp3)</option>
                <option value="youtube">YouTube</option>
                <option value="spotify">Spotify</option>
                <option value="jiosaavn">JioSaavn</option>
                <option value="link">Other Music Link</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold mb-1">URL</label>
              <input
                type="url"
                value={newTrackUrl}
                onChange={(e) => setNewTrackUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="button"
                onClick={addPlaylistTrack}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{lang === 'as' ? 'যোগ কৰক' : 'Add Song'}</span>
              </button>
            </div>
          </div>

          {activePlaylistTrack && (
            <div className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 p-4 space-y-2">
              <p className="text-xs font-bold text-blue-700 dark:text-blue-300">
                Now Playing: {activePlaylistTrack.title}
                {activePlaylistTrack.artist ? ` · ${activePlaylistTrack.artist}` : ''}
              </p>
              <audio
                ref={playlistAudioRef}
                controls
                autoPlay
                src={activePlaylistTrack.url}
                onEnded={playNextPlaylistAudio}
                className="w-full"
              />
            </div>
          )}

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
            {tracks.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                {lang === 'as'
                  ? 'ওপৰত গীতৰ নাম আৰু URL যোগ কৰি আপোনাৰ শ্বেয়াৰযোগ্য প্লেলিষ্ট বনাওক।'
                  : 'Add songs above to build a shareable playlist and website embed code.'}
              </div>
            ) : (
              tracks.map((track, idx) => (
                <div key={track.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {idx + 1}. {track.title}{' '}
                      <span className="ml-1.5 text-[11px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {track.kind}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {track.artist ? `${track.artist} · ` : ''}
                      {track.url}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {track.kind === 'audio' ? (
                      <button
                        type="button"
                        onClick={() => setActivePlaylistAudioId(track.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>{lang === 'as' ? 'বজাওক' : 'Play'}</span>
                      </button>
                    ) : (
                      <a
                        href={track.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <span>{lang === 'as' ? 'খোলক' : 'Open'}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => moveTrack(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                      aria-label="Move up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveTrack(idx, 1)}
                      disabled={idx === tracks.length - 1}
                      className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                      aria-label="Move down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setTracks((prev) => prev.filter((item) => item.id !== track.id))}
                      className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                      aria-label="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {playlistEmbedHtml && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1528] p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                  <Code2 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  {lang === 'as' ? 'ৱেবছাইট বা ব্লগৰ বাবে HTML প্লেলিষ্ট ক’ড' : 'Website / Blog HTML Playlist Embed'}
                </span>
                <div className="flex gap-2">
                  <CopyButton text={playlistEmbedHtml} label={lang === 'as' ? 'HTML কপি' : 'Copy HTML'} />
                  <DownloadTextButton text={playlistEmbedHtml} filename="music-playlist-widget.html" mimeType="text/html" label="Download HTML" />
                </div>
              </div>
              <pre className="text-xs font-mono bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border border-slate-200 dark:border-slate-800 overflow-x-auto text-slate-700 dark:text-slate-300">
                {playlistEmbedHtml}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* UNIVERSAL SHAREABLE LINK & QR CODE BOX (Always available when URL is built) */}
      <div className="rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/20 p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Link2 className="w-5 h-5 text-blue-700 dark:text-blue-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {lang === 'as'
                  ? 'যিকোনো প্লেটফৰ্মত ব্যৱহাৰযোগ্য শ্বেয়াৰ লিংক (Shareable URL)'
                  : 'Universal Shareable Song URL (Works on Any Platform)'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {lang === 'as'
                  ? 'এই লিংকটো WhatsApp, Facebook, Instagram Bio বা YouTube Description-ত শ্বেয়াৰ কৰিলে গীত আৰু প্লেয়াৰ পোনপটীয়াকৈ খোল খাব।'
                  : 'Share this generated link on WhatsApp, Facebook, Instagram Bio, YouTube Description, or any website.'}
              </p>
            </div>
          </div>
        </div>

        {activeShareUrl ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-8 space-y-3">
              <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs font-mono break-all text-slate-800 dark:text-slate-200">
                {activeShareUrl}
              </div>
              <div className="flex flex-wrap gap-2">
                <CopyButton text={activeShareUrl} label={lang === 'as' ? 'লিংক কপি কৰক' : 'Copy Share Link'} />
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(activeShareUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  <span>WhatsApp Share</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={activeShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <span>{lang === 'as' ? 'লিংক খুলি চাওক' : 'Open Link'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="md:col-span-4 flex flex-col items-center gap-2">
              <div className="p-2 rounded-xl bg-white border border-slate-200 shadow-xs">
                <canvas ref={qrCanvasRef} />
              </div>
              {qrDataUrl && (
                <a
                  href={qrDataUrl}
                  download="song-link-qr.png"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <Download className="w-3.5 h-3.5" />
                  <span>{lang === 'as' ? 'QR ডাউনলোড কৰক' : 'Download Song QR'}</span>
                </a>
              )}
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            {lang === 'as'
              ? 'লিংক আৰু QR ক’ড পাবলৈ ওপৰত গীতৰ নাম বা URL দিয়ক।'
              : 'Enter a song title or URL above to generate your universal shareable link and QR code.'}
          </p>
        )}
      </div>
    </div>
  );
}
