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

// --- 3. แก้ไขฟังก์ชัน makeWorker ---
async function makeWorker(): Promise<MinimalTesseractWorker> {
  // (คำสั่ง createWorkerAny นี้ถูกต้องแล้วสำหรับ v5 มันโหลดภาษาและ path ให้เลย)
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
  
  // --- 4. ลบบรรทัดที่ Error ทิ้ง ---
  // (v5 ไม่จำเป็นต้องใช้คำสั่งเหล่านี้)
  // await worker.load(); 
  // await worker.loadLanguage('tha');
  // await worker.loadLanguage('eng');
  // await worker.initialize('tha+eng');
  // -----------------------------

  return worker; // (v5 คืนค่า worker ที่ "พร้อมใช้งาน" ได้เลย)
}
// ---------------------------------

// --- 5. Main OCR Function (อัปเดต) ---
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

      const blob: Blob = await new Promise(res => canvas.toBlob(b => res(b as Blob), 'image/png'));
      const u8 = new Uint8Array(await blob.arrayBuffer());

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

// --- 6. ocrImage Function (เหมือนเดิม) ---
async function ocrImage(file: File, onProgress?: ProgressFn) {
  onProgress?.('ย่อภาพ…');
  const img = new Image();
  img.src = URL.createObjectURL(file);
  await img.decode();

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const maxW = 1600;
  const scale = Math.min(1, maxW / img.width);
  canvas.width = img.width * scale;
  canvas.height = img.height * scale;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const blob: Blob = await new Promise(res => canvas.toBlob(b => res(b as Blob), 'image/png'));
  const u8 = new Uint8Array(await blob.arrayBuffer());

  onProgress?.('OCR รูปภาพ…');
  const worker = await makeWorker();
  const { data } = await worker.recognize(u8);
  await worker.terminate();

  URL.revokeObjectURL(img.src);
  canvas.width = 0; canvas.height = 0;

  return (data?.text || '').trim();
}

// --- 7. (Interfaces สำหรับ PDF.js ที่เราเคยแก้ไว้) ---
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
// --- 8. (ฟังก์ชัน loadPdfJs ที่เราเคยแก้ไว้) ---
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

