import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Trash2, Upload } from 'lucide-react';
import { PDFDocument, degrees } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import { useApp } from '../context/AppContext';
import { CopyButton, DownloadTextButton, ProcessResetBar, ToolError, downloadBlobUrl } from '../components/ToolActions';

// Configure local worker bundled by Vite
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function toPdfBlob(bytes: Uint8Array): Blob {
  return new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
}

function parsePageRange(input: string, maxPages: number): number[] {
  const result: number[] = [];
  const parts = input.split(',').map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    if (part.includes('-')) {
      const [a, b] = part.split('-').map((n) => Number(n.trim()));
      if (!Number.isNaN(a) && !Number.isNaN(b)) {
        const start = Math.max(1, Math.min(a, b));
        const end = Math.min(maxPages, Math.max(a, b));
        for (let i = start; i <= end; i++) {
          if (!result.includes(i - 1)) result.push(i - 1);
        }
      }
    } else {
      const num = Number(part);
      if (!Number.isNaN(num) && num >= 1 && num <= maxPages && !result.includes(num - 1)) {
        result.push(num - 1);
      }
    }
  }
  return result;
}

export function PdfTools({ slug }: { slug: string }) {
  const { recordToolUse } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [pageCount, setPageCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Outputs
  const [pdfOutputs, setPdfOutputs] = useState<{ label: string; url: string; size: number }[]>([]);
  const [imageOutputs, setImageOutputs] = useState<{ page: number; url: string }[]>([]);
  const [extractedText, setExtractedText] = useState('');

  // Tool options
  const [rangeInput, setRangeInput] = useState('1-2');
  const [rotateDeg, setRotateDeg] = useState<90 | 180 | 270>(90);
  const [rotatePages, setRotatePages] = useState('all');
  const [pageOrder, setPageOrder] = useState<number[]>([]);
  const [imgPageSize, setImgPageSize] = useState<'a4' | 'letter' | 'fit'>('a4');
  const [imgFormat, setImgFormat] = useState<'image/png' | 'image/jpeg'>('image/png');
  const [compressQuality, setCompressQuality] = useState<'structure' | 'raster-medium' | 'raster-low'>('structure');

  // Metadata Viewer / Editor
  const [metaTitle, setMetaTitle] = useState('');
  const [metaAuthor, setMetaAuthor] = useState('');
  const [metaSubject, setMetaSubject] = useState('');
  const [metaKeywords, setMetaKeywords] = useState('');
  const [metaReadonly, setMetaReadonly] = useState<[string, string][]>([]);

  const isMultiFile = slug === 'pdf-merger' || slug === 'image-to-pdf';
  const acceptTypes = slug === 'image-to-pdf' ? 'image/png,image/jpeg' : 'application/pdf';

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;
    setError(null);
    setPdfOutputs([]);
    setImageOutputs([]);
    setExtractedText('');

    if (isMultiFile) {
      setFiles((prev) => [...prev, ...selected]);
      return;
    }

    const file = selected[0];
    setFiles([file]);

    try {
      const buf = await file.arrayBuffer();
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      const count = doc.getPageCount();
      setPageCount(count);
      setPageOrder(Array.from({ length: count }, (_, i) => i + 1));
      setRangeInput(count > 1 ? `1-${Math.min(2, count)}` : '1');

      if (slug === 'pdf-metadata-viewer') {
        setMetaTitle(doc.getTitle() || '');
        setMetaAuthor(doc.getAuthor() || '');
        setMetaSubject(doc.getSubject() || '');
        setMetaKeywords(doc.getKeywords() || '');
        const firstPage = doc.getPages()[0];
        const size = firstPage ? firstPage.getSize() : { width: 0, height: 0 };
        setMetaReadonly([
          ['File Name', file.name],
          ['File Size', formatBytes(file.size)],
          ['Page Count', String(count)],
          ['First Page Size', `${Math.round(size.width)} × ${Math.round(size.height)} pt`],
          ['Creator', doc.getCreator() || '—'],
          ['Producer', doc.getProducer() || '—'],
          ['Creation Date', doc.getCreationDate()?.toISOString() || '—'],
          ['Modification Date', doc.getModificationDate()?.toISOString() || '—'],
        ]);
      }
    } catch {
      setError('Could not read the PDF file. Ensure it is a valid, uncorrupted PDF.');
    }
  };

  const moveFile = (idx: number, dir: -1 | 1) => {
    setFiles((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleProcess = async () => {
    if (files.length === 0) {
      setError(slug === 'image-to-pdf' ? 'Please upload one or more PNG/JPEG images.' : 'Please upload a PDF file.');
      return;
    }
    setError(null);
    setLoading(true);
    setPdfOutputs([]);
    setImageOutputs([]);
    setExtractedText('');

    try {
      if (slug === 'pdf-merger') {
        if (files.length < 2) throw new Error('Upload at least 2 PDF files to merge.');
        const merged = await PDFDocument.create();
        for (const f of files) {
          const src = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
          const copied = await merged.copyPages(src, src.getPageIndices());
          copied.forEach((p) => merged.addPage(p));
        }
        const bytes = await merged.save();
        const blob = toPdfBlob(bytes);
        setPdfOutputs([{ label: 'merged.pdf', url: URL.createObjectURL(blob), size: blob.size }]);
        recordToolUse(slug, `Merged ${files.length} PDFs`);
      } else if (slug === 'pdf-splitter') {
        const src = await PDFDocument.load(await files[0].arrayBuffer(), { ignoreEncryption: true });
        const total = src.getPageCount();
        const outputs: { label: string; url: string; size: number }[] = [];
        for (let i = 0; i < total; i++) {
          const single = await PDFDocument.create();
          const [p] = await single.copyPages(src, [i]);
          single.addPage(p);
          const bytes = await single.save();
          const blob = toPdfBlob(bytes);
          outputs.push({ label: `page-${i + 1}.pdf`, url: URL.createObjectURL(blob), size: blob.size });
        }
        setPdfOutputs(outputs);
        recordToolUse(slug, `Split into ${total} PDFs`);
      } else if (slug === 'pdf-compressor') {
        const buf = await files[0].arrayBuffer();
        if (compressQuality === 'structure') {
          const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
          doc.setTitle('');
          doc.setSubject('');
          const bytes = await doc.save({ useObjectStreams: true });
          const blob = toPdfBlob(bytes);
          setPdfOutputs([{ label: 'compressed.pdf', url: URL.createObjectURL(blob), size: blob.size }]);
        } else {
          const scale = compressQuality === 'raster-medium' ? 1.25 : 0.85;
          const q = compressQuality === 'raster-medium' ? 0.65 : 0.45;
          const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
          const outDoc = await PDFDocument.create();
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const vp = page.getViewport({ scale });
            const canvas = document.createElement('canvas');
            canvas.width = vp.width;
            canvas.height = vp.height;
            const ctx = canvas.getContext('2d')!;
            await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
            const jpgBytes = await new Promise<ArrayBuffer>((res) =>
              canvas.toBlob((b) => b!.arrayBuffer().then(res), 'image/jpeg', q)
            );
            const embedded = await outDoc.embedJpg(jpgBytes);
            const p = outDoc.addPage([vp.width, vp.height]);
            p.drawImage(embedded, { x: 0, y: 0, width: vp.width, height: vp.height });
          }
          const bytes = await outDoc.save({ useObjectStreams: true });
          const blob = toPdfBlob(bytes);
          setPdfOutputs([{ label: 'compressed.pdf', url: URL.createObjectURL(blob), size: blob.size }]);
        }
        recordToolUse(slug, `Compressed ${files[0].name}`);
      } else if (slug === 'pdf-to-image') {
        const buf = await files[0].arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
        const imgs: { page: number; url: string }[] = [];
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const vp = page.getViewport({ scale: 1.6 });
          const canvas = document.createElement('canvas');
          canvas.width = vp.width;
          canvas.height = vp.height;
          const ctx = canvas.getContext('2d')!;
          await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
          imgs.push({ page: i, url: canvas.toDataURL(imgFormat, 0.92) });
        }
        setImageOutputs(imgs);
        recordToolUse(slug, `Rendered ${imgs.length} pages`);
      } else if (slug === 'image-to-pdf') {
        const doc = await PDFDocument.create();
        for (const f of files) {
          const bytes = await f.arrayBuffer();
          const embedded = f.type === 'image/png' ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
          const pageW = imgPageSize === 'a4' ? 595.28 : imgPageSize === 'letter' ? 612 : embedded.width;
          const pageH = imgPageSize === 'a4' ? 841.89 : imgPageSize === 'letter' ? 792 : embedded.height;
          const page = doc.addPage([pageW, pageH]);
          const margin = imgPageSize === 'fit' ? 0 : 24;
          const availW = pageW - margin * 2;
          const availH = pageH - margin * 2;
          const scale = Math.min(availW / embedded.width, availH / embedded.height);
          const w = embedded.width * scale;
          const h = embedded.height * scale;
          page.drawImage(embedded, {
            x: (pageW - w) / 2,
            y: (pageH - h) / 2,
            width: w,
            height: h,
          });
        }
        const bytes = await doc.save();
        const blob = toPdfBlob(bytes);
        setPdfOutputs([{ label: 'images-to-pdf.pdf', url: URL.createObjectURL(blob), size: blob.size }]);
        recordToolUse(slug, `Converted ${files.length} images to PDF`);
      } else if (slug === 'pdf-page-extractor') {
        const src = await PDFDocument.load(await files[0].arrayBuffer(), { ignoreEncryption: true });
        const indices = parsePageRange(rangeInput, src.getPageCount());
        if (indices.length === 0) throw new Error('Enter valid page numbers or ranges (e.g. 1, 3-5).');
        const out = await PDFDocument.create();
        const copied = await out.copyPages(src, indices);
        copied.forEach((p) => out.addPage(p));
        const bytes = await out.save();
        const blob = toPdfBlob(bytes);
        setPdfOutputs([{ label: 'extracted-pages.pdf', url: URL.createObjectURL(blob), size: blob.size }]);
        recordToolUse(slug, `Extracted ${indices.length} pages`);
      } else if (slug === 'pdf-rotator') {
        const doc = await PDFDocument.load(await files[0].arrayBuffer(), { ignoreEncryption: true });
        const pages = doc.getPages();
        const indices =
          rotatePages.trim().toLowerCase() === 'all' || !rotatePages.trim()
            ? pages.map((_, i) => i)
            : parsePageRange(rotatePages, pages.length);
        indices.forEach((idx) => {
          const cur = pages[idx].getRotation().angle;
          pages[idx].setRotation(degrees((cur + rotateDeg) % 360));
        });
        const bytes = await doc.save();
        const blob = toPdfBlob(bytes);
        setPdfOutputs([{ label: 'rotated.pdf', url: URL.createObjectURL(blob), size: blob.size }]);
        recordToolUse(slug, `Rotated ${indices.length} pages by ${rotateDeg}°`);
      } else if (slug === 'pdf-page-reorder') {
        if (pageOrder.length === 0) throw new Error('Keep at least one page.');
        const src = await PDFDocument.load(await files[0].arrayBuffer(), { ignoreEncryption: true });
        const out = await PDFDocument.create();
        const copied = await out.copyPages(
          src,
          pageOrder.map((p) => p - 1)
        );
        copied.forEach((p) => out.addPage(p));
        const bytes = await out.save();
        const blob = toPdfBlob(bytes);
        setPdfOutputs([{ label: 'reordered.pdf', url: URL.createObjectURL(blob), size: blob.size }]);
        recordToolUse(slug, `Reordered ${pageOrder.length} pages`);
      } else if (slug === 'pdf-text-extractor') {
        const buf = await files[0].arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
        const chunks: string[] = [];
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          const strings = content.items.map((it) => ('str' in it ? it.str : '')).join(' ');
          chunks.push(`--- Page ${i} ---\n${strings}`);
        }
        setExtractedText(chunks.join('\n\n'));
        recordToolUse(slug, `Extracted text from ${pdf.numPages} pages`);
      } else if (slug === 'pdf-metadata-viewer') {
        const doc = await PDFDocument.load(await files[0].arrayBuffer(), { ignoreEncryption: true });
        doc.setTitle(metaTitle);
        doc.setAuthor(metaAuthor);
        doc.setSubject(metaSubject);
        doc.setKeywords(metaKeywords.split(',').map((k) => k.trim()).filter(Boolean));
        const bytes = await doc.save();
        const blob = toPdfBlob(bytes);
        setPdfOutputs([{ label: 'updated-metadata.pdf', url: URL.createObjectURL(blob), size: blob.size }]);
        recordToolUse(slug, 'Updated PDF metadata');
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'PDF processing failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFiles([]);
    setPageCount(0);
    setPageOrder([]);
    setPdfOutputs([]);
    setImageOutputs([]);
    setExtractedText('');
    setError(null);
  };

  return (
    <div className="space-y-6">
      <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 p-6 cursor-pointer hover:border-blue-600 transition-colors">
        <Upload className="w-6 h-6 text-blue-700 dark:text-blue-400 mb-2" />
        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 text-center">
          {slug === 'image-to-pdf'
            ? 'Select one or more PNG / JPEG images'
            : slug === 'pdf-merger'
            ? 'Select 2 or more PDF files to merge'
            : files[0]
            ? `${files[0].name} (${formatBytes(files[0].size)} · ${pageCount} pages)`
            : 'Select a PDF document'}
        </span>
        <input type="file" accept={acceptTypes} multiple={isMultiFile} onChange={handleFileChange} className="hidden" />
      </label>

      {isMultiFile && files.length > 0 && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
          {files.map((f, idx) => (
            <div key={`${f.name}-${idx}`} className="flex items-center justify-between px-4 py-2.5 text-xs sm:text-sm">
              <span className="truncate font-medium">
                {idx + 1}. {f.name} ({formatBytes(f.size)})
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button type="button" onClick={() => moveFile(idx, -1)} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer" title="Move Up"><ArrowUp className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => moveFile(idx, 1)} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer" title="Move Down"><ArrowDown className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => setFiles((p) => p.filter((_, i) => i !== idx))} className="p-1.5 rounded hover:text-red-600 cursor-pointer" title="Remove"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {slug === 'image-to-pdf' && (
        <div>
          <label className="block text-xs font-semibold mb-1">Page Size</label>
          <select value={imgPageSize} onChange={(e) => setImgPageSize(e.target.value as typeof imgPageSize)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
            <option value="a4">A4 (Portrait)</option>
            <option value="letter">US Letter</option>
            <option value="fit">Fit to Image Dimensions</option>
          </select>
        </div>
      )}

      {slug === 'pdf-to-image' && (
        <div>
          <label className="block text-xs font-semibold mb-1">Output Image Format</label>
          <select value={imgFormat} onChange={(e) => setImgFormat(e.target.value as typeof imgFormat)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
            <option value="image/png">PNG (Lossless)</option>
            <option value="image/jpeg">JPEG (Compact)</option>
          </select>
        </div>
      )}

      {slug === 'pdf-compressor' && (
        <div>
          <label className="block text-xs font-semibold mb-1">Compression Mode</label>
          <select value={compressQuality} onChange={(e) => setCompressQuality(e.target.value as typeof compressQuality)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
            <option value="structure">Lossless Structure Optimization (keeps crisp text)</option>
            <option value="raster-medium">Medium Size Reduction (1.25x JPEG repack)</option>
            <option value="raster-low">Maximum Compression (0.85x JPEG repack)</option>
          </select>
        </div>
      )}

      {slug === 'pdf-page-extractor' && pageCount > 0 && (
        <div>
          <label className="block text-xs font-semibold mb-1">Pages to Extract (Total: {pageCount})</label>
          <input type="text" value={rangeInput} onChange={(e) => setRangeInput(e.target.value)} placeholder="e.g. 1, 3-5" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
        </div>
      )}

      {slug === 'pdf-rotator' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Rotation Angle</label>
            <select value={rotateDeg} onChange={(e) => setRotateDeg(Number(e.target.value) as 90 | 180 | 270)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
              <option value={90}>90° Clockwise</option>
              <option value={180}>180° Upside Down</option>
              <option value={270}>270° (90° Counter-Clockwise)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Target Pages ("all" or "1, 3-4")</label>
            <input type="text" value={rotatePages} onChange={(e) => setRotatePages(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
          </div>
        </div>
      )}

      {slug === 'pdf-page-reorder' && pageOrder.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Page Sequence ({pageOrder.length} pages)</span>
            <button type="button" onClick={() => setPageOrder((p) => [...p].reverse())} className="text-xs font-semibold text-blue-700 dark:text-blue-400 cursor-pointer">
              Reverse Order
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {pageOrder.map((pageNum, idx) => (
              <div key={`${pageNum}-${idx}`} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono">
                <span className="font-semibold">P{pageNum}</span>
                <button type="button" onClick={() => idx > 0 && setPageOrder((p) => { const n = [...p]; [n[idx - 1], n[idx]] = [n[idx], n[idx - 1]]; return n; })} className="px-1 hover:text-blue-700 cursor-pointer">←</button>
                <button type="button" onClick={() => idx < pageOrder.length - 1 && setPageOrder((p) => { const n = [...p]; [n[idx + 1], n[idx]] = [n[idx], n[idx + 1]]; return n; })} className="px-1 hover:text-blue-700 cursor-pointer">→</button>
                <button type="button" onClick={() => setPageOrder((p) => p.filter((_, i) => i !== idx))} className="px-1 text-red-600 cursor-pointer">×</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {slug === 'pdf-metadata-viewer' && files.length > 0 && (
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {metaReadonly.map(([k, v]) => (
                  <tr key={k}>
                    <td className="px-4 py-2 font-semibold text-slate-500 w-1/3">{k}</td>
                    <td className="px-4 py-2 font-mono">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Edit Title</label>
              <input type="text" value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Edit Author</label>
              <input type="text" value={metaAuthor} onChange={(e) => setMetaAuthor(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Edit Subject</label>
              <input type="text" value={metaSubject} onChange={(e) => setMetaSubject(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Edit Keywords (comma-separated)</label>
              <input type="text" value={metaKeywords} onChange={(e) => setMetaKeywords(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
          </div>
        </div>
      )}

      <ToolError message={error} />

      <ProcessResetBar
        onProcess={handleProcess}
        onReset={handleReset}
        loading={loading}
        processLabel={slug === 'pdf-metadata-viewer' ? 'Save Updated Metadata PDF' : 'Process PDF'}
      />

      {/* PDF Outputs */}
      {pdfOutputs.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
          {pdfOutputs.map((out, i) => (
            <div key={i} className="flex items-center justify-between px-4 py-3 text-sm">
              <div>
                <span className="font-semibold">{out.label}</span>
                <span className="ml-2 text-xs text-slate-500 tabular-nums">({formatBytes(out.size)})</span>
              </div>
              <button
                type="button"
                onClick={() => downloadBlobUrl(out.url, out.label)}
                className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
              >
                Download PDF
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Rendered Page Images */}
      {imageOutputs.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {imageOutputs.map((img) => (
            <div key={img.page} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-2">
              <img src={img.url} alt={`PDF Page ${img.page}`} className="w-full rounded border border-slate-200 dark:border-slate-800" />
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">Page {img.page}</span>
                <button
                  type="button"
                  onClick={() => downloadBlobUrl(img.url, `page-${img.page}.${imgFormat === 'image/png' ? 'png' : 'jpg'}`)}
                  className="px-3 py-1 rounded bg-blue-700 text-white font-semibold cursor-pointer"
                >
                  Download
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Extracted Text */}
      {extractedText && (
        <div className="space-y-3">
          <div className="flex gap-2">
            <CopyButton text={extractedText} />
            <DownloadTextButton text={extractedText} filename="extracted-pdf-text.txt" />
          </div>
          <textarea rows={10} readOnly value={extractedText} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#081020] p-3.5 text-sm font-mono" />
        </div>
      )}
    </div>
  );
}
