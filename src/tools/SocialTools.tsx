import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CopyButton, DownloadTextButton, ProcessResetBar, ToolError } from '../components/ToolActions';
import { SongLinkStudio } from './SongLinkStudio';

interface CalendarEntry {
  id: string;
  date: string;
  platform: string;
  topic: string;
  status: 'Planned' | 'Drafted' | 'Scheduled' | 'Published';
}

function toUnicodeStyle(text: string, mode: 'bold' | 'italic' | 'boldItalic' | 'mono' | 'sans'): string {
  const ranges: Record<string, [number, number, number]> = {
    bold: [0x1d400, 0x1d41a, 0x1d7ce],
    italic: [0x1d434, 0x1d44e, 0x30],
    boldItalic: [0x1d468, 0x1d482, 0x1d7ce],
    mono: [0x1d670, 0x1d68a, 0x1d7f6],
    sans: [0x1d5d4, 0x1d5ee, 0x1d7ec],
  };
  const [upperStart, lowerStart, digitStart] = ranges[mode];
  return [...text]
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) return String.fromCodePoint(upperStart + (code - 65));
      if (code >= 97 && code <= 122) return String.fromCodePoint(lowerStart + (code - 97));
      if (code >= 48 && code <= 57 && digitStart !== 0x30) return String.fromCodePoint(digitStart + (code - 48));
      return ch;
    })
    .join('');
}

export function SocialTools({ slug }: { slug: string }) {
  const { lang, recordToolUse } = useApp();
  const [input, setInput] = useState('');
  const [platform, setPlatform] = useState('Instagram');
  const [tone, setTone] = useState('Engaging');
  const [targetLanguage, setTargetLanguage] = useState(lang === 'as' ? 'Assamese (অসমীয়া)' : 'English');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Content Calendar Planner (#79)
  const [entries, setEntries] = useState<CalendarEntry[]>([
    { id: '1', date: new Date().toISOString().slice(0, 10), platform: 'YouTube', topic: '10 AI Tools Every Student Should Use', status: 'Planned' },
    { id: '2', date: new Date(Date.now() + 86400000).toISOString().slice(0, 10), platform: 'Instagram', topic: 'GST Invoice Tips for Small Shops', status: 'Drafted' },
  ]);
  const [newDate, setNewDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newPlatform, setNewPlatform] = useState('Instagram');
  const [newTopic, setNewTopic] = useState('');

  // Social Media Text Formatter (#80)
  const [unicodeMode, setUnicodeMode] = useState<'bold' | 'italic' | 'boldItalic' | 'mono' | 'sans'>('bold');
  const [preserveIgBreaks, setPreserveIgBreaks] = useState(true);

  const runAiSocial = async () => {
    if (!input.trim()) {
      setError('Enter your video topic, niche, or post idea first.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/ai/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolSlug: slug,
          input,
          options: { platform, tone, targetLanguage },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate content.');
      setOutput(data.output || '');
      recordToolUse(slug, input.slice(0, 60));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Unable to reach AI service.');
    } finally {
      setLoading(false);
    }
  };

  if (slug === 'song-url-link-studio') {
    return <SongLinkStudio />;
  }

  if (slug === 'content-calendar-planner') {
    const csv = ['Date,Platform,Topic,Status', ...entries.map((e) => `"${e.date}","${e.platform}","${e.topic.replace(/"/g, '""')}","${e.status}"`)].join('\n');

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold mb-1">Publish Date</label>
            <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Platform</label>
            <select value={newPlatform} onChange={(e) => setNewPlatform(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
              {['Instagram', 'YouTube', 'Facebook', 'LinkedIn', 'X / Twitter'].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Topic / Hook</label>
            <input type="text" value={newTopic} onChange={(e) => setNewTopic(e.target.value)} placeholder="Post topic..." className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
          </div>
          <button
            type="button"
            onClick={() => {
              if (!newTopic.trim()) return;
              setEntries((prev) => [...prev, { id: String(Date.now()), date: newDate, platform: newPlatform, topic: newTopic.trim(), status: 'Planned' }]);
              setNewTopic('');
              recordToolUse(slug, 'Added calendar post');
            }}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Post
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-xs sm:text-sm">
            <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400">
              <tr>
                <th className="px-4 py-2.5 text-left">Date</th>
                <th className="px-4 py-2.5 text-left">Platform</th>
                <th className="px-4 py-2.5 text-left">Topic</th>
                <th className="px-4 py-2.5 text-left">Status</th>
                <th className="px-4 py-2.5 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {entries.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-2.5 font-mono whitespace-nowrap">{row.date}</td>
                  <td className="px-4 py-2.5 font-semibold">{row.platform}</td>
                  <td className="px-4 py-2.5">{row.topic}</td>
                  <td className="px-4 py-2.5">
                    <select
                      value={row.status}
                      onChange={(e) =>
                        setEntries((prev) => prev.map((it) => (it.id === row.id ? { ...it, status: e.target.value as CalendarEntry['status'] } : it)))
                      }
                      className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs"
                    >
                      {['Planned', 'Drafted', 'Scheduled', 'Published'].map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button type="button" onClick={() => setEntries((prev) => prev.filter((it) => it.id !== row.id))} className="text-slate-500 hover:text-red-600 cursor-pointer">
                      <Trash2 className="w-4 h-4 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex gap-2">
          <DownloadTextButton text={csv} filename="content-calendar.csv" mimeType="text/csv" label="Export CSV" />
          <CopyButton text={csv} label="Copy CSV" />
        </div>
      </div>
    );
  }

  if (slug === 'social-media-text-formatter') {
    const formatted = (() => {
      let res = toUnicodeStyle(input, unicodeMode);
      if (preserveIgBreaks) {
        res = res.replace(/\n\n/g, '\n\u2063\n');
      }
      return res;
    })();

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          {[
            ['bold', '𝐁𝐨𝐥𝐝'],
            ['italic', '𝐼𝑡𝑎𝑙𝑖𝑐'],
            ['boldItalic', '𝑩𝒐𝒍𝒅 𝑰𝒕𝒂𝒍𝒊𝒄'],
            ['sans', '𝗦𝗮𝗻𝘀 𝗕𝗼𝗹𝗱'],
            ['mono', '𝙼𝚘𝚗𝚘𝚜𝚙𝚊𝚌𝚎'],
          ].map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => setUnicodeMode(m as typeof unicodeMode)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                unicodeMode === m ? 'bg-blue-700 text-white' : 'border border-slate-200 dark:border-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
          <input type="checkbox" checked={preserveIgBreaks} onChange={(e) => setPreserveIgBreaks(e.target.checked)} />
          <span>Preserve clean paragraph line breaks for Instagram / LinkedIn</span>
        </label>

        <textarea
          rows={5}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your headline or social post..."
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-3 text-sm"
        />

        <div className="flex gap-2">
          <CopyButton text={formatted} label="Copy Styled Text" />
          <ProcessResetBar onReset={() => setInput('')} />
        </div>

        <textarea rows={5} readOnly value={formatted} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#081020] px-3.5 py-3 text-sm" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1">Platform</label>
          <select value={platform} onChange={(e) => setPlatform(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
            {['YouTube', 'Instagram', 'Facebook', 'LinkedIn', 'X / Twitter'].map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Tone / Style</label>
          <select value={tone} onChange={(e) => setTone(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
            {['Engaging', 'Professional', 'Educational', 'Promotional', 'Storytelling'].map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Language</label>
          <select value={targetLanguage} onChange={(e) => setTargetLanguage(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
            <option value="English">English</option>
            <option value="Assamese (অসমীয়া)">Assamese (অসমীয়া)</option>
            <option value="Hindi (हिन्दी)">Hindi (हिन्दी)</option>
            <option value="Bengali (বাংলা)">Bengali (বাংলা)</option>
          </select>
        </div>
      </div>

      <textarea
        rows={5}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="Describe your video, post topic, product, or creator profile..."
        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-3 text-sm"
      />

      <ToolError message={error} />

      <ProcessResetBar
        onProcess={runAiSocial}
        onReset={() => { setInput(''); setOutput(''); setError(null); }}
        loading={loading}
        extraActions={
          <>
            <CopyButton text={output} />
            <DownloadTextButton text={output} filename={`${slug}.txt`} />
          </>
        }
      />

      <textarea
        rows={9}
        readOnly
        value={output}
        placeholder="Generated social media output will appear here..."
        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#081020] px-3.5 py-3 text-sm"
      />
    </div>
  );
}
