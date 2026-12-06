import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { CopyButton, DownloadTextButton, ProcessResetBar, ToolError } from '../components/ToolActions';

interface AiToolProps {
  slug: string;
}

const LANGUAGES = [
  'English',
  'Assamese (অসমীয়া)',
  'Hindi (हिन्दी)',
  'Bengali (বাংলা)',
  'Spanish',
  'French',
  'Arabic',
  'German',
  'Japanese',
];

const TONES = ['Professional', 'Friendly', 'Persuasive', 'Academic', 'Concise', 'Creative'];
const LENGTHS = ['Short', 'Medium', 'Detailed'];

export function AiTools({ slug }: AiToolProps) {
  const { t, lang, recordToolUse } = useApp();
  const [input, setInput] = useState('');
  const [context, setContext] = useState('');
  const [tone, setTone] = useState('Professional');
  const [length, setLength] = useState('Medium');
  const [targetLanguage, setTargetLanguage] = useState(lang === 'as' ? 'Assamese (অসমীয়া)' : 'English');
  const [sourceLanguage, setSourceLanguage] = useState('Auto-detect');
  const [format, setFormat] = useState('Bullet Points');
  const [audience, setAudience] = useState('');
  const [keywords, setKeywords] = useState('');
  const [mode, setMode] = useState('Explain Concept');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getPlaceholder = () => {
    switch (slug) {
      case 'ai-text-generator':
        return 'Describe what you want to write (e.g., An introduction about digital entrepreneurship in Assam)...';
      case 'ai-content-writer':
        return 'Describe your product, service, or campaign topic...';
      case 'ai-email-writer':
        return 'Who is the recipient and what is the purpose of the email?';
      case 'ai-blog-writer':
        return 'Enter your blog topic or working title...';
      case 'ai-article-summarizer':
        return 'Paste the article, report, or long notes you want summarized...';
      case 'ai-translation':
        return 'Paste or type text in English, Assamese, or any language to translate...';
      case 'ai-grammar-checker':
        return 'Paste text to proofread and check grammar, spelling, and punctuation...';
      case 'ai-question-answering':
        return 'Ask your question clearly...';
      case 'ai-study-assistant':
        return 'Enter the topic, chapter, or concept you want to study...';
      case 'ai-idea-generator':
        return 'Enter your niche, business goal, or project category...';
      default:
        return 'Enter your prompt or input text...';
    }
  };

  const handleRun = async () => {
    if (!input.trim()) {
      setError('Please enter your input text before processing.');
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
          options: {
            tone: ['ai-text-generator', 'ai-content-writer', 'ai-email-writer', 'ai-blog-writer'].includes(slug)
              ? tone
              : undefined,
            length: ['ai-text-generator', 'ai-blog-writer', 'ai-article-summarizer'].includes(slug) ? length : undefined,
            targetLanguage: ['ai-translation', 'ai-text-generator', 'ai-content-writer', 'ai-study-assistant'].includes(
              slug
            )
              ? targetLanguage
              : undefined,
            sourceLanguage: slug === 'ai-translation' ? sourceLanguage : undefined,
            format: slug === 'ai-article-summarizer' || slug === 'ai-content-writer' ? format : undefined,
            audience: ['ai-content-writer', 'ai-blog-writer', 'ai-idea-generator'].includes(slug) ? audience : undefined,
            keywords: ['ai-content-writer', 'ai-blog-writer'].includes(slug) ? keywords : undefined,
            mode: slug === 'ai-study-assistant' ? mode : undefined,
            context: slug === 'ai-question-answering' && context.trim() ? context : undefined,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate AI output.');
      }
      setOutput(data.output || '');
      recordToolUse(slug, input.slice(0, 60));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI service.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setInput('');
    setContext('');
    setAudience('');
    setKeywords('');
    setOutput('');
    setError(null);
  };

  return (
    <div className="space-y-6">
      {/* Contextual Options */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {['ai-text-generator', 'ai-content-writer', 'ai-email-writer', 'ai-blog-writer'].includes(slug) && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Tone</label>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              {TONES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        )}

        {['ai-text-generator', 'ai-blog-writer', 'ai-article-summarizer'].includes(slug) && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Length</label>
            <select
              value={length}
              onChange={(e) => setLength(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              {LENGTHS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        )}

        {slug === 'ai-translation' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Source Language
            </label>
            <select
              value={sourceLanguage}
              onChange={(e) => setSourceLanguage(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="Auto-detect">Auto-detect</option>
              {LANGUAGES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        )}

        {['ai-translation', 'ai-text-generator', 'ai-content-writer', 'ai-study-assistant'].includes(slug) && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Output Language
            </label>
            <select
              value={targetLanguage}
              onChange={(e) => setTargetLanguage(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              {LANGUAGES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        )}

        {(slug === 'ai-article-summarizer' || slug === 'ai-content-writer') && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Format</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              {slug === 'ai-article-summarizer'
                ? ['Bullet Points', 'Executive Paragraph', 'Key Takeaways + Action Items'].map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))
                : ['Website Copy', 'Product Description', 'Ad Copy', 'Brochure Text'].map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
            </select>
          </div>
        )}

        {slug === 'ai-study-assistant' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Study Mode</label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              {['Explain Concept', 'Structured Study Notes', '5 Flashcards (Q&A)', '5-Question Practice Quiz'].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        )}

        {['ai-content-writer', 'ai-blog-writer', 'ai-idea-generator'].includes(slug) && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Target Audience (Optional)
            </label>
            <input
              type="text"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              placeholder="e.g. Small business owners in Assam"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
        )}

        {['ai-content-writer', 'ai-blog-writer'].includes(slug) && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Keywords (Optional)
            </label>
            <input
              type="text"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="e.g. GST billing, productivity, Assam"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
        )}
      </div>

      {/* Main Input */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
          {t.toolUi.input}
        </label>
        <textarea
          rows={6}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={getPlaceholder()}
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
        />
      </div>

      {slug === 'ai-question-answering' && (
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Reference Context (Optional)
          </label>
          <textarea
            rows={3}
            value={context}
            onChange={(e) => setContext(e.target.value)}
            placeholder="Paste optional reference passage or facts to ground the answer..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
          />
        </div>
      )}

      <ToolError message={error} />

      <ProcessResetBar
        onProcess={handleRun}
        onReset={handleReset}
        loading={loading}
        extraActions={
          <>
            <CopyButton text={output} />
            <DownloadTextButton text={output} filename={`${slug}.txt`} />
          </>
        }
      />

      {/* Output Area */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
          {t.toolUi.output}
        </label>
        <textarea
          rows={10}
          readOnly
          value={output}
          placeholder="AI output will appear here..."
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#081020] px-3.5 py-3 text-sm text-slate-900 dark:text-slate-100 leading-relaxed"
        />
      </div>
    </div>
  );
}
