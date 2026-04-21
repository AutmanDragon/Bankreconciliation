'use client';
import { createWorker } from 'tesseract.js';
// import * as pdfjsLib from 'pdfjs-dist';

// Type Definitions
type ProgressFn = (m: string) => void;
type TessResult = { data: { text: string } };

// --- 1. แก้ไข Interface (ลบฟังก์ชันที่ไม่มีอยู่จริงออก) ---
interface MinimalTesseractWorker {
  // load: () => Promise<void>; // (v5 ไม่มี)
  // loadLanguage: (lang: string) => Promise<void>; // (v5 ไม่มี)
  // initialize: (lang: string) => Promise<void>; // (v5 ไม่มี)
  recognize: (image: Uint8Array) => Promise<TessResult>; 
  terminate: () => Promise<void>;
}
// --------------------------------------------------

// 2. Type assertion for createWorker
const createWorkerAny = createWorker as unknown as (
  langs?: string | string[],
  oem?: number,
  options?: {
    workerPath?: string;
    corePath?: string;
    langPath?: string;
    workerBlobURL?: boolean;
    gzip?: boolean;
  },
  config?: Record<string, unknown>
) => Promise<MinimalTesseractWorker>; 

// --- 3. makeWorker ---
async function makeWorker(): Promise<MinimalTesseractWorker> {
  const worker = await createWorkerAny(
    'tha+eng',
    undefined,
    {
      workerPath: '/tesseract/worker.min.js',
      corePath: '/tesseract/tesseract-core.wasm.js',
      langPath: '/tesseract',
      workerBlobURL: false,
      gzip: false,
    }
  );
  return worker;
}

// ---------------------------------------------------------------------------
// NEW: Image Preprocessing Pipeline
// เพิ่มความแม่นยำ Tesseract โดยการประมวลผลภาพก่อนส่งให้อ่าน
// ---------------------------------------------------------------------------
async function preprocessImage(sourceCanvas: HTMLCanvasElement): Promise<Uint8Array> {
  const srcW = sourceCanvas.width;
  const srcH = sourceCanvas.height;

  // 1. UPSCALE — ขยายภาพเล็กให้ใหญ่ขึ้น (Tesseract อ่านตัวอักษรเล็กได้ดีขึ้น)
  const TARGET_WIDTH = 2400;
  const scale = srcW < TARGET_WIDTH ? TARGET_WIDTH / srcW : 1;
  const newW = Math.round(srcW * scale);
  const newH = Math.round(srcH * scale);

  const processCanvas = document.createElement('canvas');
  processCanvas.width = newW;
  processCanvas.height = newH;
  const ctx = processCanvas.getContext('2d')!;

  // วาดภาพต้นฉบับลง Canvas ใหม่ (ขยายขนาด)
  ctx.drawImage(sourceCanvas, 0, 0, newW, newH);

  // 2. GRAYSCALE + CONTRAST — แปลงเป็นขาวดำ และเพิ่ม Contrast
  const imageData = ctx.getImageData(0, 0, newW, newH);
  const data = imageData.data;

  const CONTRAST_FACTOR = 1.5; // ยิ่งมากยิ่งเพิ่ม Contrast (1.0 = ปกติ, 2.0 = สูงมาก)

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    // Grayscale: ใช้สูตร Luminance ที่เหมาะกับตาคนมองเห็น
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;

    // Contrast Boost: ดึงค่าโดยรอบ 128 ออกแล้วคูณ Factor
    const contrasted = Math.min(255, Math.max(0, (gray - 128) * CONTRAST_FACTOR + 128));

    data[i] = contrasted;
    data[i + 1] = contrasted;
    data[i + 2] = contrasted;
    // Alpha (data[i+3]) ไม่เปลี่ยน
  }

  ctx.putImageData(imageData, 0, 0);

  // แปลง Canvas เป็น Uint8Array เพื่อส่งให้ Tesseract
  const blob: Blob = await new Promise(res => processCanvas.toBlob(b => res(b as Blob), 'image/png'));
  processCanvas.width = 0;
  processCanvas.height = 0;
  return new Uint8Array(await blob.arrayBuffer());
}

// --- Main OCR Function ---
export async function ocrAny(file: File, onProgress?: ProgressFn) {
  if (file.type.startsWith('image/')) {
    return { text: await ocrImage(file, onProgress) };
  }
  if (file.type === 'application/pdf') {
    onProgress?.('กำลังโหลดเครื่องมืออ่าน PDF...');
    await loadPdfJs();
    
    const pdfjsLib = (window as unknown as Window & { pdfjsLib: PdfjsLib }).pdfjsLib;
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.185/pdf.worker.min.mjs`;

    onProgress?.('อ่านไฟล์ PDF…');
    const buf = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;

    const worker = await makeWorker();
    let combined = '';

    for (let i = 1; i <= pdf.numPages; i++) {
      onProgress?.(`เรนเดอร์หน้า ${i}/${pdf.numPages}…`);
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 1.5 });

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d')!;
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      
      await page.render({ 
          canvas: canvas,
          canvasContext: ctx, 
          viewport 
      }).promise;

      onProgress?.(`ประมวลผลภาพหน้า ${i}…`);
      const u8 = await preprocessImage(canvas); // <-- ใช้ Preprocessing ใหม่

      onProgress?.(`OCR หน้า ${i}…`);
      const { data } = await worker.recognize(u8);
      combined += (data?.text || '') + '\n';

      (canvas.getContext('2d')!).clearRect(0, 0, canvas.width, canvas.height);
      canvas.width = 0; canvas.height = 0;
    }

    await worker.terminate();
    return { text: combined.trim() };
  }

  throw new Error('ชนิดไฟล์ยังไม่รองรับ (รองรับเฉพาะ PDF และรูปภาพ)');
}

// --- ocrImage Function (อัปเดต: ใช้ preprocessing) ---
async function ocrImage(file: File, onProgress?: ProgressFn) {
  onProgress?.('กำลังโหลดรูปภาพ…');
  const img = new Image();
  img.src = URL.createObjectURL(file);
  await img.decode();

  // วาดรูปต้นฉบับลง Canvas
  const srcCanvas = document.createElement('canvas');
  const ctx = srcCanvas.getContext('2d')!;
  srcCanvas.width = img.width;
  srcCanvas.height = img.height;
  ctx.drawImage(img, 0, 0);
  URL.revokeObjectURL(img.src);

  onProgress?.('กำลังประมวลผลภาพ (Enhance)…');
  const u8 = await preprocessImage(srcCanvas); // <-- ใช้ Preprocessing ใหม่

  srcCanvas.width = 0;
  srcCanvas.height = 0;

  onProgress?.('OCR รูปภาพ…');
  const worker = await makeWorker();
  const { data } = await worker.recognize(u8);
  await worker.terminate();

  return (data?.text || '').trim();
}

// --- Interfaces สำหรับ PDF.js ---
interface MinimalPdfViewport {
  width: number;
  height: number;
}
interface MinimalPdfPage {
    getViewport: (params: { scale: number }) => MinimalPdfViewport;
    render: (params: {
        canvas: HTMLCanvasElement;
        canvasContext: CanvasRenderingContext2D;
        viewport: MinimalPdfViewport; 
    }) => { promise: Promise<void> };
}
interface MinimalPdfDocument {
    numPages: number;
    getPage: (index: number) => Promise<MinimalPdfPage>;
}
interface PdfjsLib {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument: (params: { data: Uint8Array }) => { promise: Promise<MinimalPdfDocument> };
}

let pdfJsLoaded = false;
const PDF_JS_VERSION = '4.4.185';

function loadPdfJs(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (pdfJsLoaded && (window as unknown as Window & { pdfjsLib?: PdfjsLib }).pdfjsLib) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDF_JS_VERSION}/pdf.min.mjs`;
    script.type = "module";
    script.onload = () => {
      const workerScript = document.createElement('script');
      workerScript.src = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDF_JS_VERSION}/pdf.worker.min.mjs`;
      workerScript.type = "module";
      workerScript.onload = () => {
        pdfJsLoaded = true;
        resolve();
      };
      workerScript.onerror = reject;
      document.head.appendChild(workerScript);
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
}
