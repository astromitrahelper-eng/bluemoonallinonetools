import React, { useEffect, useMemo, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CopyButton, DownloadTextButton, ProcessResetBar, ToolError } from '../components/ToolActions';

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  return {
    r: parseInt(clean.slice(0, 2), 16) || 0,
    g: parseInt(clean.slice(2, 4), 16) || 0,
    b: parseInt(clean.slice(4, 6), 16) || 0,
  };
}

function rgbToHsl(r: number, g: number, b: number) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function luminance(r: number, g: number, b: number) {
  const a = [r, g, b].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

function playBeep() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch {
    // audio optional
  }
}

export function UtilityTools({ slug }: { slug: string }) {
  const { recordToolUse } = useApp();
  const [error, setError] = useState<string | null>(null);

  // 91. QR Scanner
  const [qrDecoded, setQrDecoded] = useState('');
  const [camActive, setCamActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const scanCanvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // 92. Password Strength
  const [checkPwd, setCheckPwd] = useState('');

  // 93. Random Number
  const [rngMin, setRngMin] = useState(1);
  const [rngMax, setRngMax] = useState(100);
  const [rngCount, setRngCount] = useState(5);
  const [rngUnique, setRngUnique] = useState(true);
  const [rngResult, setRngResult] = useState<number[]>([]);

  // 94. Random Password
  const [pwdLen, setPwdLen] = useState(16);
  const [pwdUpper, setPwdUpper] = useState(true);
  const [pwdLower, setPwdLower] = useState(true);
  const [pwdNum, setPwdNum] = useState(true);
  const [pwdSym, setPwdSym] = useState(true);
  const [genPasswords, setGenPasswords] = useState<string[]>([]);

  // 95. Color Picker
  const [hexColor, setHexColor] = useState('#1d4ed8');

  // 96. Image to Base64
  const [b64DataUri, setB64DataUri] = useState('');
  const [b64FileName, setB64FileName] = useState('');

  // 97. File Size Converter
  const [sizeVal, setSizeVal] = useState('1024');
  const [sizeUnit, setSizeUnit] = useState('MB');
  const [sizeMode, setSizeMode] = useState<'decimal' | 'binary'>('decimal');

  // 98. Time Zone Converter
  const [tzInput, setTzInput] = useState(() => new Date().toISOString().slice(0, 16));
  const [sourceTz, setSourceTz] = useState('Asia/Kolkata');

  // 99. Stopwatch
  const [swRunning, setSwRunning] = useState(false);
  const [swElapsed, setSwElapsed] = useState(0);
  const [swLaps, setSwLaps] = useState<number[]>([]);
  const swStartRef = useRef<number>(0);

  // 100. Countdown Timer
  const [cdHours, setCdHours] = useState(0);
  const [cdMins, setCdMins] = useState(5);
  const [cdSecs, setCdSecs] = useState(0);
  const [cdRemaining, setCdRemaining] = useState(300);
  const [cdRunning, setCdRunning] = useState(false);
  const [cdDone, setCdDone] = useState(false);

  // Stop camera on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  // Stopwatch loop
  useEffect(() => {
    if (!swRunning) return;
    swStartRef.current = performance.now() - swElapsed;
    const id = setInterval(() => {
      setSwElapsed(performance.now() - swStartRef.current);
    }, 30);
    return () => clearInterval(id);
  }, [swRunning]);

  // Countdown loop
  useEffect(() => {
    if (!cdRunning) return;
    const id = setInterval(() => {
      setCdRemaining((prev) => {
        if (prev <= 1) {
          setCdRunning(false);
          setCdDone(true);
          playBeep();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [cdRunning]);

  // 91. QR Code Scanner
  if (slug === 'qr-code-scanner') {
    const stopCamera = () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setCamActive(false);
    };

    const startCamera = async () => {
      setError(null);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        streamRef.current = stream;
        setCamActive(true);
        requestAnimationFrame(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play();
          }
        });
        const tick = () => {
          if (!streamRef.current || !videoRef.current || !scanCanvasRef.current) return;
          const v = videoRef.current;
          const c = scanCanvasRef.current;
          if (v.readyState === v.HAVE_ENOUGH_DATA) {
            c.width = v.videoWidth;
            c.height = v.videoHeight;
            const ctx = c.getContext('2d');
            if (ctx) {
              ctx.drawImage(v, 0, 0, c.width, c.height);
              const imgData = ctx.getImageData(0, 0, c.width, c.height);
              const code = jsQR(imgData.data, imgData.width, imgData.height);
              if (code?.data) {
                setQrDecoded(code.data);
                recordToolUse(slug, 'Scanned QR from camera');
                stopCamera();
                return;
              }
            }
          }
          if (streamRef.current) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      } catch {
        setError('Camera permission unavailable or denied. You can upload a QR image instead.');
      }
    };

    const handleQrUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setError(null);
      const reader = new FileReader();
      reader.onload = () => {
        const im = new Image();
        im.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = im.width;
          canvas.height = im.height;
          const ctx = canvas.getContext('2d')!;
          ctx.drawImage(im, 0, 0);
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imgData.data, imgData.width, imgData.height);
          if (code?.data) {
            setQrDecoded(code.data);
            recordToolUse(slug, 'Decoded QR image');
          } else {
            setError('No QR code could be detected in this image.');
          }
        };
        im.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap gap-3">
          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>Upload QR Image</span>
            <input type="file" accept="image/*" onChange={handleQrUpload} className="hidden" />
          </label>
          <button
            type="button"
            onClick={camActive ? stopCamera : startCamera}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            <span>{camActive ? 'Stop Camera' : 'Scan with Camera'}</span>
          </button>
        </div>

        {camActive && (
          <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 max-w-md">
            <video ref={videoRef} playsInline muted className="w-full" />
            <canvas ref={scanCanvasRef} className="hidden" />
          </div>
        )}

        <ToolError message={error} />

        <div>
          <label className="block text-xs font-semibold mb-1">Decoded QR Result</label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input type="text" readOnly value={qrDecoded} placeholder="Scanned URL or text appears here..." className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#081020] px-3.5 py-2.5 text-sm font-mono" />
            <CopyButton text={qrDecoded} />
            {/^(https?:|upi:|mailto:|tel:)/i.test(qrDecoded.trim()) && (
              <a
                href={qrDecoded.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
              >
                Open Link
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 92. Password Strength Checker
  if (slug === 'password-strength-checker') {
    let pool = 0;
    if (/[a-z]/.test(checkPwd)) pool += 26;
    if (/[A-Z]/.test(checkPwd)) pool += 26;
    if (/[0-9]/.test(checkPwd)) pool += 10;
    if (/[^a-zA-Z0-9]/.test(checkPwd)) pool += 32;
    const entropy = checkPwd.length > 0 && pool > 0 ? Math.round(checkPwd.length * Math.log2(pool)) : 0;
    const label = entropy < 28 ? 'Very Weak' : entropy < 45 ? 'Weak' : entropy < 65 ? 'Moderate' : entropy < 85 ? 'Strong' : 'Very Strong';
    const pct = Math.min(100, Math.round((entropy / 100) * 100));

    return (
      <div className="space-y-5">
        <div>
          <label className="block text-xs font-semibold mb-1">Test Password (Evaluated locally in browser)</label>
          <input
            type="text"
            value={checkPwd}
            onChange={(e) => setCheckPwd(e.target.value)}
            placeholder="Enter password to check strength..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-mono"
          />
        </div>
        <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full transition-all ${entropy < 45 ? 'bg-red-600' : entropy < 65 ? 'bg-amber-500' : 'bg-emerald-600'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Strength Rating</p>
            <p className="text-xl font-bold mt-1">{checkPwd ? label : '—'}</p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Estimated Entropy</p>
            <p className="text-xl font-bold tabular-nums mt-1">{entropy} bits</p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Character Length</p>
            <p className="text-xl font-bold tabular-nums mt-1">{checkPwd.length}</p>
          </div>
        </div>
      </div>
    );
  }

  // 93. Random Number Generator
  if (slug === 'random-number-generator') {
    const generateNumbers = () => {
      setError(null);
      const min = Math.min(rngMin, rngMax);
      const max = Math.max(rngMin, rngMax);
      const count = Math.max(1, Math.min(500, rngCount));
      const range = max - min + 1;
      if (rngUnique && count > range) {
        setError(`Cannot pick ${count} unique numbers from a range of ${range}.`);
        return;
      }
      const nums: number[] = [];
      const seen = new Set<number>();
      while (nums.length < count) {
        const arr = new Uint32Array(1);
        crypto.getRandomValues(arr);
        const val = min + (arr[0] % range);
        if (rngUnique && seen.has(val)) continue;
        seen.add(val);
        nums.push(val);
      }
      setRngResult(nums);
      recordToolUse(slug, `Generated ${count} random numbers`);
    };

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Minimum</label>
            <input type="number" value={rngMin} onChange={(e) => setRngMin(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Maximum</label>
            <input type="number" value={rngMax} onChange={(e) => setRngMax(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Quantity</label>
            <input type="number" min={1} max={500} value={rngCount} onChange={(e) => setRngCount(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
          </div>
        </div>
        <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
          <input type="checkbox" checked={rngUnique} onChange={(e) => setRngUnique(e.target.checked)} />
          <span>Unique numbers only (no duplicates)</span>
        </label>
        <ToolError message={error} />
        <ProcessResetBar onProcess={generateNumbers} onReset={() => setRngResult([])} processLabel="Generate Numbers" extraActions={<CopyButton text={rngResult.join(', ')} />} />
        {rngResult.length > 0 && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4 font-mono text-lg font-bold tabular-nums">
            {rngResult.join(', ')}
          </div>
        )}
      </div>
    );
  }

  // 94. Random Password Generator
  if (slug === 'random-password-generator') {
    const generatePwd = () => {
      let charset = '';
      if (pwdUpper) charset += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      if (pwdLower) charset += 'abcdefghijklmnopqrstuvwxyz';
      if (pwdNum) charset += '0123456789';
      if (pwdSym) charset += '!@#$%^&*()-_=+[]{}';
      if (!charset) {
        setError('Select at least one character set.');
        return;
      }
      setError(null);
      const list: string[] = [];
      for (let k = 0; k < 5; k++) {
        const buf = new Uint32Array(pwdLen);
        crypto.getRandomValues(buf);
        let p = '';
        for (let i = 0; i < pwdLen; i++) p += charset[buf[i] % charset.length];
        list.push(p);
      }
      setGenPasswords(list);
      recordToolUse(slug, `Generated ${pwdLen}-char passwords`);
    };

    return (
      <div className="space-y-5">
        <div>
          <label className="block text-xs font-semibold mb-1">Password Length: {pwdLen}</label>
          <input type="range" min={8} max={64} value={pwdLen} onChange={(e) => setPwdLen(Number(e.target.value))} className="w-full" />
        </div>
        <div className="flex flex-wrap gap-5 text-sm">
          <label className="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={pwdUpper} onChange={(e) => setPwdUpper(e.target.checked)} /> Uppercase (A–Z)</label>
          <label className="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={pwdLower} onChange={(e) => setPwdLower(e.target.checked)} /> Lowercase (a–z)</label>
          <label className="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={pwdNum} onChange={(e) => setPwdNum(e.target.checked)} /> Numbers (0–9)</label>
          <label className="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={pwdSym} onChange={(e) => setPwdSym(e.target.checked)} /> Symbols (!@#$)</label>
        </div>
        <ToolError message={error} />
        <ProcessResetBar onProcess={generatePwd} onReset={() => setGenPasswords([])} processLabel="Generate Passwords" />
        {genPasswords.length > 0 && (
          <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
            {genPasswords.map((p, idx) => (
              <div key={idx} className="flex items-center justify-between px-4 py-3 gap-3">
                <code className="text-sm font-mono break-all">{p}</code>
                <CopyButton text={p} />
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // 95. Color Picker
  if (slug === 'color-picker') {
    const { r, g, b } = hexToRgb(hexColor);
    const hsl = rgbToHsl(r, g, b);
    const lum = luminance(r, g, b);
    const contrastWhite = ((1 + 0.05) / (lum + 0.05)).toFixed(2);
    const contrastBlack = ((lum + 0.05) / 0.05).toFixed(2);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-4">
          <input type="color" value={hexColor} onChange={(e) => setHexColor(e.target.value)} className="w-20 h-14 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer" />
          <div>
            <label className="block text-xs font-semibold mb-1">HEX Value</label>
            <input type="text" value={hexColor} onChange={(e) => setHexColor(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500">HEX</p>
              <p className="font-mono font-bold mt-0.5">{hexColor.toUpperCase()}</p>
            </div>
            <CopyButton text={hexColor.toUpperCase()} />
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500">RGB</p>
              <p className="font-mono font-bold mt-0.5">{`rgb(${r}, ${g}, ${b})`}</p>
            </div>
            <CopyButton text={`rgb(${r}, ${g}, ${b})`} />
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500">HSL</p>
              <p className="font-mono font-bold mt-0.5">{`hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`}</p>
            </div>
            <CopyButton text={`hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm tabular-nums">
          <div className="rounded-lg p-4 text-white font-semibold" style={{ backgroundColor: hexColor }}>
            White Text Contrast: {contrastWhite}:1 ({Number(contrastWhite) >= 4.5 ? 'WCAG AA Pass' : 'Low'})
          </div>
          <div className="rounded-lg p-4 text-slate-900 font-semibold border border-slate-200" style={{ backgroundColor: hexColor }}>
            Dark Text Contrast: {contrastBlack}:1 ({Number(contrastBlack) >= 4.5 ? 'WCAG AA Pass' : 'Low'})
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">Shades & Complementary Palette (Click to Select)</p>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {[0.65, 0.82, 1, 1.25, 1.5].map((factor, i) => {
              const shade = `#${[r, g, b]
                .map((c) => {
                  const v = factor <= 1 ? Math.round(c * factor) : Math.round(c + (255 - c) * (factor - 1));
                  return Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0');
                })
                .join('')}`;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setHexColor(shade)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-left cursor-pointer hover:border-blue-600"
                >
                  <div className="h-8 rounded mb-1.5" style={{ backgroundColor: shade }} />
                  <span className="text-[11px] font-mono font-semibold">{shade.toUpperCase()}</span>
                </button>
              );
            })}
            {(() => {
              const comp = `#${[255 - r, 255 - g, 255 - b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
              return (
                <button
                  type="button"
                  onClick={() => setHexColor(comp)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-left cursor-pointer hover:border-blue-600"
                >
                  <div className="h-8 rounded mb-1.5" style={{ backgroundColor: comp }} />
                  <span className="text-[11px] font-mono font-semibold">COMP {comp.toUpperCase()}</span>
                </button>
              );
            })()}
          </div>
        </div>
      </div>
    );
  }

  // 96. Image to Base64
  if (slug === 'image-to-base64') {
    const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (!f) return;
      setB64FileName(f.name);
      const reader = new FileReader();
      reader.onload = () => {
        setB64DataUri(reader.result as string);
        recordToolUse(slug, `Encoded ${f.name} to Base64`);
      };
      reader.readAsDataURL(f);
    };

    return (
      <div className="space-y-5">
        <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 p-6 cursor-pointer">
          <Upload className="w-6 h-6 text-blue-700 dark:text-blue-400 mb-2" />
          <span className="text-sm font-semibold">{b64FileName || 'Select an image to convert to Base64 Data URI'}</span>
          <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
        </label>
        {b64DataUri && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <CopyButton text={b64DataUri} label="Copy Data URI" />
              <CopyButton text={`<img src="${b64DataUri}" alt="${b64FileName}" />`} label="Copy <img> Tag" />
              <DownloadTextButton text={b64DataUri} filename="image-base64.txt" label="Download .txt" />
            </div>
            <textarea rows={7} readOnly value={b64DataUri} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#081020] p-3 text-xs font-mono" />
          </div>
        )}
      </div>
    );
  }

  // 97. File Size Converter
  if (slug === 'file-size-converter') {
    const base = sizeMode === 'decimal' ? 1000 : 1024;
    const units = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const idx = Math.max(0, units.indexOf(sizeUnit));
    const bytes = (Number(sizeVal) || 0) * Math.pow(base, idx);

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Value</label>
            <input type="number" value={sizeVal} onChange={(e) => setSizeVal(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Unit</label>
            <select value={sizeUnit} onChange={(e) => setSizeUnit(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
              {units.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Standard</label>
            <select value={sizeMode} onChange={(e) => setSizeMode(e.target.value as typeof sizeMode)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
              <option value="decimal">Decimal (SI: 1000)</option>
              <option value="binary">Binary (IEC: 1024)</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 tabular-nums">
          {units.map((u, i) => (
            <div key={u} className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500">{u}</p>
              <p className="text-lg font-bold mt-1 break-all">{Number((bytes / Math.pow(base, i)).toFixed(6))}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 98. Time Zone Converter
  if (slug === 'time-zone-converter') {
    const zones = [
      { id: 'Asia/Kolkata', label: 'India (IST · Hojai, Assam)' },
      { id: 'UTC', label: 'UTC (Coordinated Universal Time)' },
      { id: 'America/New_York', label: 'US Eastern (New York)' },
      { id: 'America/Los_Angeles', label: 'US Pacific (Los Angeles)' },
      { id: 'Europe/London', label: 'UK (London)' },
      { id: 'Asia/Dubai', label: 'UAE (Dubai)' },
      { id: 'Asia/Singapore', label: 'Singapore (SGT)' },
      { id: 'Asia/Tokyo', label: 'Japan (Tokyo)' },
    ];
    const parsedDate = useMemo(() => {
      const d = new Date(tzInput);
      return Number.isNaN(d.getTime()) ? new Date() : d;
    }, [tzInput]);

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Date & Time (Local Reference)</label>
            <input type="datetime-local" value={tzInput} onChange={(e) => setTzInput(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Highlight Reference Zone</label>
            <select value={sourceTz} onChange={(e) => setSourceTz(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
              {zones.map((z) => <option key={z.id} value={z.id}>{z.label}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {zones.map((z) => {
            const formatted = new Intl.DateTimeFormat('en-IN', {
              timeZone: z.id,
              dateStyle: 'medium',
              timeStyle: 'short',
            }).format(parsedDate);
            return (
              <div
                key={z.id}
                className={`rounded-lg border p-4 ${
                  z.id === sourceTz ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/30' : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <p className="text-xs text-slate-500 dark:text-slate-400">{z.label}</p>
                <p className="text-sm font-bold tabular-nums mt-1">{formatted}</p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 99. Stopwatch
  if (slug === 'stopwatch') {
    const fmt = (ms: number) => {
      const m = Math.floor(ms / 60000);
      const s = Math.floor((ms % 60000) / 1000);
      const cs = Math.floor((ms % 1000) / 10);
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
    };

    return (
      <div className="space-y-6 text-center">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900 text-white py-10 px-4">
          <p className="font-mono text-5xl sm:text-6xl font-bold tabular-nums">{fmt(swElapsed)}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => setSwRunning((r) => !r)}
            className="px-6 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
          >
            {swRunning ? 'Pause' : swElapsed > 0 ? 'Resume' : 'Start'}
          </button>
          <button
            type="button"
            disabled={!swRunning && swElapsed === 0}
            onClick={() => setSwLaps((l) => [swElapsed, ...l])}
            className="px-5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-semibold disabled:opacity-50 cursor-pointer"
          >
            Lap
          </button>
          <button
            type="button"
            onClick={() => { setSwRunning(false); setSwElapsed(0); setSwLaps([]); }}
            className="px-5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer"
          >
            Reset
          </button>
        </div>
        {swLaps.length > 0 && (
          <div className="max-w-md mx-auto rounded-lg border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800 text-sm font-mono tabular-nums">
            {swLaps.map((lap, i) => (
              <div key={i} className="flex justify-between px-4 py-2">
                <span>Lap {swLaps.length - i}</span>
                <span>{fmt(lap)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // 100. Countdown Timer
  const applyPreset = (secs: number) => {
    setCdRunning(false);
    setCdDone(false);
    setCdHours(Math.floor(secs / 3600));
    setCdMins(Math.floor((secs % 3600) / 60));
    setCdSecs(secs % 60);
    setCdRemaining(secs);
  };

  const hh = Math.floor(cdRemaining / 3600);
  const mm = Math.floor((cdRemaining % 3600) / 60);
  const ss = cdRemaining % 60;

  return (
    <div className="space-y-6 text-center">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900 text-white py-10 px-4">
        <p className="font-mono text-5xl sm:text-6xl font-bold tabular-nums">
          {String(hh).padStart(2, '0')}:{String(mm).padStart(2, '0')}:{String(ss).padStart(2, '0')}
        </p>
        {cdDone && <p className="text-emerald-400 font-semibold mt-3">Time Complete</p>}
      </div>

      <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto">
        <div>
          <label className="block text-xs font-semibold mb-1">Hours</label>
          <input type="number" min={0} max={24} value={cdHours} onChange={(e) => { const v = Math.max(0, Number(e.target.value)); setCdHours(v); setCdRemaining(v * 3600 + cdMins * 60 + cdSecs); }} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-center tabular-nums" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Minutes</label>
          <input type="number" min={0} max={59} value={cdMins} onChange={(e) => { const v = Math.max(0, Number(e.target.value)); setCdMins(v); setCdRemaining(cdHours * 3600 + v * 60 + cdSecs); }} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-center tabular-nums" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Seconds</label>
          <input type="number" min={0} max={59} value={cdSecs} onChange={(e) => { const v = Math.max(0, Number(e.target.value)); setCdSecs(v); setCdRemaining(cdHours * 3600 + cdMins * 60 + v); }} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-center tabular-nums" />
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => applyPreset(60)} className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">1 min</button>
        <button type="button" onClick={() => applyPreset(300)} className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">5 min</button>
        <button type="button" onClick={() => applyPreset(1500)} className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">25 min (Pomodoro)</button>
      </div>

      <div className="flex justify-center gap-3">
        <button
          type="button"
          onClick={() => {
            if (cdRemaining === 0) setCdRemaining(cdHours * 3600 + cdMins * 60 + cdSecs);
            setCdDone(false);
            setCdRunning((r) => !r);
          }}
          className="px-6 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
        >
          {cdRunning ? 'Pause' : 'Start Timer'}
        </button>
        <button
          type="button"
          onClick={() => applyPreset(cdHours * 3600 + cdMins * 60 + cdSecs)}
          className="px-5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer"
        >
          Reset
        </button>
      </div>
    </div>
  );
}
