import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { CopyButton, DownloadTextButton, ProcessResetBar, ToolError } from '../components/ToolActions';

export function TextTools({ slug }: { slug: string }) {
  const { t, recordToolUse } = useApp();
  const [text, setText] = useState('');
  const [textB, setTextB] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Tool-specific options
  const [findStr, setFindStr] = useState('');
  const [replaceStr, setReplaceStr] = useState('');
  const [useRegex, setUseRegex] = useState(false);
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [sortMode, setSortMode] = useState<'az' | 'za' | 'short' | 'long' | 'num' | 'shuffle'>('az');
  const [loremCount, setLoremCount] = useState(3);
  const [loremUnit, setLoremUnit] = useState<'paragraphs' | 'sentences' | 'words'>('paragraphs');
  const [loremHtml, setLoremHtml] = useState(false);
  const [stripHtml, setStripHtml] = useState(false);
  const [removeEmpty, setRemoveEmpty] = useState(true);
  const [trimSpaces, setTrimSpaces] = useState(true);
  const [addLineNums, setAddLineNums] = useState(false);

  // Live Word & Character stats
  const liveStats = useMemo(() => {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = text.length;
    const charsNoSpaces = text.replace(/\s/g, '').length;
    const sentences = trimmed ? (trimmed.match(/[.!?।]+(?=\s|$)/g) || []).length || 1 : 0;
    const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim()).length : 0;
    const readingMin = Math.max(0, Math.ceil(words / 200));
    const speakingMin = Math.max(0, Math.ceil(words / 130));
    const bytes = new TextEncoder().encode(text).length;

    const freqMap: Record<string, number> = {};
    if (trimmed) {
      trimmed
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, '')
        .split(/\s+/)
        .filter((w) => w.length > 2)
        .forEach((w) => {
          freqMap[w] = (freqMap[w] || 0) + 1;
        });
    }
    const topWords = Object.entries(freqMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    return { words, chars, charsNoSpaces, sentences, paragraphs, readingMin, speakingMin, bytes, topWords };
  }, [text]);

  // Diff lines for text-comparison
  const diffResult = useMemo(() => {
    if (slug !== 'text-comparison') return null;
    const linesA = text.split('\n');
    const linesB = textB.split('\n');
    const maxLen = Math.max(linesA.length, linesB.length);
    const rows: { num: number; a: string; b: string; status: 'same' | 'changed' | 'added' | 'removed' }[] = [];
    let sameCount = 0;

    for (let i = 0; i < maxLen; i++) {
      const a = linesA[i] ?? '';
      const b = linesB[i] ?? '';
      if (i >= linesA.length) {
        rows.push({ num: i + 1, a: '', b, status: 'added' });
      } else if (i >= linesB.length) {
        rows.push({ num: i + 1, a, b: '', status: 'removed' });
      } else if (a === b) {
        sameCount += 1;
        rows.push({ num: i + 1, a, b, status: 'same' });
      } else {
        rows.push({ num: i + 1, a, b, status: 'changed' });
      }
    }
    const similarity = maxLen > 0 ? Math.round((sameCount / maxLen) * 100) : 100;
    return { rows, similarity };
  }, [slug, text, textB]);

  const applyCase = (mode: string) => {
    if (!text) return setError('Enter some text first.');
    setError(null);
    let res = text;
    if (mode === 'upper') res = text.toUpperCase();
    else if (mode === 'lower') res = text.toLowerCase();
    else if (mode === 'title') {
      res = text.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
    } else if (mode === 'sentence') {
      res = text.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase());
    } else if (mode === 'camel') {
      res = text
        .toLowerCase()
        .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr) => chr.toUpperCase())
        .replace(/^[A-Z]/, (c) => c.toLowerCase());
    } else if (mode === 'pascal') {
      res = text
        .toLowerCase()
        .replace(/(?:^|[^a-zA-Z0-9]+)(.)/g, (_, chr) => chr.toUpperCase());
    } else if (mode === 'snake') {
      res = text
        .trim()
        .toLowerCase()
        .replace(/[^a-zA-Z0-9]+/g, '_')
        .replace(/^_|_$/g, '');
    } else if (mode === 'kebab') {
      res = text
        .trim()
        .toLowerCase()
        .replace(/[^a-zA-Z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    } else if (mode === 'alternating') {
      res = [...text].map((c, i) => (i % 2 === 0 ? c.toLowerCase() : c.toUpperCase())).join('');
    }
    setOutput(res);
    recordToolUse(slug, `Converted text (${mode})`);
  };

  const applyReverse = (mode: 'chars' | 'words' | 'eachWord' | 'lines') => {
    if (!text) return setError('Enter some text first.');
    setError(null);
    let res = text;
    if (mode === 'chars') res = [...text].reverse().join('');
    else if (mode === 'words') res = text.split(/\s+/).reverse().join(' ');
    else if (mode === 'eachWord')
      res = text
        .split(/(\s+)/)
        .map((part) => (/\s+/.test(part) ? part : [...part].reverse().join('')))
        .join('');
    else if (mode === 'lines') res = text.split('\n').reverse().join('\n');
    setOutput(res);
    recordToolUse(slug, `Reversed (${mode})`);
  };

  const handleProcess = () => {
    setError(null);
    if (slug === 'lorem-ipsum-generator') {
      const bank = [
        'Digital infrastructure empowers regional enterprises to operate at global standards.',
        'Clean typography and structured workflows improve everyday productivity across teams.',
        'Local processing protects user privacy while delivering instant calculations and formatting.',
        'Reliable documentation, transparent billing, and accessible design build lasting trust.',
        'Modern web applications unite speed, bilingual clarity, and responsive layouts on every screen.',
        'Precision engineering transforms complex manual tasks into single-click solutions.',
      ];
      const count = Math.max(1, Math.min(50, loremCount));
      let res = '';
      if (loremUnit === 'words') {
        const wordsPool = bank.join(' ').split(/\s+/);
        const picked: string[] = [];
        for (let i = 0; i < count; i++) picked.push(wordsPool[i % wordsPool.length]);
        res = picked.join(' ');
      } else if (loremUnit === 'sentences') {
        const picked: string[] = [];
        for (let i = 0; i < count; i++) picked.push(bank[i % bank.length]);
        res = picked.join(' ');
      } else {
        const paras: string[] = [];
        for (let i = 0; i < count; i++) {
          const p = `${bank[i % bank.length]} ${bank[(i + 1) % bank.length]} ${bank[(i + 2) % bank.length]}`;
          paras.push(loremHtml ? `<p>${p}</p>` : p);
        }
        res = paras.join('\n\n');
      }
      setOutput(res);
      recordToolUse(slug, `Generated ${count} ${loremUnit}`);
      return;
    }

    if (!text) {
      setError('Please enter input text first.');
      return;
    }

    if (slug === 'duplicate-line-remover') {
      const lines = text.split('\n');
      const seen = new Set<string>();
      const out: string[] = [];
      for (const raw of lines) {
        const val = trimSpaces ? raw.trim() : raw;
        const key = caseSensitive ? val : val.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          out.push(val);
        }
      }
      setOutput(out.join('\n'));
      recordToolUse(slug, `Removed ${lines.length - out.length} duplicate lines`);
    } else if (slug === 'text-formatter') {
      let res = text;
      if (stripHtml) res = res.replace(/<[^>]+>/g, '');
      let lines = res.split('\n');
      if (trimSpaces) lines = lines.map((l) => l.replace(/\s+/g, ' ').trim());
      if (removeEmpty) lines = lines.filter((l) => l.length > 0);
      if (addLineNums) lines = lines.map((l, idx) => `${idx + 1}. ${l}`);
      setOutput(lines.join('\n'));
      recordToolUse(slug, 'Formatted text');
    } else if (slug === 'text-sorter') {
      const lines = text.split('\n').filter((l) => l.trim().length > 0);
      const sorted = [...lines];
      if (sortMode === 'az') sorted.sort((a, b) => a.localeCompare(b));
      else if (sortMode === 'za') sorted.sort((a, b) => b.localeCompare(a));
      else if (sortMode === 'short') sorted.sort((a, b) => a.length - b.length);
      else if (sortMode === 'long') sorted.sort((a, b) => b.length - a.length);
      else if (sortMode === 'num') sorted.sort((a, b) => parseFloat(a) - parseFloat(b));
      else if (sortMode === 'shuffle') {
        for (let i = sorted.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [sorted[i], sorted[j]] = [sorted[j], sorted[i]];
        }
      }
      setOutput(sorted.join('\n'));
      recordToolUse(slug, `Sorted ${sorted.length} lines`);
    } else if (slug === 'find-and-replace') {
      if (!findStr) return setError('Enter text to find.');
      try {
        const flags = caseSensitive ? 'g' : 'gi';
        const pattern = useRegex ? new RegExp(findStr, flags) : new RegExp(findStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags);
        const matches = text.match(pattern)?.length || 0;
        setOutput(text.replace(pattern, replaceStr));
        recordToolUse(slug, `Replaced ${matches} matches`);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Invalid regular expression.');
      }
    }
  };

  const handleReset = () => {
    setText('');
    setTextB('');
    setOutput('');
    setFindStr('');
    setReplaceStr('');
    setError(null);
  };

  // Word Counter & Character Counter live interfaces
  if (slug === 'word-counter' || slug === 'character-counter') {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 bg-slate-50 dark:bg-slate-900/60">
            <p className="text-xs text-slate-500 dark:text-slate-400">Words</p>
            <p className="text-2xl font-bold tabular-nums text-blue-700 dark:text-blue-400 mt-0.5">{liveStats.words}</p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 bg-slate-50 dark:bg-slate-900/60">
            <p className="text-xs text-slate-500 dark:text-slate-400">Characters</p>
            <p className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">{liveStats.chars}</p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 bg-slate-50 dark:bg-slate-900/60">
            <p className="text-xs text-slate-500 dark:text-slate-400">No Spaces</p>
            <p className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">{liveStats.charsNoSpaces}</p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 bg-slate-50 dark:bg-slate-900/60">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {slug === 'word-counter' ? 'Sentences / Paras' : 'UTF-8 Bytes'}
            </p>
            <p className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
              {slug === 'word-counter' ? `${liveStats.sentences} / ${liveStats.paragraphs}` : liveStats.bytes}
            </p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">{t.toolUi.input}</label>
          <textarea
            rows={8}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Start typing or paste your text here..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-4 tabular-nums">
            <span>Reading time: ~{liveStats.readingMin} min</span>
            <span>Speaking time: ~{liveStats.speakingMin} min</span>
            <span>X/Twitter (280): {liveStats.chars}/280</span>
            <span>Meta Desc (160): {liveStats.chars}/160</span>
          </div>
          <div className="flex items-center gap-2">
            <CopyButton text={text} />
            <ProcessResetBar onReset={handleReset} />
          </div>
        </div>

        {liveStats.topWords.length > 0 && (
          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Top Word Frequency</p>
            <div className="flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
              {liveStats.topWords.map(([w, count]) => (
                <span key={w}>
                  <strong className="text-slate-900 dark:text-white">{w}</strong> · {count}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Text Comparison (Diff)
  if (slug === 'text-comparison') {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Original Text (A)</label>
            <textarea
              rows={7}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste first text..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Modified Text (B)</label>
            <textarea
              rows={7}
              value={textB}
              onChange={(e) => setTextB(e.target.value)}
              placeholder="Paste second text..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm font-mono"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-4">
          <p className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
            Line Similarity: {diffResult?.similarity ?? 100}%
          </p>
          <ProcessResetBar onReset={handleReset} />
        </div>

        {diffResult && (text || textB) && (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-xs font-mono">
              <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2 text-left w-12">#</th>
                  <th className="px-3 py-2 text-left">Original (A)</th>
                  <th className="px-3 py-2 text-left">Modified (B)</th>
                  <th className="px-3 py-2 text-left w-24">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {diffResult.rows.map((r) => (
                  <tr
                    key={r.num}
                    className={
                      r.status === 'changed'
                        ? 'bg-amber-50/70 dark:bg-amber-950/20'
                        : r.status === 'added'
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/20'
                        : r.status === 'removed'
                        ? 'bg-red-50/70 dark:bg-red-950/20'
                        : ''
                    }
                  >
                    <td className="px-3 py-2 text-slate-500 tabular-nums">{r.num}</td>
                    <td className="px-3 py-2 whitespace-pre-wrap">{r.a || '—'}</td>
                    <td className="px-3 py-2 whitespace-pre-wrap">{r.b || '—'}</td>
                    <td className="px-3 py-2 font-sans font-medium capitalize">{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {slug !== 'lorem-ipsum-generator' && (
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">{t.toolUi.input}</label>
          <textarea
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste or type your text here..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
          />
        </div>
      )}

      {/* Tool-specific controls */}
      {slug === 'case-converter' && (
        <div className="flex flex-wrap gap-2">
          {[
            ['upper', 'UPPERCASE'],
            ['lower', 'lowercase'],
            ['title', 'Title Case'],
            ['sentence', 'Sentence case'],
            ['camel', 'camelCase'],
            ['pascal', 'PascalCase'],
            ['snake', 'snake_case'],
            ['kebab', 'kebab-case'],
            ['alternating', 'aLtErNaTiNg'],
          ].map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => applyCase(mode)}
              className="px-3 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {slug === 'text-reverser' && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => applyReverse('chars')} className="px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer">
            Reverse All Characters
          </button>
          <button type="button" onClick={() => applyReverse('words')} className="px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer">
            Reverse Word Order
          </button>
          <button type="button" onClick={() => applyReverse('eachWord')} className="px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer">
            Reverse Each Word
          </button>
          <button type="button" onClick={() => applyReverse('lines')} className="px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer">
            Reverse Line Order
          </button>
        </div>
      )}

      {slug === 'duplicate-line-remover' && (
        <div className="flex flex-wrap gap-5 text-sm">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} />
            <span>Case sensitive</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={trimSpaces} onChange={(e) => setTrimSpaces(e.target.checked)} />
            <span>Trim line whitespace</span>
          </label>
        </div>
      )}

      {slug === 'text-formatter' && (
        <div className="flex flex-wrap gap-5 text-sm">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={trimSpaces} onChange={(e) => setTrimSpaces(e.target.checked)} />
            <span>Collapse extra spaces</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={removeEmpty} onChange={(e) => setRemoveEmpty(e.target.checked)} />
            <span>Remove empty lines</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={stripHtml} onChange={(e) => setStripHtml(e.target.checked)} />
            <span>Strip HTML tags</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={addLineNums} onChange={(e) => setAddLineNums(e.target.checked)} />
            <span>Add line numbers</span>
          </label>
        </div>
      )}

      {slug === 'text-sorter' && (
        <div className="flex flex-wrap gap-3 items-center">
          <label className="text-xs font-semibold">Sort Order:</label>
          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as typeof sortMode)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
          >
            <option value="az">Alphabetical (A–Z)</option>
            <option value="za">Reverse Alphabetical (Z–A)</option>
            <option value="short">Shortest Line First</option>
            <option value="long">Longest Line First</option>
            <option value="num">Numeric Ascending</option>
            <option value="shuffle">Random Shuffle</option>
          </select>
        </div>
      )}

      {slug === 'find-and-replace' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Find</label>
            <input
              type="text"
              value={findStr}
              onChange={(e) => setFindStr(e.target.value)}
              placeholder="Text or regex pattern"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Replace With</label>
            <input
              type="text"
              value={replaceStr}
              onChange={(e) => setReplaceStr(e.target.value)}
              placeholder="Replacement text"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex gap-5 text-sm sm:col-span-2">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} />
              <span>Case sensitive</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={useRegex} onChange={(e) => setUseRegex(e.target.checked)} />
              <span>Regular Expression (RegExp)</span>
            </label>
          </div>
        </div>
      )}

      {slug === 'lorem-ipsum-generator' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold mb-1">Amount</label>
            <input
              type="number"
              min={1}
              max={50}
              value={loremCount}
              onChange={(e) => setLoremCount(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Unit</label>
            <select
              value={loremUnit}
              onChange={(e) => setLoremUnit(e.target.value as typeof loremUnit)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value="paragraphs">Paragraphs</option>
              <option value="sentences">Sentences</option>
              <option value="words">Words</option>
            </select>
          </div>
          <label className="inline-flex items-center gap-2 pb-2 text-sm cursor-pointer">
            <input type="checkbox" checked={loremHtml} onChange={(e) => setLoremHtml(e.target.checked)} />
            <span>Wrap with &lt;p&gt; tags</span>
          </label>
        </div>
      )}

      <ToolError message={error} />

      <ProcessResetBar
        onProcess={slug === 'case-converter' || slug === 'text-reverser' ? undefined : handleProcess}
        onReset={handleReset}
        extraActions={
          <>
            <CopyButton text={output} />
            <DownloadTextButton text={output} filename={`${slug}.txt`} />
          </>
        }
      />

      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">{t.toolUi.output}</label>
        <textarea
          rows={7}
          readOnly
          value={output}
          placeholder="Processed output will appear here..."
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#081020] px-3.5 py-3 text-sm text-slate-900 dark:text-slate-100"
        />
      </div>
    </div>
  );
}
