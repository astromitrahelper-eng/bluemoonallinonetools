import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { useApp } from '../context/AppContext';
import { CopyButton, DownloadTextButton, ProcessResetBar, ToolError, downloadBlobUrl } from '../components/ToolActions';

function formatHtml(raw: string, indentSize: number): string {
  const pad = ' '.repeat(indentSize);
  const tokens = raw.replace(/>\s+</g, '><').trim().split(/(<[^>]+>)/g).filter(Boolean);
  let level = 0;
  const voidTags = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
  const lines: string[] = [];

  for (const token of tokens) {
    if (token.startsWith('</')) {
      level = Math.max(0, level - 1);
      lines.push(`${pad.repeat(level)}${token}`);
    } else if (token.startsWith('<')) {
      const tagMatch = token.match(/^<([a-zA-Z0-9-]+)/);
      const tagName = tagMatch ? tagMatch[1].toLowerCase() : '';
      const isSelfClosing = token.endsWith('/>') || token.startsWith('<!') || token.startsWith('<?') || voidTags.has(tagName);
      lines.push(`${pad.repeat(level)}${token}`);
      if (!isSelfClosing) level += 1;
    } else {
      const text = token.trim();
      if (text) lines.push(`${pad.repeat(level)}${text}`);
    }
  }
  return lines.join('\n');
}

function formatCss(raw: string, indentSize: number): string {
  const pad = ' '.repeat(indentSize);
  const cleaned = raw.replace(/\s+/g, ' ').replace(/\s*([{};:])\s*/g, '$1').trim();
  let out = '';
  let level = 0;
  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (ch === '{') {
      level += 1;
      out += ` {\n${pad.repeat(level)}`;
    } else if (ch === '}') {
      level = Math.max(0, level - 1);
      out = out.trimEnd() + `\n${pad.repeat(level)}}\n`;
      if (level === 0) out += '\n';
    } else if (ch === ';') {
      out += `;\n${pad.repeat(level)}`;
    } else if (ch === ':') {
      out += ': ';
    } else {
      out += ch;
    }
  }
  return out.trim();
}

function formatJs(raw: string, indentSize: number): string {
  const pad = ' '.repeat(indentSize);
  let out = '';
  let level = 0;
  let inStr: string | null = null;
  let escaped = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (inStr) {
      out += ch;
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      inStr = ch;
      out += ch;
    } else if (ch === '{') {
      level += 1;
      out = out.replace(/[ \t]+$/, '') + ` {\n${pad.repeat(level)}`;
    } else if (ch === '}') {
      level = Math.max(0, level - 1);
      out = out.replace(/[ \t\n]+$/, '') + `\n${pad.repeat(level)}}`;
      const next = raw[i + 1];
      if (next && next !== ';' && next !== ',' && next !== ')') {
        out += `\n${pad.repeat(level)}`;
      }
    } else if (ch === ';') {
      out += `;\n${pad.repeat(level)}`;
    } else if (ch === '\n' || ch === '\r') {
      if (!out.endsWith('\n') && !out.endsWith(pad)) {
        out += `\n${pad.repeat(level)}`;
      }
    } else if (ch === ' ' || ch === '\t') {
      if (!out.endsWith(' ') && !out.endsWith('\n')) out += ' ';
    } else {
      out += ch;
    }
  }
  return out
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l, idx, arr) => !(l === '' && arr[idx - 1] === ''))
    .join('\n')
    .trim();
}

export function DeveloperTools({ slug }: { slug: string }) {
  const { t, recordToolUse } = useApp();
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [indent, setIndent] = useState<2 | 4>(2);
  const [urlSafeBase64, setUrlSafeBase64] = useState(false);
  const [urlFullMode, setUrlFullMode] = useState(false);
  const [sortKeys, setSortKeys] = useState(false);

  // QR Code Generator state
  const [qrMode, setQrMode] = useState<'text' | 'wifi' | 'email' | 'phone'>('text');
  const [qrText, setQrText] = useState('https://blumoonckenterprise.org');
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPass, setWifiPass] = useState('');
  const [wifiEnc, setWifiEnc] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [qrSize, setQrSize] = useState(280);
  const [qrFg, setQrFg] = useState('#0B1528');
  const [qrBg, setQrBg] = useState('#FFFFFF');
  const [qrEcl, setQrEcl] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [qrPngUrl, setQrPngUrl] = useState('');
  const [qrSvg, setQrSvg] = useState('');

  // URL Decoder query params table
  const [parsedParams, setParsedParams] = useState<[string, string][]>([]);

  useEffect(() => {
    if (slug !== 'qr-code-generator') return;
    let payload = qrText;
    if (qrMode === 'wifi') {
      payload = `WIFI:T:${wifiEnc};S:${wifiSsid};P:${wifiPass};;`;
    } else if (qrMode === 'email') {
      payload = qrText.startsWith('mailto:') ? qrText : `mailto:${qrText}`;
    } else if (qrMode === 'phone') {
      payload = qrText.startsWith('tel:') ? qrText : `tel:${qrText}`;
    }
    if (!payload.trim()) {
      setQrPngUrl('');
      setQrSvg('');
      return;
    }
    QRCode.toDataURL(payload, {
      width: qrSize,
      margin: 2,
      errorCorrectionLevel: qrEcl,
      color: { dark: qrFg, light: qrBg },
    })
      .then((url) => setQrPngUrl(url))
      .catch(() => {});

    QRCode.toString(payload, {
      type: 'svg',
      width: qrSize,
      margin: 2,
      errorCorrectionLevel: qrEcl,
      color: { dark: qrFg, light: qrBg },
    })
      .then((svg) => setQrSvg(svg))
      .catch(() => {});
  }, [slug, qrMode, qrText, wifiSsid, wifiPass, wifiEnc, qrSize, qrFg, qrBg, qrEcl]);

  const sortJsonKeys = (obj: unknown): unknown => {
    if (Array.isArray(obj)) return obj.map(sortJsonKeys);
    if (obj && typeof obj === 'object') {
      return Object.keys(obj as Record<string, unknown>)
        .sort()
        .reduce((acc: Record<string, unknown>, key) => {
          acc[key] = sortJsonKeys((obj as Record<string, unknown>)[key]);
          return acc;
        }, {});
    }
    return obj;
  };

  const handleProcess = (action: 'format' | 'minify' = 'format') => {
    setError(null);
    setParsedParams([]);
    if (!input.trim()) {
      setError('Please enter input first.');
      return;
    }

    try {
      if (slug === 'html-formatter') {
        const res = action === 'minify' ? input.replace(/>\s+</g, '><').replace(/\s+/g, ' ').trim() : formatHtml(input, indent);
        setOutput(res);
        recordToolUse(slug, `${action} HTML`);
      } else if (slug === 'css-formatter') {
        const res = action === 'minify' ? input.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};:,])\s*/g, '$1').trim() : formatCss(input, indent);
        setOutput(res);
        recordToolUse(slug, `${action} CSS`);
      } else if (slug === 'javascript-formatter') {
        const res = action === 'minify' ? input.replace(/\/\/.*$/gm, '').replace(/\s+/g, ' ').trim() : formatJs(input, indent);
        setOutput(res);
        recordToolUse(slug, `${action} JS`);
      } else if (slug === 'json-formatter') {
        let parsed = JSON.parse(input);
        if (sortKeys) parsed = sortJsonKeys(parsed);
        const res = action === 'minify' ? JSON.stringify(parsed) : JSON.stringify(parsed, null, indent);
        setOutput(res);
        recordToolUse(slug, `${action} JSON`);
      } else if (slug === 'json-validator') {
        const parsed = JSON.parse(input);
        const type = Array.isArray(parsed) ? 'Array' : typeof parsed;
        const keys = parsed && typeof parsed === 'object' ? Object.keys(parsed).length : 0;
        setOutput(`Valid JSON\nRoot Type: ${type}\nTop-level Keys/Items: ${keys}\nBytes: ${new TextEncoder().encode(input).length}`);
        recordToolUse(slug, 'Validated JSON');
      } else if (slug === 'base64-encoder') {
        const bytes = new TextEncoder().encode(input);
        let bin = '';
        bytes.forEach((b) => (bin += String.fromCharCode(b)));
        let b64 = btoa(bin);
        if (urlSafeBase64) b64 = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        setOutput(b64);
        recordToolUse(slug, 'Encoded Base64');
      } else if (slug === 'base64-decoder') {
        let clean = input.trim().replace(/-/g, '+').replace(/_/g, '/');
        while (clean.length % 4 !== 0) clean += '=';
        const bin = atob(clean);
        const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
        setOutput(new TextDecoder().decode(bytes));
        recordToolUse(slug, 'Decoded Base64');
      } else if (slug === 'url-encoder') {
        setOutput(urlFullMode ? encodeURI(input) : encodeURIComponent(input));
        recordToolUse(slug, 'Encoded URL');
      } else if (slug === 'url-decoder') {
        const decoded = urlFullMode ? decodeURI(input) : decodeURIComponent(input);
        setOutput(decoded);
        try {
          const u = new URL(decoded.startsWith('http') ? decoded : `https://example.com?${decoded.replace(/^\?/, '')}`);
          setParsedParams(Array.from(u.searchParams.entries()));
        } catch {
          // optional param extraction
        }
        recordToolUse(slug, 'Decoded URL');
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Invalid input syntax.');
    }
  };

  const handleReset = () => {
    setInput('');
    setOutput('');
    setError(null);
    setParsedParams([]);
  };

  if (slug === 'qr-code-generator') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-7 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(['text', 'wifi', 'email', 'phone'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setQrMode(m)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                  qrMode === m
                    ? 'bg-blue-700 text-white'
                    : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {m === 'text' ? 'URL / Text' : m === 'wifi' ? 'Wi-Fi' : m}
              </button>
            ))}
          </div>

          {qrMode === 'wifi' ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Network Name (SSID)</label>
                <input
                  type="text"
                  value={wifiSsid}
                  onChange={(e) => setWifiSsid(e.target.value)}
                  placeholder="MyWiFi"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Password</label>
                <input
                  type="text"
                  value={wifiPass}
                  onChange={(e) => setWifiPass(e.target.value)}
                  placeholder="Password"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Security</label>
                <select
                  value={wifiEnc}
                  onChange={(e) => setWifiEnc(e.target.value as typeof wifiEnc)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                >
                  <option value="WPA">WPA/WPA2</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">Open</option>
                </select>
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold mb-1">
                {qrMode === 'email' ? 'Email Address' : qrMode === 'phone' ? 'Phone Number' : 'URL or Text'}
              </label>
              <textarea
                rows={3}
                value={qrText}
                onChange={(e) => setQrText(e.target.value)}
                placeholder="Enter URL, text, or contact details..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Size (px)</label>
              <input
                type="number"
                min={120}
                max={800}
                value={qrSize}
                onChange={(e) => setQrSize(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Error Correction</label>
              <select
                value={qrEcl}
                onChange={(e) => setQrEcl(e.target.value as typeof qrEcl)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              >
                <option value="L">L (7%)</option>
                <option value="M">M (15%)</option>
                <option value="Q">Q (25%)</option>
                <option value="H">H (30%)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Foreground</label>
              <input
                type="color"
                value={qrFg}
                onChange={(e) => setQrFg(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Background</label>
              <input
                type="color"
                value={qrBg}
                onChange={(e) => setQrBg(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 cursor-pointer"
              />
            </div>
          </div>
        </div>

        <div className="md:col-span-5 flex flex-col items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-6 gap-4">
          {qrPngUrl ? (
            <img src={qrPngUrl} alt="Generated QR code" className="max-w-[240px] rounded-lg border border-slate-200" />
          ) : (
            <p className="text-xs text-slate-500">Enter content to preview QR code</p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!qrPngUrl}
              onClick={() => {
                downloadBlobUrl(qrPngUrl, 'bluemoon-qr.png');
                recordToolUse(slug, 'Downloaded QR PNG');
              }}
              className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
            >
              Download PNG
            </button>
            <DownloadTextButton text={qrSvg} filename="bluemoon-qr.svg" mimeType="image/svg+xml" label="Download SVG" />
          </div>
        </div>
      </div>
    );
  }

  const isFormatter = ['html-formatter', 'css-formatter', 'javascript-formatter', 'json-formatter'].includes(slug);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4 text-sm">
        {isFormatter && (
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold">Indentation:</label>
            <select
              value={indent}
              onChange={(e) => setIndent(Number(e.target.value) as 2 | 4)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
            >
              <option value={2}>2 Spaces</option>
              <option value={4}>4 Spaces</option>
            </select>
          </div>
        )}
        {slug === 'json-formatter' && (
          <label className="inline-flex items-center gap-2 cursor-pointer text-xs">
            <input type="checkbox" checked={sortKeys} onChange={(e) => setSortKeys(e.target.checked)} />
            <span>Sort keys alphabetically</span>
          </label>
        )}
        {slug === 'base64-encoder' && (
          <label className="inline-flex items-center gap-2 cursor-pointer text-xs">
            <input type="checkbox" checked={urlSafeBase64} onChange={(e) => setUrlSafeBase64(e.target.checked)} />
            <span>URL-safe Base64 (- and _)</span>
          </label>
        )}
        {(slug === 'url-encoder' || slug === 'url-decoder') && (
          <label className="inline-flex items-center gap-2 cursor-pointer text-xs">
            <input type="checkbox" checked={urlFullMode} onChange={(e) => setUrlFullMode(e.target.checked)} />
            <span>Preserve full URL structure (encodeURI / decodeURI)</span>
          </label>
        )}
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">{t.toolUi.input}</label>
        <textarea
          rows={7}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste code or string here..."
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-700"
        />
      </div>

      <ToolError message={error} />

      <ProcessResetBar
        onProcess={() => handleProcess('format')}
        onReset={handleReset}
        processLabel={isFormatter ? 'Format / Beautify' : slug === 'json-validator' ? 'Validate JSON' : t.toolUi.process}
        extraActions={
          <>
            {isFormatter && (
              <button
                type="button"
                onClick={() => handleProcess('minify')}
                className="px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer"
              >
                Minify
              </button>
            )}
            <CopyButton text={output} />
            <DownloadTextButton
              text={output}
              filename={`${slug}.${slug.includes('json') ? 'json' : slug.includes('html') ? 'html' : slug.includes('css') ? 'css' : 'txt'}`}
            />
          </>
        }
      />

      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">{t.toolUi.output}</label>
        <textarea
          rows={8}
          readOnly
          value={output}
          placeholder="Output will appear here..."
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#081020] px-3.5 py-3 text-sm font-mono"
        />
      </div>

      {parsedParams.length > 0 && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-2 bg-slate-100 dark:bg-slate-900 text-xs font-semibold">Parsed Query Parameters</div>
          <table className="w-full text-xs font-mono">
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {parsedParams.map(([k, v], idx) => (
                <tr key={idx}>
                  <td className="px-4 py-2 font-semibold text-blue-700 dark:text-blue-400 w-1/3">{k}</td>
                  <td className="px-4 py-2 break-all">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
