import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Crop,
  RotateCw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import { useApp } from '../context/AppContext';
import { CopyButton, DownloadTextButton, ProcessResetBar, ToolError, downloadBlobUrl } from '../components/ToolActions';

// Configure local worker bundled by Vite
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();

type ScanFilterMode = 'original' | 'grayscale' | 'crisp-scan' | 'bw-threshold' | 'invert';
type PageNumberPos = 'off' | 'bottom-center' | 'bottom-right';
type DragHandle = 'top' | 'bottom' | 'left' | 'right' | 'nw' | 'ne' | 'sw' | 'se';

interface ImageAdjustments {
  cropTop: number;
  cropRight: number;
  cropBottom: number;
  cropLeft: number;
  brightness: number;
  contrast: number;
  filterMode: ScanFilterMode;
  rotation: 0 | 90 | 180 | 270;
}

interface ImagePdfItem extends ImageAdjustments {
  id: string;
  file: File;
  previewUrl: string;
  width: number;
  height: number;
  customized: boolean;
}

interface SavedImgPdfPrefs {
  imgPageSize: 'a4' | 'letter' | 'fit';
  imgOrientation: 'auto' | 'portrait' | 'landscape';
  imgMargin: 0 | 16 | 24 | 42;
  autoApplyAll: boolean;
  brightness: number;
  contrast: number;
  filterMode: ScanFilterMode;
  cropTop: number;
  cropRight: number;
  cropBottom: number;
  cropLeft: number;
  pageNumberPos: PageNumberPos;
}

const IMG_PDF_PREFS_KEY = 'bmck_img_pdf_prefs_v1';

const DEFAULT_IMG_ADJ: ImageAdjustments = {
  cropTop: 0,
  cropRight: 0,
  cropBottom: 0,
  cropLeft: 0,
  brightness: 100,
  contrast: 100,
  filterMode: 'original',
  rotation: 0,
};

function loadSavedImgPrefs(): Partial<SavedImgPdfPrefs> | null {
  try {
    const raw = localStorage.getItem(IMG_PDF_PREFS_KEY);
    return raw ? (JSON.parse(raw) as Partial<SavedImgPdfPrefs>) : null;
  } catch {
    return null;
  }
}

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
  const parts = input
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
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

function resolveTargetIndices(rangeText: string, total: number): number[] {
  const trimmed = rangeText.trim().toLowerCase();
  if (!trimmed || trimmed === 'all') {
    return Array.from({ length: total }, (_, i) => i);
  }
  const parsed = parsePageRange(trimmed, total);
  return parsed.length > 0 ? parsed : Array.from({ length: total }, (_, i) => i);
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : n;
}

function applyCanvasPixelFilters(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  brightness: number,
  contrast: number,
  filterMode: ScanFilterMode
): void {
  if (brightness === 100 && contrast === 100 && filterMode === 'original') return;

  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;
  const bFactor = brightness / 100;
  const cFactor = contrast / 100;

  for (let i = 0; i < d.length; i += 4) {
    let r = d[i] * bFactor;
    let g = d[i + 1] * bFactor;
    let b = d[i + 2] * bFactor;

    if (cFactor !== 1) {
      r = (r - 128) * cFactor + 128;
      g = (g - 128) * cFactor + 128;
      b = (b - 128) * cFactor + 128;
    }

    r = clampByte(r);
    g = clampByte(g);
    b = clampByte(b);

    if (filterMode === 'grayscale') {
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      r = luma;
      g = luma;
      b = luma;
    } else if (filterMode === 'crisp-scan') {
      let luma = 0.299 * r + 0.587 * g + 0.114 * b;
      luma = luma > 205 ? 255 : clampByte((luma - 135) * 1.45 + 135);
      r = luma;
      g = luma;
      b = luma;
    } else if (filterMode === 'bw-threshold') {
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const bw = luma >= 150 ? 255 : 15;
      r = bw;
      g = bw;
      b = bw;
    } else if (filterMode === 'invert') {
      r = 255 - r;
      g = 255 - g;
      b = 255 - b;
    }

    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = b;
  }

  ctx.putImageData(imgData, 0, 0);
}

function cropAndEnhanceCanvas(
  srcCanvas: HTMLCanvasElement,
  cropTop: number,
  cropRight: number,
  cropBottom: number,
  cropLeft: number,
  brightness: number,
  contrast: number,
  filterMode: ScanFilterMode
): HTMLCanvasElement {
  const safeLeft = Math.max(0, Math.min(45, cropLeft));
  const safeRight = Math.max(0, Math.min(90 - safeLeft, cropRight));
  const safeTop = Math.max(0, Math.min(45, cropTop));
  const safeBottom = Math.max(0, Math.min(90 - safeTop, cropBottom));

  const sx = Math.round((safeLeft / 100) * srcCanvas.width);
  const sy = Math.round((safeTop / 100) * srcCanvas.height);
  const sw = Math.max(24, Math.round(((100 - safeLeft - safeRight) / 100) * srcCanvas.width));
  const sh = Math.max(24, Math.round(((100 - safeTop - safeBottom) / 100) * srcCanvas.height));

  const dest = document.createElement('canvas');
  dest.width = sw;
  dest.height = sh;
  const dCtx = dest.getContext('2d')!;
  dCtx.fillStyle = '#ffffff';
  dCtx.fillRect(0, 0, sw, sh);
  dCtx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
  applyCanvasPixelFilters(dCtx, sw, sh, brightness, contrast, filterMode);
  return dest;
}

function drawRotatedImageToCanvas(img: HTMLImageElement, rotation: 0 | 90 | 180 | 270, maxDim?: number): HTMLCanvasElement {
  const swap = rotation === 90 || rotation === 270;
  let w = swap ? img.naturalHeight : img.naturalWidth;
  let h = swap ? img.naturalWidth : img.naturalHeight;
  if (maxDim && (w > maxDim || h > maxDim)) {
    const ratio = Math.min(maxDim / w, maxDim / h);
    w = Math.max(1, Math.round(w * ratio));
    h = Math.max(1, Math.round(h * ratio));
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  const drawW = swap ? h : w;
  const drawH = swap ? w : h;
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
  return canvas;
}

function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image preview.'));
    img.src = url;
  });
}

async function applyPdfPolish(
  doc: PDFDocument,
  options: {
    cropTop: number;
    cropRight: number;
    cropBottom: number;
    cropLeft: number;
    watermarkText: string;
    watermarkOpacity: number;
    pageNumberPos: PageNumberPos;
    applyCropBox?: boolean;
  }
): Promise<void> {
  const { cropTop, cropRight, cropBottom, cropLeft, watermarkText, watermarkOpacity, pageNumberPos, applyCropBox = true } =
    options;
  const hasCrop = cropTop > 0 || cropRight > 0 || cropBottom > 0 || cropLeft > 0;
  const pages = doc.getPages();
  const total = pages.length;

  const font =
    watermarkText.trim() || pageNumberPos !== 'off' ? await doc.embedFont(StandardFonts.HelveticaBold) : null;
  const regularFont = pageNumberPos !== 'off' ? await doc.embedFont(StandardFonts.Helvetica) : null;

  pages.forEach((page, idx) => {
    const box = page.getCropBox() || page.getMediaBox();
    let boxX = box.x;
    let boxY = box.y;
    let boxW = box.width;
    let boxH = box.height;

    if (hasCrop && applyCropBox) {
      const safeLeft = Math.max(0, Math.min(45, cropLeft));
      const safeRight = Math.max(0, Math.min(90 - safeLeft, cropRight));
      const safeTop = Math.max(0, Math.min(45, cropTop));
      const safeBottom = Math.max(0, Math.min(90 - safeTop, cropBottom));

      boxX = box.x + (safeLeft / 100) * box.width;
      boxY = box.y + (safeBottom / 100) * box.height;
      boxW = Math.max(36, box.width * ((100 - safeLeft - safeRight) / 100));
      boxH = Math.max(36, box.height * ((100 - safeTop - safeBottom) / 100));
      page.setCropBox(boxX, boxY, boxW, boxH);
      page.setMediaBox(boxX, boxY, boxW, boxH);
    }

    if (watermarkText.trim() && font) {
      const text = watermarkText.trim();
      const fontSize = Math.max(16, Math.min(44, Math.round(Math.min(boxW, boxH) / Math.max(6, text.length * 0.7))));
      const textW = font.widthOfTextAtSize(text, fontSize);
      page.drawText(text, {
        x: boxX + boxW / 2 - textW * 0.38,
        y: boxY + boxH / 2 - fontSize * 0.6,
        size: fontSize,
        font,
        color: rgb(0.25, 0.35, 0.55),
        opacity: watermarkOpacity,
        rotate: degrees(32),
      });
    }

    if (pageNumberPos !== 'off' && regularFont) {
      const label = `Page ${idx + 1} of ${total}`;
      const size = 9.5;
      const textW = regularFont.widthOfTextAtSize(label, size);
      const marginX = 20;
      const x = pageNumberPos === 'bottom-center' ? boxX + (boxW - textW) / 2 : boxX + boxW - textW - marginX;
      page.drawText(label, {
        x: Math.max(boxX + 8, x),
        y: boxY + 12,
        size,
        font: regularFont,
        color: rgb(0.32, 0.38, 0.48),
        opacity: 0.85,
      });
    }
  });
}

export function PdfTools({ slug }: { slug: string }) {
  const { recordToolUse } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [pageCount, setPageCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Per-image editor state for image-to-pdf
  const [imageItems, setImageItems] = useState<ImagePdfItem[]>([]);
  const [selectedImgIdx, setSelectedImgIdx] = useState(0);
  const [autoApplyAll, setAutoApplyAll] = useState<boolean>(() => loadSavedImgPrefs()?.autoApplyAll ?? false);
  const [prefsSavedNotice, setPrefsSavedNotice] = useState(false);

  // Outputs
  const [pdfOutputs, setPdfOutputs] = useState<{ label: string; url: string; size: number }[]>([]);
  const [imageOutputs, setImageOutputs] = useState<{ page: number; url: string }[]>([]);
  const [extractedText, setExtractedText] = useState('');

  // Standard Tool options
  const [rangeInput, setRangeInput] = useState('1-2');
  const [targetPagesText, setTargetPagesText] = useState('all');
  const [rotateDeg, setRotateDeg] = useState<90 | 180 | 270>(90);
  const [rotatePages, setRotatePages] = useState('all');
  const [pageOrder, setPageOrder] = useState<number[]>([]);

  const initialPrefs = slug === 'image-to-pdf' ? loadSavedImgPrefs() : null;
  const [imgPageSize, setImgPageSize] = useState<'a4' | 'letter' | 'fit'>(() => initialPrefs?.imgPageSize ?? 'a4');
  const [imgOrientation, setImgOrientation] = useState<'auto' | 'portrait' | 'landscape'>(
    () => initialPrefs?.imgOrientation ?? 'auto'
  );
  const [imgMargin, setImgMargin] = useState<0 | 16 | 24 | 42>(() => initialPrefs?.imgMargin ?? 24);
  const [imgFormat, setImgFormat] = useState<'image/png' | 'image/jpeg'>('image/png');
  const [imgScale, setImgScale] = useState<1 | 1.6 | 2.5>(1.6);
  const [compressQuality, setCompressQuality] = useState<'structure' | 'raster-medium' | 'raster-low' | 'custom'>('structure');
  const [customDpiScale, setCustomDpiScale] = useState<0.75 | 1 | 1.25 | 1.5 | 2>(1.25);
  const [customJpegQuality, setCustomJpegQuality] = useState(65);

  // Advanced Crop, Brightness, Contrast, Scan Filter, Watermark & Page Numbers
  const isAdvancedDefaultOpen =
    slug === 'pdf-crop-enhancer' || slug === 'pdf-to-image' || slug === 'image-to-pdf' || slug === 'pdf-compressor';
  const [showAdvanced, setShowAdvanced] = useState(isAdvancedDefaultOpen);

  const [cropTop, setCropTop] = useState<number>(() => initialPrefs?.cropTop ?? 0);
  const [cropRight, setCropRight] = useState<number>(() => initialPrefs?.cropRight ?? 0);
  const [cropBottom, setCropBottom] = useState<number>(() => initialPrefs?.cropBottom ?? 0);
  const [cropLeft, setCropLeft] = useState<number>(() => initialPrefs?.cropLeft ?? 0);

  const [brightness, setBrightness] = useState<number>(() => initialPrefs?.brightness ?? 100);
  const [contrast, setContrast] = useState<number>(() => initialPrefs?.contrast ?? 100);
  const [filterMode, setFilterMode] = useState<ScanFilterMode>(() => initialPrefs?.filterMode ?? 'original');
  const [outputDpiScale, setOutputDpiScale] = useState<1.5 | 2 | 2.5>(2);

  const [watermarkText, setWatermarkText] = useState('');
  const [watermarkOpacity, setWatermarkOpacity] = useState(0.22);
  const [pageNumberPos, setPageNumberPos] = useState<PageNumberPos>(() => initialPrefs?.pageNumberPos ?? 'off');

  // Live Preview State (shared for PDF pages and image-to-pdf selected image)
  const [previewPage, setPreviewPage] = useState(1);
  const [previewSize, setPreviewSize] = useState<{ w: number; h: number } | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const rawPreviewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const visiblePreviewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cropStageRef = useRef<HTMLDivElement | null>(null);
  const pdfDocProxyRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);

  // Metadata Viewer / Editor
  const [metaTitle, setMetaTitle] = useState('');
  const [metaAuthor, setMetaAuthor] = useState('');
  const [metaSubject, setMetaSubject] = useState('');
  const [metaKeywords, setMetaKeywords] = useState('');
  const [metaReadonly, setMetaReadonly] = useState<[string, string][]>([]);

  const isMultiFile = slug === 'pdf-merger' || slug === 'image-to-pdf';
  const acceptTypes = slug === 'image-to-pdf' ? 'image/png,image/jpeg,image/webp' : 'application/pdf';
  const supportsPdfPreview =
    slug === 'pdf-crop-enhancer' || slug === 'pdf-to-image' || slug === 'pdf-compressor' || slug === 'pdf-rotator';
  const supportsPreview = supportsPdfPreview || slug === 'image-to-pdf';
  const supportsBrightness =
    slug === 'pdf-crop-enhancer' || slug === 'pdf-to-image' || slug === 'image-to-pdf' || slug === 'pdf-compressor';
  const supportsCrop = slug !== 'pdf-text-extractor' && slug !== 'pdf-metadata-viewer';
  const supportsPdfPolish =
    slug !== 'pdf-to-image' && slug !== 'pdf-text-extractor' && slug !== 'pdf-metadata-viewer';

  const activeImageItem = slug === 'image-to-pdf' ? imageItems[selectedImgIdx] || null : null;

  // Effective live adjustment values (per-image in image-to-pdf when autoApplyAll is off or customized, otherwise global)
  const activeCropTop = activeImageItem && !autoApplyAll ? activeImageItem.cropTop : cropTop;
  const activeCropRight = activeImageItem && !autoApplyAll ? activeImageItem.cropRight : cropRight;
  const activeCropBottom = activeImageItem && !autoApplyAll ? activeImageItem.cropBottom : cropBottom;
  const activeCropLeft = activeImageItem && !autoApplyAll ? activeImageItem.cropLeft : cropLeft;
  const activeBrightness = activeImageItem && !autoApplyAll ? activeImageItem.brightness : brightness;
  const activeContrast = activeImageItem && !autoApplyAll ? activeImageItem.contrast : contrast;
  const activeFilterMode = activeImageItem && !autoApplyAll ? activeImageItem.filterMode : filterMode;
  const activeRotation = activeImageItem ? activeImageItem.rotation : 0;

  // Helper to update either active image item or global adjustments
  const updateAdjustment = (patch: Partial<ImageAdjustments>) => {
    if (slug === 'image-to-pdf' && !autoApplyAll && activeImageItem) {
      setImageItems((prev) =>
        prev.map((item, idx) =>
          idx === selectedImgIdx ? { ...item, ...patch, customized: true } : item
        )
      );
      return;
    }
    if (typeof patch.cropTop === 'number') setCropTop(patch.cropTop);
    if (typeof patch.cropRight === 'number') setCropRight(patch.cropRight);
    if (typeof patch.cropBottom === 'number') setCropBottom(patch.cropBottom);
    if (typeof patch.cropLeft === 'number') setCropLeft(patch.cropLeft);
    if (typeof patch.brightness === 'number') setBrightness(patch.brightness);
    if (typeof patch.contrast === 'number') setContrast(patch.contrast);
    if (patch.filterMode) setFilterMode(patch.filterMode);

    if (slug === 'image-to-pdf' && autoApplyAll) {
      setImageItems((prev) =>
        prev.map((item, idx) => {
          if (typeof patch.rotation === 'number' && idx === selectedImgIdx) {
            return { ...item, ...patch, customized: false };
          }
          const { rotation: _rot, ...rest } = patch;
          return { ...item, ...rest, customized: false };
        })
      );
    }
  };

  useEffect(() => {
    setShowAdvanced(
      slug === 'pdf-crop-enhancer' || slug === 'pdf-to-image' || slug === 'image-to-pdf' || slug === 'pdf-compressor'
    );
  }, [slug]);

  // Render raw preview page (PDF) OR raw preview image (image-to-pdf) when selection/rotation changes
  useEffect(() => {
    let cancelled = false;
    async function renderPreview() {
      if (slug === 'image-to-pdf') {
        const item = imageItems[selectedImgIdx];
        if (!item) {
          setPreviewSize(null);
          return;
        }
        setPreviewLoading(true);
        try {
          const img = await loadImageFromUrl(item.previewUrl);
          if (cancelled) return;
          const offscreen = drawRotatedImageToCanvas(img, item.rotation, 900);
          rawPreviewCanvasRef.current = offscreen;
          setPreviewSize({ w: offscreen.width, h: offscreen.height });
        } catch {
          setPreviewSize(null);
        } finally {
          if (!cancelled) setPreviewLoading(false);
        }
        return;
      }

      if (!supportsPdfPreview || files.length === 0) {
        setPreviewSize(null);
        return;
      }
      setPreviewLoading(true);
      try {
        if (!pdfDocProxyRef.current) {
          const buf = await files[0].arrayBuffer();
          pdfDocProxyRef.current = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
        }
        const proxy = pdfDocProxyRef.current;
        const safePage = Math.max(1, Math.min(previewPage, proxy.numPages));
        const page = await proxy.getPage(safePage);
        const vp = page.getViewport({ scale: 1.15 });
        const offscreen = document.createElement('canvas');
        offscreen.width = Math.round(vp.width);
        offscreen.height = Math.round(vp.height);
        const oCtx = offscreen.getContext('2d')!;
        oCtx.fillStyle = '#ffffff';
        oCtx.fillRect(0, 0, offscreen.width, offscreen.height);
        await page.render({ canvasContext: oCtx, viewport: vp, canvas: offscreen }).promise;
        if (cancelled) return;
        rawPreviewCanvasRef.current = offscreen;
        setPreviewSize({ w: offscreen.width, h: offscreen.height });
      } catch {
        // Ignore preview error; main processor handles invalid PDFs cleanly
      } finally {
        if (!cancelled) setPreviewLoading(false);
      }
    }
    renderPreview();
    return () => {
      cancelled = true;
    };
  }, [slug, files, previewPage, supportsPdfPreview, imageItems, selectedImgIdx, activeRotation]);

  // Fast 60fps re-paint of visible preview canvas when brightness / contrast / filterMode change
  useEffect(() => {
    const raw = rawPreviewCanvasRef.current;
    const vis = visiblePreviewCanvasRef.current;
    if (!raw || !vis || !previewSize) return;
    vis.width = raw.width;
    vis.height = raw.height;
    const vCtx = vis.getContext('2d');
    if (!vCtx) return;
    vCtx.drawImage(raw, 0, 0);
    applyCanvasPixelFilters(vCtx, vis.width, vis.height, activeBrightness, activeContrast, activeFilterMode);
  }, [previewSize, activeBrightness, activeContrast, activeFilterMode]);

  // Interactive Pointer Drag-to-Crop on Preview Stage
  const startCropDrag = (handle: DragHandle, e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const stage = cropStageRef.current;
    if (!stage) return;

    const latest = {
      top: activeCropTop,
      right: activeCropRight,
      bottom: activeCropBottom,
      left: activeCropLeft,
    };

    const onMove = (ev: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const px = Math.max(0, Math.min(100, ((ev.clientX - rect.left) / rect.width) * 100));
      const py = Math.max(0, Math.min(100, ((ev.clientY - rect.top) / rect.height) * 100));

      const patch: Partial<ImageAdjustments> = {};
      if (handle === 'left' || handle === 'nw' || handle === 'sw') {
        const nextLeft = Math.round(Math.max(0, Math.min(45, Math.min(90 - latest.right, px))));
        latest.left = nextLeft;
        patch.cropLeft = nextLeft;
      }
      if (handle === 'right' || handle === 'ne' || handle === 'se') {
        const nextRight = Math.round(Math.max(0, Math.min(45, Math.min(90 - latest.left, 100 - px))));
        latest.right = nextRight;
        patch.cropRight = nextRight;
      }
      if (handle === 'top' || handle === 'nw' || handle === 'ne') {
        const nextTop = Math.round(Math.max(0, Math.min(45, Math.min(90 - latest.bottom, py))));
        latest.top = nextTop;
        patch.cropTop = nextTop;
      }
      if (handle === 'bottom' || handle === 'sw' || handle === 'se') {
        const nextBottom = Math.round(Math.max(0, Math.min(45, Math.min(90 - latest.top, 100 - py))));
        latest.bottom = nextBottom;
        patch.cropBottom = nextBottom;
      }
      updateAdjustment(patch);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const resetCurrentAdjustments = () => {
    if (slug === 'image-to-pdf' && !autoApplyAll && activeImageItem) {
      updateAdjustment({ ...DEFAULT_IMG_ADJ });
      return;
    }
    setCropTop(0);
    setCropRight(0);
    setCropBottom(0);
    setCropLeft(0);
    setBrightness(100);
    setContrast(100);
    setFilterMode('original');
    setWatermarkText('');
    setWatermarkOpacity(0.22);
    setPageNumberPos('off');
    if (slug === 'image-to-pdf') {
      setImageItems((prev) => prev.map((it) => ({ ...it, ...DEFAULT_IMG_ADJ, customized: false })));
    }
  };

  const applyUniformCrop = (pct: number) => {
    updateAdjustment({
      cropTop: pct,
      cropRight: pct,
      cropBottom: pct,
      cropLeft: pct,
    });
  };

  const applyAutoScanPreset = () => {
    updateAdjustment({
      brightness: 112,
      contrast: 128,
      filterMode: 'crisp-scan',
      cropTop: activeCropTop === 0 ? 4 : activeCropTop,
      cropRight: activeCropRight === 0 ? 4 : activeCropRight,
      cropBottom: activeCropBottom === 0 ? 4 : activeCropBottom,
      cropLeft: activeCropLeft === 0 ? 4 : activeCropLeft,
    });
  };

  const applyCurrentToAllImages = () => {
    const snap: ImageAdjustments = {
      cropTop: activeCropTop,
      cropRight: activeCropRight,
      cropBottom: activeCropBottom,
      cropLeft: activeCropLeft,
      brightness: activeBrightness,
      contrast: activeContrast,
      filterMode: activeFilterMode,
      rotation: 0,
    };
    setCropTop(snap.cropTop);
    setCropRight(snap.cropRight);
    setCropBottom(snap.cropBottom);
    setCropLeft(snap.cropLeft);
    setBrightness(snap.brightness);
    setContrast(snap.contrast);
    setFilterMode(snap.filterMode);
    setImageItems((prev) =>
      prev.map((item) => ({
        ...item,
        cropTop: snap.cropTop,
        cropRight: snap.cropRight,
        cropBottom: snap.cropBottom,
        cropLeft: snap.cropLeft,
        brightness: snap.brightness,
        contrast: snap.contrast,
        filterMode: snap.filterMode,
        customized: false,
      }))
    );
  };

  const saveUserImagePrefs = () => {
    try {
      const payload: SavedImgPdfPrefs = {
        imgPageSize,
        imgOrientation,
        imgMargin,
        autoApplyAll,
        brightness: activeBrightness,
        contrast: activeContrast,
        filterMode: activeFilterMode,
        cropTop: activeCropTop,
        cropRight: activeCropRight,
        cropBottom: activeCropBottom,
        cropLeft: activeCropLeft,
        pageNumberPos,
      };
      localStorage.setItem(IMG_PDF_PREFS_KEY, JSON.stringify(payload));
      setPrefsSavedNotice(true);
      setTimeout(() => setPrefsSavedNotice(false), 2600);
    } catch {
      // Ignore storage failures in private browsing
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;
    setError(null);
    setPdfOutputs([]);
    setImageOutputs([]);
    setExtractedText('');

    if (slug === 'image-to-pdf') {
      const basePrefs = loadSavedImgPrefs();
      const seedTop = autoApplyAll ? cropTop : (basePrefs?.cropTop ?? 0);
      const seedRight = autoApplyAll ? cropRight : (basePrefs?.cropRight ?? 0);
      const seedBottom = autoApplyAll ? cropBottom : (basePrefs?.cropBottom ?? 0);
      const seedLeft = autoApplyAll ? cropLeft : (basePrefs?.cropLeft ?? 0);
      const seedBri = autoApplyAll ? brightness : (basePrefs?.brightness ?? 100);
      const seedCon = autoApplyAll ? contrast : (basePrefs?.contrast ?? 100);
      const seedFilter = autoApplyAll ? filterMode : (basePrefs?.filterMode ?? 'original');

      const newItems: ImagePdfItem[] = await Promise.all(
        selected.map(async (file) => {
          const previewUrl = URL.createObjectURL(file);
          let width = 0;
          let height = 0;
          try {
            const img = await loadImageFromUrl(previewUrl);
            width = img.naturalWidth;
            height = img.naturalHeight;
          } catch {
            // Keep 0x0 fallback
          }
          return {
            id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            file,
            previewUrl,
            width,
            height,
            cropTop: seedTop,
            cropRight: seedRight,
            cropBottom: seedBottom,
            cropLeft: seedLeft,
            brightness: seedBri,
            contrast: seedCon,
            filterMode: seedFilter,
            rotation: 0 as const,
            customized: false,
          };
        })
      );

      setImageItems((prev) => [...prev, ...newItems]);
      setFiles((prev) => [...prev, ...selected]);
      e.target.value = '';
      return;
    }

    if (isMultiFile) {
      setFiles((prev) => [...prev, ...selected]);
      e.target.value = '';
      return;
    }

    pdfDocProxyRef.current = null;
    rawPreviewCanvasRef.current = null;
    setPreviewPage(1);
    const file = selected[0];
    setFiles([file]);

    try {
      const buf = await file.arrayBuffer();
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      const count = doc.getPageCount();
      setPageCount(count);
      setPageOrder(Array.from({ length: count }, (_, i) => i + 1));
      setRangeInput(count > 1 ? `1-${Math.min(2, count)}` : '1');
      setTargetPagesText('all');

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
    if (slug === 'image-to-pdf') {
      setImageItems((prev) => {
        const next = [...prev];
        const target = idx + dir;
        if (target < 0 || target >= next.length) return prev;
        [next[idx], next[target]] = [next[target], next[idx]];
        return next;
      });
      if (selectedImgIdx === idx) {
        setSelectedImgIdx(Math.max(0, Math.min(imageItems.length - 1, idx + dir)));
      }
    }
  };

  const removeFileAt = (idx: number) => {
    if (slug === 'image-to-pdf') {
      const target = imageItems[idx];
      if (target) URL.revokeObjectURL(target.previewUrl);
      const nextItems = imageItems.filter((_, i) => i !== idx);
      setImageItems(nextItems);
      setFiles(nextItems.map((it) => it.file));
      if (selectedImgIdx >= nextItems.length) {
        setSelectedImgIdx(Math.max(0, nextItems.length - 1));
      }
      return;
    }
    setFiles((p) => p.filter((_, i) => i !== idx));
  };

  const handleProcess = async () => {
    if (slug === 'image-to-pdf' ? imageItems.length === 0 : files.length === 0) {
      setError(slug === 'image-to-pdf' ? 'Please upload one or more PNG/JPEG/WebP images.' : 'Please upload a PDF file.');
      return;
    }
    setError(null);
    setLoading(true);
    setPdfOutputs([]);
    setImageOutputs([]);
    setExtractedText('');

    const hasCrop = cropTop > 0 || cropRight > 0 || cropBottom > 0 || cropLeft > 0;
    const hasVisualFilter = brightness !== 100 || contrast !== 100 || filterMode !== 'original';

    try {
      if (slug === 'pdf-crop-enhancer') {
        const buf = await files[0].arrayBuffer();
        const srcDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
        const total = srcDoc.getPageCount();
        const targetIndices = resolveTargetIndices(targetPagesText, total);

        const allZeroRotation = targetIndices.every((idx) => srcDoc.getPage(idx).getRotation().angle % 360 === 0);

        if (!hasVisualFilter && allZeroRotation) {
          const outDoc = await PDFDocument.create();
          const copied = await outDoc.copyPages(srcDoc, targetIndices);
          copied.forEach((p) => outDoc.addPage(p));
          await applyPdfPolish(outDoc, {
            cropTop,
            cropRight,
            cropBottom,
            cropLeft,
            watermarkText,
            watermarkOpacity,
            pageNumberPos,
            applyCropBox: true,
          });
          const bytes = await outDoc.save({ useObjectStreams: true });
          const blob = toPdfBlob(bytes);
          setPdfOutputs([{ label: 'cropped-enhanced.pdf', url: URL.createObjectURL(blob), size: blob.size }]);
        } else {
          const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
          const outDoc = await PDFDocument.create();
          for (const zeroIdx of targetIndices) {
            const page = await pdf.getPage(zeroIdx + 1);
            const vp = page.getViewport({ scale: outputDpiScale });
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(vp.width);
            canvas.height = Math.round(vp.height);
            const ctx = canvas.getContext('2d')!;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;

            const processedCanvas = cropAndEnhanceCanvas(
              canvas,
              cropTop,
              cropRight,
              cropBottom,
              cropLeft,
              brightness,
              contrast,
              filterMode
            );
            const jpgBytes = await new Promise<ArrayBuffer>((res) =>
              processedCanvas.toBlob((b) => b!.arrayBuffer().then(res), 'image/jpeg', 0.9)
            );
            const embedded = await outDoc.embedJpg(jpgBytes);
            const ptW = processedCanvas.width / outputDpiScale;
            const ptH = processedCanvas.height / outputDpiScale;
            const p = outDoc.addPage([ptW, ptH]);
            p.drawImage(embedded, { x: 0, y: 0, width: ptW, height: ptH });
          }

          await applyPdfPolish(outDoc, {
            cropTop: 0,
            cropRight: 0,
            cropBottom: 0,
            cropLeft: 0,
            watermarkText,
            watermarkOpacity,
            pageNumberPos,
            applyCropBox: false,
          });
          const bytes = await outDoc.save({ useObjectStreams: true });
          const blob = toPdfBlob(bytes);
          setPdfOutputs([{ label: 'cropped-enhanced.pdf', url: URL.createObjectURL(blob), size: blob.size }]);
        }
        recordToolUse(slug, `Enhanced ${targetIndices.length} PDF pages`);
      } else if (slug === 'pdf-merger') {
        if (files.length < 2) throw new Error('Upload at least 2 PDF files to merge.');
        const merged = await PDFDocument.create();
        for (const f of files) {
          const src = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
          const copied = await merged.copyPages(src, src.getPageIndices());
          copied.forEach((p) => merged.addPage(p));
        }
        await applyPdfPolish(merged, {
          cropTop,
          cropRight,
          cropBottom,
          cropLeft,
          watermarkText,
          watermarkOpacity,
          pageNumberPos,
        });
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
          await applyPdfPolish(single, {
            cropTop,
            cropRight,
            cropBottom,
            cropLeft,
            watermarkText,
            watermarkOpacity,
            pageNumberPos,
          });
          const bytes = await single.save();
          const blob = toPdfBlob(bytes);
          outputs.push({ label: `page-${i + 1}.pdf`, url: URL.createObjectURL(blob), size: blob.size });
        }
        setPdfOutputs(outputs);
        recordToolUse(slug, `Split into ${total} PDFs`);
      } else if (slug === 'pdf-compressor') {
        const buf = await files[0].arrayBuffer();
        const needRaster = compressQuality !== 'structure' || hasVisualFilter;
        if (!needRaster) {
          const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
          doc.setTitle('');
          doc.setSubject('');
          await applyPdfPolish(doc, {
            cropTop,
            cropRight,
            cropBottom,
            cropLeft,
            watermarkText,
            watermarkOpacity,
            pageNumberPos,
          });
          const bytes = await doc.save({ useObjectStreams: true });
          const blob = toPdfBlob(bytes);
          setPdfOutputs([{ label: 'compressed.pdf', url: URL.createObjectURL(blob), size: blob.size }]);
        } else {
          const scale =
            compressQuality === 'custom'
              ? customDpiScale
              : compressQuality === 'raster-medium'
              ? 1.25
              : compressQuality === 'raster-low'
              ? 0.85
              : 1.5;
          const q =
            compressQuality === 'custom'
              ? customJpegQuality / 100
              : compressQuality === 'raster-medium'
              ? 0.65
              : compressQuality === 'raster-low'
              ? 0.45
              : 0.82;
          const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
          const outDoc = await PDFDocument.create();
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const vp = page.getViewport({ scale });
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(vp.width);
            canvas.height = Math.round(vp.height);
            const ctx = canvas.getContext('2d')!;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;

            const finalCanvas =
              hasCrop || hasVisualFilter
                ? cropAndEnhanceCanvas(canvas, cropTop, cropRight, cropBottom, cropLeft, brightness, contrast, filterMode)
                : canvas;

            const jpgBytes = await new Promise<ArrayBuffer>((res) =>
              finalCanvas.toBlob((b) => b!.arrayBuffer().then(res), 'image/jpeg', q)
            );
            const embedded = await outDoc.embedJpg(jpgBytes);
            const p = outDoc.addPage([finalCanvas.width, finalCanvas.height]);
            p.drawImage(embedded, { x: 0, y: 0, width: finalCanvas.width, height: finalCanvas.height });
          }
          await applyPdfPolish(outDoc, {
            cropTop: 0,
            cropRight: 0,
            cropBottom: 0,
            cropLeft: 0,
            watermarkText,
            watermarkOpacity,
            pageNumberPos,
            applyCropBox: false,
          });
          const bytes = await outDoc.save({ useObjectStreams: true });
          const blob = toPdfBlob(bytes);
          setPdfOutputs([{ label: 'compressed.pdf', url: URL.createObjectURL(blob), size: blob.size }]);
        }
        recordToolUse(slug, `Compressed ${files[0].name}`);
      } else if (slug === 'pdf-to-image') {
        const buf = await files[0].arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
        const targetIndices = resolveTargetIndices(targetPagesText, pdf.numPages);
        const imgs: { page: number; url: string }[] = [];
        for (const zeroIdx of targetIndices) {
          const pageNum = zeroIdx + 1;
          const page = await pdf.getPage(pageNum);
          const vp = page.getViewport({ scale: imgScale });
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(vp.width);
          canvas.height = Math.round(vp.height);
          const ctx = canvas.getContext('2d')!;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;

          const finalCanvas =
            hasCrop || hasVisualFilter
              ? cropAndEnhanceCanvas(canvas, cropTop, cropRight, cropBottom, cropLeft, brightness, contrast, filterMode)
              : canvas;

          imgs.push({ page: pageNum, url: finalCanvas.toDataURL(imgFormat, 0.92) });
        }
        setImageOutputs(imgs);
        recordToolUse(slug, `Rendered ${imgs.length} pages`);
      } else if (slug === 'image-to-pdf') {
        const doc = await PDFDocument.create();
        for (const item of imageItems) {
          const effTop = autoApplyAll ? cropTop : item.cropTop;
          const effRight = autoApplyAll ? cropRight : item.cropRight;
          const effBottom = autoApplyAll ? cropBottom : item.cropBottom;
          const effLeft = autoApplyAll ? cropLeft : item.cropLeft;
          const effBri = autoApplyAll ? brightness : item.brightness;
          const effCon = autoApplyAll ? contrast : item.contrast;
          const effFilter = autoApplyAll ? filterMode : item.filterMode;

          const itemHasCrop = effTop > 0 || effRight > 0 || effBottom > 0 || effLeft > 0;
          const itemHasFilter = effBri !== 100 || effCon !== 100 || effFilter !== 'original';
          const needsCanvas =
            itemHasCrop ||
            itemHasFilter ||
            item.rotation !== 0 ||
            item.file.type === 'image/webp' ||
            (item.file.type !== 'image/png' && item.file.type !== 'image/jpeg');

          let embedded;
          if (!needsCanvas) {
            const bytes = await item.file.arrayBuffer();
            embedded = item.file.type === 'image/png' ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
          } else {
            const img = await loadImageFromUrl(item.previewUrl);
            const rotatedCanvas = drawRotatedImageToCanvas(img, item.rotation);
            const finalCanvas = cropAndEnhanceCanvas(
              rotatedCanvas,
              effTop,
              effRight,
              effBottom,
              effLeft,
              effBri,
              effCon,
              effFilter
            );
            const jpgBytes = await new Promise<ArrayBuffer>((res) =>
              finalCanvas.toBlob((b) => b!.arrayBuffer().then(res), 'image/jpeg', 0.92)
            );
            embedded = await doc.embedJpg(jpgBytes);
          }

          let pageW = imgPageSize === 'a4' ? 595.28 : imgPageSize === 'letter' ? 612 : embedded.width;
          let pageH = imgPageSize === 'a4' ? 841.89 : imgPageSize === 'letter' ? 792 : embedded.height;

          if (imgPageSize !== 'fit') {
            const wantLandscape =
              imgOrientation === 'landscape' || (imgOrientation === 'auto' && embedded.width > embedded.height);
            if (wantLandscape && pageH > pageW) {
              [pageW, pageH] = [pageH, pageW];
            } else if (!wantLandscape && pageW > pageH) {
              [pageW, pageH] = [pageH, pageW];
            }
          }

          const page = doc.addPage([pageW, pageH]);
          const margin = imgPageSize === 'fit' ? 0 : imgMargin;
          const availW = Math.max(20, pageW - margin * 2);
          const availH = Math.max(20, pageH - margin * 2);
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
        await applyPdfPolish(doc, {
          cropTop: 0,
          cropRight: 0,
          cropBottom: 0,
          cropLeft: 0,
          watermarkText,
          watermarkOpacity,
          pageNumberPos,
          applyCropBox: false,
        });
        const bytes = await doc.save();
        const blob = toPdfBlob(bytes);
        setPdfOutputs([{ label: 'images-to-pdf.pdf', url: URL.createObjectURL(blob), size: blob.size }]);
        recordToolUse(slug, `Converted ${imageItems.length} images to PDF`);
      } else if (slug === 'pdf-page-extractor') {
        const src = await PDFDocument.load(await files[0].arrayBuffer(), { ignoreEncryption: true });
        const indices = parsePageRange(rangeInput, src.getPageCount());
        if (indices.length === 0) throw new Error('Enter valid page numbers or ranges (e.g. 1, 3-5).');
        const out = await PDFDocument.create();
        const copied = await out.copyPages(src, indices);
        copied.forEach((p) => out.addPage(p));
        await applyPdfPolish(out, {
          cropTop,
          cropRight,
          cropBottom,
          cropLeft,
          watermarkText,
          watermarkOpacity,
          pageNumberPos,
        });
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
        await applyPdfPolish(doc, {
          cropTop,
          cropRight,
          cropBottom,
          cropLeft,
          watermarkText,
          watermarkOpacity,
          pageNumberPos,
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
        await applyPdfPolish(out, {
          cropTop,
          cropRight,
          cropBottom,
          cropLeft,
          watermarkText,
          watermarkOpacity,
          pageNumberPos,
        });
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
        doc.setKeywords(
          metaKeywords
            .split(',')
            .map((k) => k.trim())
            .filter(Boolean)
        );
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
    imageItems.forEach((it) => URL.revokeObjectURL(it.previewUrl));
    setImageItems([]);
    setSelectedImgIdx(0);
    setFiles([]);
    setPageCount(0);
    setPageOrder([]);
    setPdfOutputs([]);
    setImageOutputs([]);
    setExtractedText('');
    setPreviewSize(null);
    pdfDocProxyRef.current = null;
    rawPreviewCanvasRef.current = null;
    resetCurrentAdjustments();
    setError(null);
  };

  const hasCropOverlay = activeCropTop > 0 || activeCropRight > 0 || activeCropBottom > 0 || activeCropLeft > 0;
  const canShowStage =
    (slug === 'image-to-pdf' && imageItems.length > 0) ||
    (supportsPdfPreview && files.length > 0 && pageCount > 0);

  return (
    <div className="space-y-6">
      <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 p-6 cursor-pointer hover:border-blue-600 transition-colors">
        <Upload className="w-6 h-6 text-blue-700 dark:text-blue-400 mb-2" />
        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 text-center">
          {slug === 'image-to-pdf'
            ? imageItems.length > 0
              ? `Add more images (${imageItems.length} loaded — click thumbnails below to crop/edit individually)`
              : 'Select one or more PNG / JPEG / WebP images'
            : slug === 'pdf-merger'
            ? 'Select 2 or more PDF files to merge'
            : files[0]
            ? `${files[0].name} (${formatBytes(files[0].size)} · ${pageCount} pages)`
            : 'Select a PDF document'}
        </span>
        <input type="file" accept={acceptTypes} multiple={isMultiFile} onChange={handleFileChange} className="hidden" />
      </label>

      {/* Visual Thumbnail Queue for image-to-pdf */}
      {slug === 'image-to-pdf' && imageItems.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Uploaded Images ({imageItems.length}) — Click any image to preview & crop individually
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAutoApplyAll((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                  autoApplyAll
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                }`}
              >
                {autoApplyAll ? 'Mode: Auto Apply to All Images' : 'Mode: Edit Each Image Individually'}
              </button>
              <button
                type="button"
                onClick={saveUserImagePrefs}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-600 text-xs font-semibold cursor-pointer"
                title="Save your preferred page size, crop, brightness & scan settings automatically for future visits"
              >
                {prefsSavedNotice ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Save className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />}
                {prefsSavedNotice ? 'Saved My Defaults' : 'Save My Auto Defaults'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {imageItems.map((item, idx) => {
              const isSelected = idx === selectedImgIdx;
              const isEdited =
                !autoApplyAll &&
                (item.cropTop > 0 ||
                  item.cropRight > 0 ||
                  item.cropBottom > 0 ||
                  item.cropLeft > 0 ||
                  item.brightness !== 100 ||
                  item.contrast !== 100 ||
                  item.filterMode !== 'original' ||
                  item.rotation !== 0);
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedImgIdx(idx)}
                  className={`group rounded-xl border p-2 cursor-pointer transition-all bg-white dark:bg-slate-900 ${
                    isSelected
                      ? 'border-blue-600 ring-2 ring-blue-600/20'
                      : 'border-slate-200 dark:border-slate-800 hover:border-blue-400'
                  }`}
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-950 mb-2">
                    <img
                      src={item.previewUrl}
                      alt={item.file.name}
                      className="w-full h-full object-contain"
                      style={{
                        transform: `rotate(${item.rotation}deg)`,
                      }}
                    />
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-slate-900/75 text-white text-[10px] font-bold">
                      #{idx + 1}
                    </span>
                    {isEdited && (
                      <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold">
                        Edited
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-medium truncate text-slate-700 dark:text-slate-200" title={item.file.name}>
                    {item.file.name}
                  </p>
                  <div className="flex items-center justify-between mt-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveFile(idx, -1);
                        }}
                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        title="Move Earlier"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveFile(idx, 1);
                        }}
                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        title="Move Later"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFileAt(idx);
                      }}
                      className="p-1 rounded hover:text-red-600 cursor-pointer"
                      title="Remove Image"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Multi-PDF queue for pdf-merger */}
      {slug === 'pdf-merger' && files.length > 0 && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
          {files.map((f, idx) => (
            <div key={`${f.name}-${idx}`} className="flex items-center justify-between px-4 py-2.5 text-xs sm:text-sm">
              <span className="truncate font-medium">
                {idx + 1}. {f.name} ({formatBytes(f.size)})
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => moveFile(idx, -1)}
                  className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  title="Move Up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveFile(idx, 1)}
                  className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  title="Move Down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => removeFileAt(idx)}
                  className="p-1.5 rounded hover:text-red-600 cursor-pointer"
                  title="Remove"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Standard tool-specific controls */}
      {slug === 'image-to-pdf' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Page Size</label>
            <select
              value={imgPageSize}
              onChange={(e) => setImgPageSize(e.target.value as typeof imgPageSize)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value="a4">A4</option>
              <option value="letter">US Letter</option>
              <option value="fit">Fit to Image Dimensions</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Orientation</label>
            <select
              value={imgOrientation}
              onChange={(e) => setImgOrientation(e.target.value as typeof imgOrientation)}
              disabled={imgPageSize === 'fit'}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm disabled:opacity-50"
            >
              <option value="auto">Auto (Match Image)</option>
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Page Margin</label>
            <select
              value={imgMargin}
              onChange={(e) => setImgMargin(Number(e.target.value) as 0 | 16 | 24 | 42)}
              disabled={imgPageSize === 'fit'}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm disabled:opacity-50"
            >
              <option value={0}>Borderless (0 pt)</option>
              <option value={16}>Small (16 pt)</option>
              <option value={24}>Standard (24 pt)</option>
              <option value={42}>Wide (42 pt)</option>
            </select>
          </div>
        </div>
      )}

      {slug === 'pdf-to-image' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Output Image Format</label>
            <select
              value={imgFormat}
              onChange={(e) => setImgFormat(e.target.value as typeof imgFormat)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value="image/png">PNG (Lossless)</option>
              <option value="image/jpeg">JPEG (Compact)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Resolution Quality</label>
            <select
              value={imgScale}
              onChange={(e) => setImgScale(Number(e.target.value) as 1 | 1.6 | 2.5)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value={1}>Standard (1.0x Fast)</option>
              <option value={1.6}>High (1.6x Crisp)</option>
              <option value={2.5}>Ultra HD (2.5x Print)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Target Pages ("all" or "1, 3-5")</label>
            <input
              type="text"
              value={targetPagesText}
              onChange={(e) => setTargetPagesText(e.target.value)}
              placeholder="all"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>
      )}

      {slug === 'pdf-compressor' && (
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Compression Mode</label>
            <select
              value={compressQuality}
              onChange={(e) => setCompressQuality(e.target.value as typeof compressQuality)}
              className="w-full sm:w-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value="structure">Lossless Structure Optimization (keeps crisp text)</option>
              <option value="raster-medium">Medium Size Reduction (1.25x JPEG repack)</option>
              <option value="raster-low">Maximum Compression (0.85x JPEG repack)</option>
              <option value="custom">Custom DPI & Quality Slider</option>
            </select>
          </div>
          {compressQuality === 'custom' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-slate-200 dark:border-slate-800 p-3 bg-slate-50/70 dark:bg-slate-900/40">
              <div>
                <label className="block text-xs font-semibold mb-1">Render Scale (DPI)</label>
                <select
                  value={customDpiScale}
                  onChange={(e) => setCustomDpiScale(Number(e.target.value) as 0.75 | 1 | 1.25 | 1.5 | 2)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                >
                  <option value={0.75}>0.75x (Smallest File)</option>
                  <option value={1}>1.0x (Compact)</option>
                  <option value={1.25}>1.25x (Balanced)</option>
                  <option value={1.5}>1.5x (Sharp)</option>
                  <option value={2}>2.0x (High Clarity)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">JPEG Quality: {customJpegQuality}%</label>
                <input
                  type="range"
                  min={25}
                  max={92}
                  value={customJpegQuality}
                  onChange={(e) => setCustomJpegQuality(Number(e.target.value))}
                  className="w-full accent-blue-700 mt-2"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {slug === 'pdf-crop-enhancer' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Target Pages ("all" or "1, 3-5")</label>
            <input
              type="text"
              value={targetPagesText}
              onChange={(e) => setTargetPagesText(e.target.value)}
              placeholder="all"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Enhanced Export Resolution</label>
            <select
              value={outputDpiScale}
              onChange={(e) => setOutputDpiScale(Number(e.target.value) as 1.5 | 2 | 2.5)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value={1.5}>1.5x Standard (Fast & Light)</option>
              <option value={2}>2.0x High HD (Recommended)</option>
              <option value={2.5}>2.5x Print Ultra Crisp</option>
            </select>
          </div>
        </div>
      )}

      {slug === 'pdf-page-extractor' && pageCount > 0 && (
        <div>
          <label className="block text-xs font-semibold mb-1">Pages to Extract (Total: {pageCount})</label>
          <input
            type="text"
            value={rangeInput}
            onChange={(e) => setRangeInput(e.target.value)}
            placeholder="e.g. 1, 3-5"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono"
          />
        </div>
      )}

      {slug === 'pdf-rotator' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Rotation Angle</label>
            <select
              value={rotateDeg}
              onChange={(e) => setRotateDeg(Number(e.target.value) as 90 | 180 | 270)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value={90}>90° Clockwise</option>
              <option value={180}>180° Upside Down</option>
              <option value={270}>270° (90° Counter-Clockwise)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Target Pages ("all" or "1, 3-4")</label>
            <input
              type="text"
              value={rotatePages}
              onChange={(e) => setRotatePages(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>
      )}

      {slug === 'pdf-page-reorder' && pageOrder.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Page Sequence ({pageOrder.length} pages)</span>
            <button
              type="button"
              onClick={() => setPageOrder((p) => [...p].reverse())}
              className="text-xs font-semibold text-blue-700 dark:text-blue-400 cursor-pointer"
            >
              Reverse Order
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {pageOrder.map((pageNum, idx) => (
              <div
                key={`${pageNum}-${idx}`}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono"
              >
                <span className="font-semibold">P{pageNum}</span>
                <button
                  type="button"
                  onClick={() =>
                    idx > 0 &&
                    setPageOrder((p) => {
                      const n = [...p];
                      [n[idx - 1], n[idx]] = [n[idx], n[idx - 1]];
                      return n;
                    })
                  }
                  className="px-1 hover:text-blue-700 cursor-pointer"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() =>
                    idx < pageOrder.length - 1 &&
                    setPageOrder((p) => {
                      const n = [...p];
                      [n[idx + 1], n[idx]] = [n[idx], n[idx + 1]];
                      return n;
                    })
                  }
                  className="px-1 hover:text-blue-700 cursor-pointer"
                >
                  →
                </button>
                <button
                  type="button"
                  onClick={() => setPageOrder((p) => p.filter((_, i) => i !== idx))}
                  className="px-1 text-red-600 cursor-pointer"
                >
                  ×
                </button>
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
              <input
                type="text"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Edit Author</label>
              <input
                type="text"
                value={metaAuthor}
                onChange={(e) => setMetaAuthor(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Edit Subject</label>
              <input
                type="text"
                value={metaSubject}
                onChange={(e) => setMetaSubject(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Edit Keywords (comma-separated)</label>
              <input
                type="text"
                value={metaKeywords}
                onChange={(e) => setMetaKeywords(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* Live Interactive Visual Preview & Drag-to-Crop Stage (works for BOTH image-to-pdf & PDF tools!) */}
      {canShowStage && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/60 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                {slug === 'image-to-pdf' && activeImageItem
                  ? `Live Image Editor — #${selectedImgIdx + 1}: ${activeImageItem.file.name}`
                  : `Live Page Preview ${previewLoading ? '· Rendering...' : ''}`}
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Drag the blue corner/edge handles directly on the preview to crop visually, or adjust sliders below.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {slug === 'image-to-pdf' && activeImageItem && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      updateAdjustment({ rotation: ((activeImageItem.rotation + 90) % 360) as 0 | 90 | 180 | 270 })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold hover:border-blue-600 cursor-pointer"
                    title="Rotate This Image 90°"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    Rotate 90°
                  </button>
                  <button
                    type="button"
                    disabled={selectedImgIdx <= 0}
                    onClick={() => setSelectedImgIdx((p) => Math.max(0, p - 1))}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40 cursor-pointer"
                    title="Previous Image"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-mono font-semibold">
                    Image {selectedImgIdx + 1} / {imageItems.length}
                  </span>
                  <button
                    type="button"
                    disabled={selectedImgIdx >= imageItems.length - 1}
                    onClick={() => setSelectedImgIdx((p) => Math.min(imageItems.length - 1, p + 1))}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40 cursor-pointer"
                    title="Next Image"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}

              {slug !== 'image-to-pdf' && (
                <>
                  <button
                    type="button"
                    disabled={previewPage <= 1}
                    onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40 cursor-pointer"
                    title="Previous Page"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-mono font-semibold">
                    Page {previewPage} / {pageCount}
                  </span>
                  <button
                    type="button"
                    disabled={previewPage >= pageCount}
                    onClick={() => setPreviewPage((p) => Math.min(pageCount, p + 1))}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40 cursor-pointer"
                    title="Next Page"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="flex justify-center overflow-auto py-1">
            <div
              ref={cropStageRef}
              className="relative inline-block shadow-md rounded overflow-hidden border border-slate-300 dark:border-slate-700 bg-white select-none"
            >
              <canvas ref={visiblePreviewCanvasRef} className="block max-w-full h-auto max-h-[440px]" />

              {/* Visual Crop Shade & Interactive Drag Handles */}
              <div className="absolute inset-0">
                {activeCropTop > 0 && (
                  <div
                    className="pointer-events-none absolute top-0 left-0 right-0 bg-slate-950/50"
                    style={{ height: `${activeCropTop}%` }}
                  />
                )}
                {activeCropBottom > 0 && (
                  <div
                    className="pointer-events-none absolute bottom-0 left-0 right-0 bg-slate-950/50"
                    style={{ height: `${activeCropBottom}%` }}
                  />
                )}
                {activeCropLeft > 0 && (
                  <div
                    className="pointer-events-none absolute left-0 bg-slate-950/50"
                    style={{ top: `${activeCropTop}%`, bottom: `${activeCropBottom}%`, width: `${activeCropLeft}%` }}
                  />
                )}
                {activeCropRight > 0 && (
                  <div
                    className="pointer-events-none absolute right-0 bg-slate-950/50"
                    style={{ top: `${activeCropTop}%`, bottom: `${activeCropBottom}%`, width: `${activeCropRight}%` }}
                  />
                )}

                {/* Active Crop Frame + 8 Interactive Handles */}
                <div
                  className={`absolute border-2 ${hasCropOverlay ? 'border-blue-500' : 'border-blue-500/60 border-dashed'}`}
                  style={{
                    top: `${activeCropTop}%`,
                    bottom: `${activeCropBottom}%`,
                    left: `${activeCropLeft}%`,
                    right: `${activeCropRight}%`,
                  }}
                >
                  {/* Edge handles */}
                  <div
                    onPointerDown={(e) => startCropDrag('top', e)}
                    className="touch-none absolute -top-2 left-1/2 -translate-x-1/2 w-8 h-3.5 rounded-full bg-blue-600 border-2 border-white shadow cursor-ns-resize"
                    title="Drag to crop top"
                  />
                  <div
                    onPointerDown={(e) => startCropDrag('bottom', e)}
                    className="touch-none absolute -bottom-2 left-1/2 -translate-x-1/2 w-8 h-3.5 rounded-full bg-blue-600 border-2 border-white shadow cursor-ns-resize"
                    title="Drag to crop bottom"
                  />
                  <div
                    onPointerDown={(e) => startCropDrag('left', e)}
                    className="touch-none absolute top-1/2 -left-2 -translate-y-1/2 w-3.5 h-8 rounded-full bg-blue-600 border-2 border-white shadow cursor-ew-resize"
                    title="Drag to crop left"
                  />
                  <div
                    onPointerDown={(e) => startCropDrag('right', e)}
                    className="touch-none absolute top-1/2 -right-2 -translate-y-1/2 w-3.5 h-8 rounded-full bg-blue-600 border-2 border-white shadow cursor-ew-resize"
                    title="Drag to crop right"
                  />

                  {/* Corner handles */}
                  <div
                    onPointerDown={(e) => startCropDrag('nw', e)}
                    className="touch-none absolute -top-2 -left-2 w-4 h-4 rounded-full bg-blue-700 border-2 border-white shadow cursor-nwse-resize"
                    title="Drag top-left corner"
                  />
                  <div
                    onPointerDown={(e) => startCropDrag('ne', e)}
                    className="touch-none absolute -top-2 -right-2 w-4 h-4 rounded-full bg-blue-700 border-2 border-white shadow cursor-nesw-resize"
                    title="Drag top-right corner"
                  />
                  <div
                    onPointerDown={(e) => startCropDrag('sw', e)}
                    className="touch-none absolute -bottom-2 -left-2 w-4 h-4 rounded-full bg-blue-700 border-2 border-white shadow cursor-nesw-resize"
                    title="Drag bottom-left corner"
                  />
                  <div
                    onPointerDown={(e) => startCropDrag('se', e)}
                    className="touch-none absolute -bottom-2 -right-2 w-4 h-4 rounded-full bg-blue-700 border-2 border-white shadow cursor-nwse-resize"
                    title="Drag bottom-right corner"
                  />
                </div>
              </div>

              {/* Live Watermark Indicator */}
              {watermarkText.trim() && (
                <div
                  className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
                  style={{ opacity: watermarkOpacity }}
                >
                  <span className="text-xl sm:text-2xl font-bold text-blue-900 -rotate-[32deg] select-none">
                    {watermarkText}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Advanced Crop, Brightness, Contrast, Watermark & Page Number Controls */}
      {(supportsCrop || supportsBrightness || supportsPdfPolish) && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="w-full flex items-center justify-between px-4 py-3 text-left text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100/70 dark:hover:bg-slate-800/50 cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              {slug === 'image-to-pdf' && activeImageItem && !autoApplyAll
                ? `Editing Image #${selectedImgIdx + 1} (Crop, Brightness, Scan Cleanup & PDF Options)`
                : 'Advanced Options (Crop, Brightness, Contrast, Scan Cleanup, Watermark & Page Numbers)'}
            </span>
            <span className="text-xs text-blue-700 dark:text-blue-400">{showAdvanced ? 'Hide' : 'Show'}</span>
          </button>

          {showAdvanced && (
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {slug === 'image-to-pdf' && !autoApplyAll && activeImageItem
                    ? `Changes apply to Image #${selectedImgIdx + 1} only. Click "Apply to All Images" anytime to copy to every image.`
                    : 'Trim page margins, brighten dark scans, apply crisp document cleanup, or stamp watermarks.'}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={applyAutoScanPreset}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    Auto Scan Enhance
                  </button>
                  {slug === 'image-to-pdf' && imageItems.length > 1 && (
                    <button
                      type="button"
                      onClick={applyCurrentToAllImages}
                      className="px-2.5 py-1 rounded-lg border border-blue-600 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                    >
                      Apply to All Images
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={resetCurrentAdjustments}
                    className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              </div>

              {/* Crop Margin Controls */}
              {supportsCrop && (
                <div className="space-y-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                      <Crop className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                      Crop Margins (%)
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {[0, 5, 10, 15].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => applyUniformCrop(preset)}
                          className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-semibold hover:border-blue-600 cursor-pointer"
                        >
                          {preset === 0 ? 'Full (0%)' : `Trim ${preset}%`}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">Top: {activeCropTop}%</label>
                      <input
                        type="range"
                        min={0}
                        max={45}
                        value={activeCropTop}
                        onChange={(e) => updateAdjustment({ cropTop: Number(e.target.value) })}
                        className="w-full accent-blue-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">Bottom: {activeCropBottom}%</label>
                      <input
                        type="range"
                        min={0}
                        max={45}
                        value={activeCropBottom}
                        onChange={(e) => updateAdjustment({ cropBottom: Number(e.target.value) })}
                        className="w-full accent-blue-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">Left: {activeCropLeft}%</label>
                      <input
                        type="range"
                        min={0}
                        max={45}
                        value={activeCropLeft}
                        onChange={(e) => updateAdjustment({ cropLeft: Number(e.target.value) })}
                        className="w-full accent-blue-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">Right: {activeCropRight}%</label>
                      <input
                        type="range"
                        min={0}
                        max={45}
                        value={activeCropRight}
                        onChange={(e) => updateAdjustment({ cropRight: Number(e.target.value) })}
                        className="w-full accent-blue-700"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Brightness, Contrast & Scan Cleanup */}
              {supportsBrightness && (
                <div className="space-y-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 p-3.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    <Sun className="w-3.5 h-3.5 text-amber-500" />
                    Brightness, Contrast & Scan Tone
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">Brightness: {activeBrightness}%</label>
                      <input
                        type="range"
                        min={50}
                        max={180}
                        value={activeBrightness}
                        onChange={(e) => updateAdjustment({ brightness: Number(e.target.value) })}
                        className="w-full accent-blue-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">Contrast: {activeContrast}%</label>
                      <input
                        type="range"
                        min={50}
                        max={200}
                        value={activeContrast}
                        onChange={(e) => updateAdjustment({ contrast: Number(e.target.value) })}
                        className="w-full accent-blue-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">Scan Filter Mode</label>
                      <select
                        value={activeFilterMode}
                        onChange={(e) => updateAdjustment({ filterMode: e.target.value as ScanFilterMode })}
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium"
                      >
                        <option value="original">Original Color</option>
                        <option value="crisp-scan">Crisp Document Scan (Clean White Paper)</option>
                        <option value="grayscale">Grayscale</option>
                        <option value="bw-threshold">High-Contrast Black & White</option>
                        <option value="invert">Invert Colors (Dark Mode Reading)</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Watermark & Page Numbers */}
              {supportsPdfPolish && (
                <div className="space-y-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 p-3.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    <Sparkles className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                    Watermark & Page Numbers
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">Watermark Text (Optional)</label>
                      <input
                        type="text"
                        value={watermarkText}
                        onChange={(e) => setWatermarkText(e.target.value)}
                        placeholder="e.g. CONFIDENTIAL / BLUEMOON"
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">
                        Watermark Opacity: {Math.round(watermarkOpacity * 100)}%
                      </label>
                      <input
                        type="range"
                        min={10}
                        max={60}
                        value={Math.round(watermarkOpacity * 100)}
                        onChange={(e) => setWatermarkOpacity(Number(e.target.value) / 100)}
                        className="w-full accent-blue-700 mt-1.5"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">Stamp Page Numbers</label>
                      <select
                        value={pageNumberPos}
                        onChange={(e) => setPageNumberPos(e.target.value as PageNumberPos)}
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium"
                      >
                        <option value="off">Off</option>
                        <option value="bottom-center">Bottom Center</option>
                        <option value="bottom-right">Bottom Right</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <ToolError message={error} />

      <ProcessResetBar
        onProcess={handleProcess}
        onReset={handleReset}
        loading={loading}
        processLabel={
          slug === 'pdf-metadata-viewer'
            ? 'Save Updated Metadata PDF'
            : slug === 'pdf-crop-enhancer'
            ? 'Apply Crop & Enhance PDF'
            : slug === 'image-to-pdf'
            ? 'Convert Images to PDF'
            : 'Process PDF'
        }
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
          <textarea
            rows={10}
            readOnly
            value={extractedText}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#081020] p-3.5 text-sm font-mono"
          />
        </div>
      )}
    </div>
  );
}
