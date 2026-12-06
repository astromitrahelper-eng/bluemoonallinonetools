import React, { useEffect, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CopyButton, DownloadTextButton, ProcessResetBar, ToolError, downloadBlobUrl } from '../components/ToolActions';

interface ImageInfo {
  name: string;
  size: number;
  type: string;
  width: number;
  height: number;
  dataUrl: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function parsePngAndJpegMeta(buf: ArrayBuffer, file: File): Record<string, string> {
  const view = new DataView(buf);
  const meta: Record<string, string> = {
    'File Name': file.name,
    'MIME Type': file.type || 'unknown',
    'File Size': `${file.size.toLocaleString()} bytes (${formatBytes(file.size)})`,
    'Last Modified': new Date(file.lastModified).toISOString(),
  };

  // PNG check
  if (view.byteLength > 24 && view.getUint32(0) === 0x89504e47) {
    meta['Format'] = 'PNG (Portable Network Graphics)';
    meta['Bit Depth'] = String(view.getUint8(24));
    const colorTypes: Record<number, string> = { 0: 'Grayscale', 2: 'RGB', 3: 'Indexed', 4: 'Grayscale+Alpha', 6: 'RGBA' };
    meta['Color Type'] = colorTypes[view.getUint8(25)] || String(view.getUint8(25));
  }

  // JPEG EXIF APP1 check
  if (view.byteLength > 4 && view.getUint16(0) === 0xffd8) {
    meta['Format'] = 'JPEG / JFIF';
    let offset = 2;
    while (offset + 4 < view.byteLength) {
      const marker = view.getUint16(offset);
      offset += 2;
      if (marker === 0xffe1) {
        // APP1 EXIF
        const exifHeader =
          String.fromCharCode(view.getUint8(offset + 2), view.getUint8(offset + 3), view.getUint8(offset + 4), view.getUint8(offset + 5));
        if (exifHeader === 'Exif') {
          meta['EXIF Present'] = 'Yes (APP1)';
          const tiffStart = offset + 8;
          const little = view.getUint16(tiffStart) === 0x4949;
          const ifdOffset = view.getUint32(tiffStart + 4, little);
          const entries = view.getUint16(tiffStart + ifdOffset, little);
          const tagNames: Record<number, string> = {
            0x010f: 'Camera Make',
            0x0110: 'Camera Model',
            0x0112: 'Orientation',
            0x0131: 'Software',
            0x0132: 'Date/Time',
          };
          for (let i = 0; i < Math.min(entries, 40); i++) {
            const entryOff = tiffStart + ifdOffset + 2 + i * 12;
            if (entryOff + 12 > view.byteLength) break;
            const tag = view.getUint16(entryOff, little);
            const type = view.getUint16(entryOff + 2, little);
            const count = view.getUint32(entryOff + 4, little);
            if (tagNames[tag]) {
              if (type === 2 && count > 4) {
                const strOff = tiffStart + view.getUint32(entryOff + 8, little);
                let s = '';
                for (let c = 0; c < count - 1 && strOff + c < view.byteLength; c++) {
                  s += String.fromCharCode(view.getUint8(strOff + c));
                }
                if (s.trim()) meta[tagNames[tag]] = s.trim();
              } else if (type === 3) {
                meta[tagNames[tag]] = String(view.getUint16(entryOff + 8, little));
              }
            }
          }
        }
        break;
      }
      if ((marker & 0xff00) !== 0xff00) break;
      const segLen = view.getUint16(offset);
      offset += segLen;
    }
  }
  return meta;
}

export function ImageTools({ slug }: { slug: string }) {
  const { recordToolUse } = useApp();
  const [imgInfo, setImgInfo] = useState<ImageInfo | null>(null);
  const [outputUrl, setOutputUrl] = useState<string>('');
  const [outputSize, setOutputSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  // Resizer
  const [width, setWidth] = useState(800);
  const [height, setHeight] = useState(600);
  const [lockAspect, setLockAspect] = useState(true);

  // Compressor & Converter
  const [quality, setQuality] = useState(80);
  const [targetFormat, setTargetFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');

  // Cropper
  const [cropX, setCropX] = useState(0);
  const [cropY, setCropY] = useState(0);
  const [cropW, setCropW] = useState(400);
  const [cropH, setCropH] = useState(400);

  // Rotator
  const [angle, setAngle] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);

  // Editor filters
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [grayscale, setGrayscale] = useState(0);
  const [sepia, setSepia] = useState(0);
  const [blur, setBlur] = useState(0);

  // Background remover
  const [bgColor, setBgColor] = useState('#ffffff');
  const [tolerance, setTolerance] = useState(38);
  const bgPickCanvasRef = useRef<HTMLCanvasElement>(null);

  // Format optimizer comparison
  const [optResults, setOptResults] = useState<{ label: string; mime: string; ext: string; size: number; url: string }[]>([]);

  // Watermark
  const [wmText, setWmText] = useState('BLUEMOON CK ENTERPRISES');
  const [wmOpacity, setWmOpacity] = useState(0.45);
  const [wmSize, setWmSize] = useState(32);
  const [wmColor, setWmColor] = useState('#ffffff');
  const [wmPos, setWmPos] = useState<'center' | 'bottom-right' | 'tile'>('bottom-right');

  // Metadata
  const [metaEntries, setMetaEntries] = useState<[string, string][]>([]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPEG, WebP, BMP, GIF).');
      return;
    }
    setError(null);
    setOutputUrl('');
    setOptResults([]);

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const im = new Image();
      im.onload = () => {
        setImgInfo({
          name: file.name,
          size: file.size,
          type: file.type,
          width: im.width,
          height: im.height,
          dataUrl,
        });
        setWidth(im.width);
        setHeight(im.height);
        setCropX(0);
        setCropY(0);
        setCropW(Math.round(im.width * 0.8));
        setCropH(Math.round(im.height * 0.8));
        if (slug === 'image-metadata-viewer') {
          file.arrayBuffer().then((buf) => {
            const parsed = parsePngAndJpegMeta(buf, file);
            parsed['Dimensions'] = `${im.width} × ${im.height} px`;
            parsed['Megapixels'] = `${((im.width * im.height) / 1e6).toFixed(2)} MP`;
            setMetaEntries(Object.entries(parsed));
            recordToolUse(slug, `Inspected ${file.name}`);
          });
        }
      };
      im.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (slug !== 'image-background-remover' || !imgInfo || !bgPickCanvasRef.current) return;
    const canvas = bgPickCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const im = new Image();
    im.onload = () => {
      const scale = Math.min(1, 520 / im.width);
      canvas.width = Math.round(im.width * scale);
      canvas.height = Math.round(im.height * scale);
      ctx.drawImage(im, 0, 0, canvas.width, canvas.height);
    };
    im.src = imgInfo.dataUrl;
  }, [slug, imgInfo]);

  const handleCanvasColorPick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = bgPickCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * canvas.width);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * canvas.height);
    const px = ctx.getImageData(x, y, 1, 1).data;
    const hex = `#${[px[0], px[1], px[2]].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
    setBgColor(hex);
  };

  const processImage = () => {
    if (!imgInfo) {
      setError('Upload an image first.');
      return;
    }
    setError(null);
    const im = new Image();
    im.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let outMime: string = 'image/png';
      let outQual = 0.92;

      if (slug === 'image-resizer') {
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        ctx.drawImage(im, 0, 0, canvas.width, canvas.height);
        outMime = imgInfo.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
      } else if (slug === 'image-compressor') {
        canvas.width = im.width;
        canvas.height = im.height;
        ctx.drawImage(im, 0, 0);
        outMime = targetFormat === 'image/png' ? 'image/webp' : targetFormat;
        outQual = quality / 100;
      } else if (slug === 'image-cropper') {
        const w = Math.max(1, Math.min(cropW, im.width - cropX));
        const h = Math.max(1, Math.min(cropH, im.height - cropY));
        canvas.width = w;
        canvas.height = h;
        ctx.drawImage(im, cropX, cropY, w, h, 0, 0, w, h);
        outMime = 'image/png';
      } else if (slug === 'image-converter') {
        canvas.width = im.width;
        canvas.height = im.height;
        if (targetFormat === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(im, 0, 0);
        outMime = targetFormat;
        outQual = quality / 100;
      } else if (slug === 'image-rotator') {
        const rad = (angle * Math.PI) / 180;
        const sin = Math.abs(Math.sin(rad));
        const cos = Math.abs(Math.cos(rad));
        canvas.width = Math.round(im.width * cos + im.height * sin);
        canvas.height = Math.round(im.width * sin + im.height * cos);
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(rad);
        ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
        ctx.drawImage(im, -im.width / 2, -im.height / 2);
        outMime = 'image/png';
      } else if (slug === 'image-editor') {
        canvas.width = im.width;
        canvas.height = im.height;
        ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) grayscale(${grayscale}%) sepia(${sepia}%) blur(${blur}px)`;
        ctx.drawImage(im, 0, 0);
        outMime = 'image/png';
      } else if (slug === 'image-background-remover') {
        canvas.width = im.width;
        canvas.height = im.height;
        ctx.drawImage(im, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = imgData.data;
        const tr = parseInt(bgColor.slice(1, 3), 16);
        const tg = parseInt(bgColor.slice(3, 5), 16);
        const tb = parseInt(bgColor.slice(5, 7), 16);
        const maxDist = tolerance * 1.75;
        for (let i = 0; i < d.length; i += 4) {
          const dist = Math.sqrt((d[i] - tr) ** 2 + (d[i + 1] - tg) ** 2 + (d[i + 2] - tb) ** 2);
          if (dist <= maxDist) {
            d[i + 3] = dist < maxDist * 0.65 ? 0 : Math.round(((dist - maxDist * 0.65) / (maxDist * 0.35)) * 255);
          }
        }
        ctx.putImageData(imgData, 0, 0);
        outMime = 'image/png';
      } else if (slug === 'image-format-optimizer') {
        canvas.width = im.width;
        canvas.height = im.height;
        ctx.drawImage(im, 0, 0);
        const variants = [
          { label: 'WebP (80%)', mime: 'image/webp', ext: 'webp', q: 0.8 },
          { label: 'JPEG (80%)', mime: 'image/jpeg', ext: 'jpg', q: 0.8 },
          { label: 'JPEG (60%)', mime: 'image/jpeg', ext: 'jpg', q: 0.6 },
          { label: 'PNG (Lossless)', mime: 'image/png', ext: 'png', q: 1 },
        ];
        Promise.all(
          variants.map(
            (v) =>
              new Promise<{ label: string; mime: string; ext: string; size: number; url: string }>((resolve) => {
                canvas.toBlob(
                  (blob) => {
                    const url = blob ? URL.createObjectURL(blob) : '';
                    resolve({ label: v.label, mime: v.mime, ext: v.ext, size: blob?.size || 0, url });
                  },
                  v.mime,
                  v.q
                );
              })
          )
        ).then((results) => {
          setOptResults(results.sort((a, b) => a.size - b.size));
          recordToolUse(slug, `Optimized ${imgInfo.name}`);
        });
        return;
      } else if (slug === 'image-watermark-tool') {
        canvas.width = im.width;
        canvas.height = im.height;
        ctx.drawImage(im, 0, 0);
        ctx.save();
        ctx.globalAlpha = wmOpacity;
        ctx.fillStyle = wmColor;
        ctx.font = `bold ${wmSize}px "Plus Jakarta Sans", sans-serif`;
        if (wmPos === 'center') {
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(wmText, canvas.width / 2, canvas.height / 2);
        } else if (wmPos === 'bottom-right') {
          ctx.textAlign = 'right';
          ctx.textBaseline = 'bottom';
          ctx.fillText(wmText, canvas.width - 24, canvas.height - 24);
        } else {
          ctx.textAlign = 'center';
          ctx.rotate(-0.4);
          for (let y = -canvas.height; y < canvas.height * 2; y += wmSize * 5) {
            for (let x = -canvas.width; x < canvas.width * 2; x += Math.max(240, wmText.length * wmSize * 0.7)) {
              ctx.fillText(wmText, x, y);
            }
          }
        }
        ctx.restore();
        outMime = 'image/png';
      }

      canvas.toBlob(
        (blob) => {
          if (!blob) return;
          if (outputUrl) URL.revokeObjectURL(outputUrl);
          const url = URL.createObjectURL(blob);
          setOutputUrl(url);
          setOutputSize(blob.size);
          recordToolUse(slug, `Processed ${imgInfo.name}`);
        },
        outMime,
        outQual
      );
    };
    im.src = imgInfo.dataUrl;
  };

  const handleReset = () => {
    setImgInfo(null);
    setOutputUrl('');
    setOutputSize(0);
    setOptResults([]);
    setMetaEntries([]);
    setError(null);
    setAngle(0);
    setFlipH(false);
    setFlipV(false);
    setBrightness(100);
    setContrast(100);
    setSaturate(100);
    setGrayscale(0);
    setSepia(0);
    setBlur(0);
  };

  const outExt = slug === 'image-compressor' || slug === 'image-converter' ? (targetFormat === 'image/jpeg' ? 'jpg' : targetFormat === 'image/webp' ? 'webp' : 'png') : 'png';

  return (
    <div className="space-y-6">
      {/* File Dropzone */}
      <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 p-6 cursor-pointer hover:border-blue-600 transition-colors">
        <Upload className="w-6 h-6 text-blue-700 dark:text-blue-400 mb-2" />
        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          {imgInfo ? `${imgInfo.name} (${imgInfo.width}×${imgInfo.height} · ${formatBytes(imgInfo.size)})` : 'Select or drop an image (PNG, JPEG, WebP)'}
        </span>
        <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
      </label>

      {/* Tool Controls */}
      {imgInfo && slug === 'image-resizer' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold mb-1">Width (px)</label>
            <input
              type="number"
              value={width}
              onChange={(e) => {
                const w = Math.max(1, Number(e.target.value));
                setWidth(w);
                if (lockAspect && imgInfo) setHeight(Math.round((w * imgInfo.height) / imgInfo.width));
              }}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Height (px)</label>
            <input
              type="number"
              value={height}
              onChange={(e) => {
                const h = Math.max(1, Number(e.target.value));
                setHeight(h);
                if (lockAspect && imgInfo) setWidth(Math.round((h * imgInfo.width) / imgInfo.height));
              }}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <label className="inline-flex items-center gap-2 pb-2 text-sm cursor-pointer">
            <input type="checkbox" checked={lockAspect} onChange={(e) => setLockAspect(e.target.checked)} />
            <span>Lock aspect ratio</span>
          </label>
        </div>
      )}

      {imgInfo && (slug === 'image-compressor' || slug === 'image-converter') && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Target Format</label>
            <select
              value={targetFormat}
              onChange={(e) => setTargetFormat(e.target.value as typeof targetFormat)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value="image/jpeg">JPEG (.jpg)</option>
              <option value="image/webp">WebP (.webp)</option>
              {slug === 'image-converter' && <option value="image/png">PNG (.png)</option>}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Quality ({quality}%)</label>
            <input type="range" min={10} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full mt-2" />
          </div>
        </div>
      )}

      {imgInfo && slug === 'image-cropper' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => { const s = Math.min(imgInfo.width, imgInfo.height); setCropX(0); setCropY(0); setCropW(s); setCropH(s); }} className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">1:1 Square</button>
            <button type="button" onClick={() => { const h = Math.min(imgInfo.height, Math.round(imgInfo.width * 9 / 16)); setCropX(0); setCropY(0); setCropW(imgInfo.width); setCropH(h); }} className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">16:9 Landscape</button>
            <button type="button" onClick={() => { const h = Math.min(imgInfo.height, Math.round(imgInfo.width * 3 / 4)); setCropX(0); setCropY(0); setCropW(imgInfo.width); setCropH(h); }} className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">4:3 Standard</button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              ['X Offset', cropX, setCropX],
              ['Y Offset', cropY, setCropY],
              ['Crop Width', cropW, setCropW],
              ['Crop Height', cropH, setCropH],
            ].map(([lbl, val, setter]) => (
              <div key={String(lbl)}>
                <label className="block text-xs font-semibold mb-1">{String(lbl)}</label>
                <input
                  type="number"
                  min={0}
                  value={Number(val)}
                  onChange={(e) => (setter as React.Dispatch<React.SetStateAction<number>>)(Math.max(0, Number(e.target.value)))}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {imgInfo && slug === 'image-rotator' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setAngle((a) => (a - 90 + 360) % 360)} className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">Rotate 90° Left</button>
            <button type="button" onClick={() => setAngle((a) => (a + 90) % 360)} className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">Rotate 90° Right</button>
            <button type="button" onClick={() => setAngle((a) => (a + 180) % 360)} className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">180°</button>
            <button type="button" onClick={() => setFlipH((f) => !f)} className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${flipH ? 'bg-blue-700 text-white' : 'border border-slate-200 dark:border-slate-700'}`}>Flip Horizontal</button>
            <button type="button" onClick={() => setFlipV((f) => !f)} className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${flipV ? 'bg-blue-700 text-white' : 'border border-slate-200 dark:border-slate-700'}`}>Flip Vertical</button>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Angle: {angle}°</label>
            <input type="range" min={0} max={359} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full" />
          </div>
        </div>
      )}

      {imgInfo && slug === 'image-editor' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {[
            ['Brightness (%)', brightness, setBrightness, 20, 200],
            ['Contrast (%)', contrast, setContrast, 20, 200],
            ['Saturation (%)', saturate, setSaturate, 0, 200],
            ['Grayscale (%)', grayscale, setGrayscale, 0, 100],
            ['Sepia (%)', sepia, setSepia, 0, 100],
            ['Blur (px)', blur, setBlur, 0, 15],
          ].map(([lbl, val, setter, min, max]) => (
            <div key={String(lbl)}>
              <label className="block text-xs font-semibold mb-1">{String(lbl)}: {Number(val)}</label>
              <input
                type="range"
                min={Number(min)}
                max={Number(max)}
                value={Number(val)}
                onChange={(e) => (setter as React.Dispatch<React.SetStateAction<number>>)(Number(e.target.value))}
                className="w-full"
              />
            </div>
          ))}
        </div>
      )}

      {imgInfo && slug === 'image-background-remover' && (
        <div className="space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Click directly on the preview image below to pick the background color you want to remove, then adjust tolerance.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div className="flex items-center gap-3">
              <label className="text-xs font-semibold">Target Color:</label>
              <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-9 w-14 rounded border border-slate-200 dark:border-slate-700 cursor-pointer" />
              <span className="text-xs font-mono">{bgColor}</span>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Tolerance: {tolerance}</label>
              <input type="range" min={5} max={120} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className="w-full" />
            </div>
          </div>
          <canvas
            ref={bgPickCanvasRef}
            onClick={handleCanvasColorPick}
            className="max-w-full rounded-lg border border-slate-200 dark:border-slate-700 cursor-crosshair"
          />
        </div>
      )}

      {imgInfo && slug === 'image-watermark-tool' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Watermark Text</label>
            <input type="text" value={wmText} onChange={(e) => setWmText(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Position</label>
            <select value={wmPos} onChange={(e) => setWmPos(e.target.value as typeof wmPos)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
              <option value="bottom-right">Bottom Right</option>
              <option value="center">Center</option>
              <option value="tile">Diagonal Tile</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Font Size ({wmSize}px)</label>
            <input type="range" min={14} max={96} value={wmSize} onChange={(e) => setWmSize(Number(e.target.value))} className="w-full mt-2" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Opacity ({Math.round(wmOpacity * 100)}%)</label>
            <input type="range" min={0.1} max={1} step={0.05} value={wmOpacity} onChange={(e) => setWmOpacity(Number(e.target.value))} className="w-full mt-2" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Color</label>
            <input type="color" value={wmColor} onChange={(e) => setWmColor(e.target.value)} className="h-9 w-16 rounded border border-slate-200 dark:border-slate-700 cursor-pointer" />
          </div>
        </div>
      )}

      <ToolError message={error} />

      {slug !== 'image-metadata-viewer' && (
        <ProcessResetBar
          onProcess={processImage}
          onReset={handleReset}
          processLabel={slug === 'image-format-optimizer' ? 'Compare Formats' : 'Process Image'}
        />
      )}

      {/* Metadata Viewer Table */}
      {slug === 'image-metadata-viewer' && metaEntries.length > 0 && (
        <div className="space-y-3">
          <div className="flex gap-2">
            <CopyButton text={JSON.stringify(Object.fromEntries(metaEntries), null, 2)} label="Copy JSON" />
            <DownloadTextButton text={JSON.stringify(Object.fromEntries(metaEntries), null, 2)} filename="image-metadata.json" label="Download JSON" />
            <ProcessResetBar onReset={handleReset} />
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {metaEntries.map(([k, v]) => (
                  <tr key={k}>
                    <td className="px-4 py-2.5 font-semibold text-slate-600 dark:text-slate-400 w-1/3">{k}</td>
                    <td className="px-4 py-2.5 font-mono break-all">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Format Optimizer Table */}
      {optResults.length > 0 && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-xs sm:text-sm tabular-nums">
            <thead className="bg-slate-100 dark:bg-slate-900">
              <tr>
                <th className="px-4 py-2.5 text-left">Format</th>
                <th className="px-4 py-2.5 text-right">Size</th>
                <th className="px-4 py-2.5 text-right">Savings vs Original</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {optResults.map((r) => {
                const savedPct = imgInfo ? (((imgInfo.size - r.size) / imgInfo.size) * 100).toFixed(1) : '0';
                return (
                  <tr key={r.label}>
                    <td className="px-4 py-2.5 font-semibold">{r.label}</td>
                    <td className="px-4 py-2.5 text-right">{formatBytes(r.size)}</td>
                    <td className="px-4 py-2.5 text-right text-emerald-600 dark:text-emerald-400">{savedPct}%</td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => downloadBlobUrl(r.url, `optimized.${r.ext}`)}
                        className="px-3 py-1.5 rounded bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        Download
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Output Preview */}
      {outputUrl && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs sm:text-sm tabular-nums">
              <span className="font-semibold">Processed Output Size:</span> {formatBytes(outputSize)}
              {imgInfo && outputSize > 0 && (
                <span className="ml-2 text-blue-700 dark:text-blue-400 font-semibold">
                  ({(((imgInfo.size - outputSize) / imgInfo.size) * 100).toFixed(1)}% change)
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => downloadBlobUrl(outputUrl, `${slug}.${outExt}`)}
              className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
            >
              Download Processed Image
            </button>
          </div>
          <div className="overflow-auto max-h-96 rounded-lg border border-slate-200 dark:border-slate-800 bg-[repeating-conic-gradient(#e2e8f0_0%_25%,transparent_0%_50%)] dark:bg-[repeating-conic-gradient(#1e293b_0%_25%,transparent_0%_50%)] bg-[length:20px_20px] p-2 flex justify-center">
            <img src={outputUrl} alt="Processed image output" className="max-h-80 object-contain" />
          </div>
        </div>
      )}
    </div>
  );
}
