'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Upload, ScanText, FileText, Trash2, Loader2, AlertCircle, CheckCircle, PenLine } from 'lucide-react';
import * as XLSX from 'xlsx';
import { ocrAny } from '../../lib/ocr'; 
import Swal from 'sweetalert2'; // <--- 1. เพิ่ม Import SweetAlert2

// --- Interfaces & Types ---
interface Document {
  id: string;
  fileName: string;
  fileSize: number;
  importType: string;
  status: 'PENDING' | 'RECONCILED' | 'ERROR';
  uploadedAt: string;
  filePath: string; 
  owner: {
    username: string; 
  };
}
type FilterTab = 'ทั้งหมด' | 'บัญชีกิจการ' | 'ใบแจ้งยอดธนาคาร' | 'อื่นๆ';
type ImportType = 'บัญชีกิจการ' | 'ใบแจ้งยอดธนาคาร' | 'อื่นๆ';
type OcrType = "บัญชีกิจการ" | "ใบแจ้งยอดธนาคาร";

// --- Portal & ModalBase ---
function Portal({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(children, document.body);
}

function ModalBase({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const cardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!cardRef.current?.contains(e.target as Node)) onClose();
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [onClose]);

  return (
    <Portal>
      <div className="fixed inset-0 z-10000 animate-fade-in-fast">
        <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px]" />
        <div className="absolute inset-0 grid place-items-center p-4">
          <div ref={cardRef} className="w-full max-w-2xl rounded-2xl bg-white shadow-xl ring-1 ring-black/5">
            <div className="px-6 pt-6"><h2 className="text-2xl font-semibold text-gray-800 text-center">{title}</h2></div>
            <div className="px-6 py-5">{children}</div>
            <div className="px-6 pb-6">{footer}</div>
          </div>
        </div>
      </div>
      <style jsx global>{`
        @keyframes fade-in-fast { 0% { opacity: 0; } 100% { opacity: 1; } }
        .animate-fade-in-fast { animation: fade-in-fast 0.15s ease-out; }
      `}</style>
    </Portal>
  );
}

// --- OcrModal ---
function OcrModal({ open, onClose, onConfirm, progressMsg, isWorking }: { open: boolean; onClose: () => void; onConfirm: (p: { file: File; docType: OcrType }) => void; progressMsg: string; isWorking: boolean; }) {
  const [kind, setKind] = useState<OcrType>("บัญชีกิจการ");
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setKind("บัญชีกิจการ");
      setFile(null);
    }
  }, [open]);

  if (!open) return null;

  return (
    <Portal>
      <div className="fixed inset-0 z-10000 animate-fade-in-fast">
        <div className="absolute inset-0 bg-black/30 backdrop-blur-[1px]" />
        <div className="absolute inset-0 grid place-items-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-xl ring-1 ring-black/5 p-6">
            <h2 className="text-xl font-semibold text-center">OCR จากไฟล์</h2>

            <div className="mt-4 flex justify-center gap-6">
              {(["บัญชีกิจการ", "ใบแจ้งยอดธนาคาร"] as OcrType[]).map((t) => (
                <label key={t} className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="type" checked={kind === t} onChange={() => setKind(t)} className="h-4 w-4 accent-teal-600" />
                  {t}
                </label>
              ))}
            </div>

            <div
              className={`mt-5 rounded-xl border-2 border-dashed ${file ? 'border-teal-400 bg-teal-50' : 'border-gray-300 bg-gray-50'} p-6 text-center cursor-pointer hover:bg-gray-100 transition`}
              onClick={() => !isWorking && fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (isWorking) return;
                const f = e.dataTransfer.files?.[0];
                if (f) setFile(f);
              }}
            >
              <p className="text-sm text-gray-600 mb-1">ลากไฟล์มาวาง หรือคลิกเพื่อเลือก</p>
              <p className="text-xs text-gray-500">รองรับ .jpg, .png, .pdf</p>
              {file && <p className="text-sm mt-2 text-teal-700 font-medium">📁 {file.name}</p>}
            </div>
            <input ref={fileInputRef} type="file" accept="image/*,application/pdf" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />

            {isWorking && (
              <div className="mt-4 flex flex-col items-center">
                  <Loader2 className="w-5 h-5 text-teal-500 animate-spin mb-2" />
                  <p className="text-xs text-teal-700 font-medium">{progressMsg}</p>
              </div>
            )}

            <div className="mt-6 flex justify-center gap-3">
              <button onClick={() => !isWorking && onClose()} className="px-5 py-2 rounded-full bg-gray-200 text-sm hover:bg-gray-300 disabled:opacity-50" disabled={isWorking}>ยกเลิก</button>
              <button onClick={() => file && onConfirm({ file, docType: kind })} disabled={!file || isWorking} className="px-5 py-2 rounded-full bg-teal-600 text-white text-sm hover:bg-teal-700 disabled:opacity-50">
                {isWorking ? "กำลังทำ OCR..." : "ยืนยัน"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Portal>
  );
}

// --- OcrReviewModal ---
interface OcrReviewData {
  rawText: string;
  docType: OcrType;
  fileName: string;
}

function OcrReviewModal({
  data,
  onClose,
  onSave,
}: {
  data: OcrReviewData | null;
  onClose: () => void;
  onSave: (rows: ReviewRow[]) => void;
}) {
  const [rows, setRows] = useState<ReviewRow[]>([]);

  useEffect(() => {
    if (!data) { setRows([]); return; }
    // Auto-parse ข้อความ OCR เพื่อ Pre-fill form (returns ReviewRow[])
    setRows(autoParseOcrText(data.rawText));
  }, [data]);

  if (!data) return null;

  const updateRow = (idx: number, field: keyof ReviewRow, value: string) => {
    setRows(prev => prev.map((r, i) => i === idx ? { ...r, [field]: value } : r));
  };

  const addRow = () => setRows(prev => [...prev, { date: '', amount: '', type: 'IN', description: '' }]);
  const removeRow = (idx: number) => setRows(prev => prev.filter((_, i) => i !== idx));

  return (
    <Portal>
      <div className="fixed inset-0 z-10000 animate-fade-in-fast">
        <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" />
        <div className="absolute inset-0 grid place-items-center p-4 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl ring-1 ring-black/5 my-4">
            {/* Header */}
            <div className="px-6 pt-6 pb-4 border-b border-gray-100">
              <div className="flex items-center gap-3 mb-1">
                <div className="p-2 bg-teal-100 rounded-lg"><PenLine className="w-5 h-5 text-teal-600" /></div>
                <h2 className="text-xl font-bold text-gray-800">ตรวจสอบผล OCR</h2>
              </div>
              <p className="text-sm text-gray-500 ml-11">ตรวจสอบความถูกต้องก่อนบันทึก — แก้ไขได้ทุกช่อง</p>
            </div>

            {/* Raw OCR Text */}
            <div className="px-6 pt-4">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">ข้อความที่ OCR อ่านได้ (ข้อมูลดิบ)</p>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 max-h-32 overflow-y-auto">
                <pre className="text-xs text-slate-600 whitespace-pre-wrap font-mono leading-relaxed">{data.rawText || '(ไม่มีข้อความ)'}</pre>
              </div>
            </div>

            {/* Review Table */}
            <div className="px-6 pt-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">รายการที่จะบันทึก</p>
                <button
                  onClick={addRow}
                  className="text-xs font-bold text-teal-600 hover:text-teal-700 flex items-center gap-1 px-3 py-1.5 bg-teal-50 rounded-lg hover:bg-teal-100 transition-colors"
                >
                  + เพิ่มแถว
                </button>
              </div>

              <div className="space-y-3">
                {rows.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-start p-3 bg-gray-50 rounded-xl border border-gray-100">
                    {/* วันที่ */}
                    <div className="col-span-3">
                      <label className="text-[10px] font-bold text-gray-500 uppercase mb-1 block">📅 วันที่</label>
                      <input
                        type="date"
                        value={row.date}
                        onChange={e => updateRow(idx, 'date', e.target.value)}
                        className="w-full text-sm border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                      />
                    </div>
                    {/* ยอดเงิน */}
                    <div className="col-span-2">
                      <label className="text-[10px] font-bold text-gray-500 uppercase mb-1 block">💰 ยอดเงิน (บาท)</label>
                      <input
                        type="number"
                        value={row.amount}
                        onChange={e => updateRow(idx, 'amount', e.target.value)}
                        placeholder="0.00"
                        className="w-full text-sm border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                      />
                    </div>
                    {/* ประเภท */}
                    <div className="col-span-2">
                      <label className="text-[10px] font-bold text-gray-500 uppercase mb-1 block">🏷️ ประเภท</label>
                      <select
                        value={row.type}
                        onChange={e => updateRow(idx, 'type', e.target.value)}
                        className="w-full text-sm border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                      >
                        <option value="IN">IN (รับเข้า)</option>
                        <option value="OUT">OUT (จ่ายออก)</option>
                      </select>
                    </div>
                    {/* รายละเอียด */}
                    <div className="col-span-4">
                      <label className="text-[10px] font-bold text-gray-500 uppercase mb-1 block">📝 รายละเอียด/ชื่อผู้โอน</label>
                      <input
                        type="text"
                        value={row.description}
                        onChange={e => updateRow(idx, 'description', e.target.value)}
                        placeholder="เช่น โอนจากบัญชี KBank"
                        className="w-full text-sm border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                      />
                    </div>
                    {/* ลบ */}
                    <div className="col-span-1 flex items-end pb-1">
                      <button
                        onClick={() => removeRow(idx)}
                        className="w-full p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4 mx-auto" />
                      </button>
                    </div>
                  </div>
                ))}
                {rows.length === 0 && (
                  <div className="text-center py-6 text-gray-400 text-sm">
                    OCR ไม่พบตัวเลขในรูปภาพ — กด &quot;+ เพิ่มแถว&quot; เพื่อกรอกข้อมูลด้วยตนเอง
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 pb-6 pt-5 flex justify-between items-center">
              <button
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-gray-100 text-sm font-bold text-gray-600 hover:bg-gray-200 transition-colors"
              >
                ยกเลิก
              </button>
              <button
                onClick={() => onSave(rows)}
                disabled={rows.length === 0}
                className="px-6 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-bold hover:bg-teal-700 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm shadow-teal-200"
              >
                <CheckCircle className="w-4 h-4" />
                บันทึกและดาวน์โหลด Excel
              </button>
            </div>
          </div>
        </div>
      </div>
    </Portal>
  );
}

// Type สำหรับ Row ในหน้า Review
interface ReviewRow {
  date: string;
  amount: string;
  type: string;
  description: string;
}

// Auto-parse ข้อความ OCR ให้ Pre-fill form อัตโนมัติ (ปรับปรุงแล้ว)
function autoParseOcrText(text: string): ReviewRow[] {
  if (!text.trim()) return [{ date: '', amount: '', type: 'IN', description: '' }];

  // --- 1. หาวันที่ ---
  let date = '';
  const yyyyMatch = text.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  const ddmmMatch = text.match(/(\d{1,2})[/\.](\d{1,2})[/\.](\d{2,4})/);
  if (yyyyMatch) {
    let y = parseInt(yyyyMatch[1]);
    const mo = parseInt(yyyyMatch[2]);
    const d = parseInt(yyyyMatch[3]);
    if (y > 2500) y -= 543;
    date = `${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  } else if (ddmmMatch) {
    const d = parseInt(ddmmMatch[1]);
    const mo = parseInt(ddmmMatch[2]);
    let y = parseInt(ddmmMatch[3]);
    if (y < 100) y += 2000;
    if (y > 2500) y -= 543;
    date = `${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  }

  // --- 2. หาประเภทรายการ ---
  const isOut = /โอนออก|ถอนเงิน|จ่าย|ชำระ|debit|withdrawal/i.test(text);
  const type = isOut ? 'OUT' : 'IN';

  // --- 3. หายอดเงินทั้งหมด ---
  const foundAmounts: number[] = [];
  // Pattern 1: ฿ หรือ THB นำหน้า
  const p1 = /(?:฿|THB)\s*([\d,]+\.?\d*)/gi;
  let m1: RegExpExecArray | null;
  while ((m1 = p1.exec(text)) !== null) {
    const v = parseFloat(m1[1].replace(/,/g,''));
    if (!isNaN(v) && v > 0) foundAmounts.push(v);
  }
  // Pattern 2: ตัวเลขทศนิยม 2 ตำแหน่ง (1,500.00)
  if (foundAmounts.length === 0) {
    const p2 = /([\d,]+\.\d{2})/g;
    let m2: RegExpExecArray | null;
    while ((m2 = p2.exec(text)) !== null) {
      const v = parseFloat(m2[1].replace(/,/g,''));
      if (!isNaN(v) && v > 0 && v < 100_000_000) foundAmounts.push(v);
    }
  }
  // Pattern 3: ตัวเลขตามด้วย บาท
  if (foundAmounts.length === 0) {
    const p3 = /([\d,]{2,})\s*บาท/g;
    let m3: RegExpExecArray | null;
    while ((m3 = p3.exec(text)) !== null) {
      const v = parseFloat(m3[1].replace(/,/g,''));
      if (!isNaN(v) && v > 0) foundAmounts.push(v);
    }
  }
  const uniqueAmounts = [...new Set(foundAmounts)];

  // --- 4. รายละเอียด ---
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 3 && !/^[\d/\-\.]+$/.test(l));
  const description = lines.slice(0, 2).join(' ').substring(0, 80) || 'โอนเงิน';

  // --- 5. สร้าง rows ---
  if (uniqueAmounts.length === 0) return [{ date, amount: '', type, description }];
  return uniqueAmounts.slice(0, 5).map((amt, i) => ({
    date,
    amount: amt.toString(),
    type,
    description: i === 0 ? description : `${description} (รายการ ${i + 1})`,
  }));
}

// --- ImportModal ---
function ImportModal({ open, onClose, businessId, onUploadSuccess }: { open: boolean; onClose: () => void; businessId: string; onUploadSuccess: () => void; }) {
  const [kind, setKind] = useState<ImportType>('บัญชีกิจการ');
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleClose = () => {
    setFile(null);
    setError(null);
    setIsLoading(false);
    onClose();
  };

  if (!open) return null;

  const handleFileChange = (selectedFile: File | undefined) => {
    if (selectedFile) {
      setFile(selectedFile);
      setError(null);
    }
  };

  const handleSubmit = async () => {
    if (!file) { setError('กรุณาเลือกไฟล์ก่อน'); return; }
    if (!businessId) { setError('ไม่พบ ID ธุรกิจ'); return; }

    setIsLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file); 
    formData.append('importType', kind);
    formData.append('businessId', businessId);

    try {
      const response = await fetch('/api/documents', {
        method: 'POST',
        body: formData, 
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'ไม่สามารถบันทึกข้อมูลเอกสารได้');
      }

      onUploadSuccess();
      handleClose(); 

      // 2. ใช้ SweetAlert แทน alert ธรรมดา
      Swal.fire({
          title: 'อัปโหลดสำเร็จ!',
          text: 'นำเข้าเอกสารของคุณเข้าสู่ระบบเรียบร้อยแล้ว',
          icon: 'success',
          timer: 2000,
          showConfirmButton: false
      });

    } catch (err: unknown) {
      let message = 'เกิดข้อผิดพลาด';
      if (err instanceof Error) message = err.message;
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ModalBase
      title="นำเข้าไฟล์"
      onClose={handleClose}
      footer={
        <div className="flex flex-col items-center">
          {error && <p className="text-red-500 text-sm mb-3">{error}</p>}
          <div className="flex justify-center gap-3">
            <button className="rounded-full bg-gray-200 px-5 py-2 text-sm text-gray-700 hover:bg-gray-300 transition-colors" onClick={handleClose} disabled={isLoading}>ยกเลิก</button>
            <button className="rounded-full bg-teal-600 px-5 py-2 text-sm text-white hover:bg-teal-700 transition-colors flex items-center gap-2 disabled:bg-gray-400" onClick={handleSubmit} disabled={isLoading || !file} >
              {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              {isLoading ? 'กำลังอัปโหลด...' : 'ยืนยันการนำเข้า'}
            </button>
          </div>
        </div>
      }
    >
      <div className="flex flex-wrap items-center justify-center gap-8">
        {(['บัญชีกิจการ', 'ใบแจ้งยอดธนาคาร', 'อื่นๆ'] as ImportType[]).map((k) => (
          <label key={k} className="inline-flex cursor-pointer items-center gap-2 text-gray-700">
            <input type="radio" name="importType" checked={kind === k} onChange={() => setKind(k)} className="h-5 w-5 appearance-none rounded-full border-2 border-gray-300 checked:bg-teal-600 checked:border-teal-600 outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-teal-500 transition-colors cursor-pointer" />
            {k}
          </label>
        ))}
      </div>

      <div className={`mt-6 rounded-2xl border-2 border-dashed ${file ? 'border-teal-400 bg-teal-50' : 'border-gray-300 bg-gray-50/60'} p-8 transition-colors hover:border-teal-500 hover:bg-teal-50 cursor-pointer`}
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); handleFileChange(e.dataTransfer.files?.[0]); }}
      >
        <div className="grid place-items-center gap-2 text-center">
          <Upload className={`w-8 h-8 ${file ? 'text-teal-600' : 'text-gray-400'}`} />
          <div className="text-sm text-gray-600">
            {file ? (
              <span className="font-medium text-teal-800">{file.name}</span>
            ) : (
              <>ลากไฟล์มาวางหรือ <span className="text-teal-700 font-medium underline underline-offset-2">คลิกเพื่อเลือกไฟล์</span></>
            )}
          </div>
          <p className="text-xs text-gray-500">
            {file ? `ขนาด: ${(file.size / 1024 / 1024).toFixed(2)} MB` : "รองรับ: PDF, JPG, PNG, CSV, XLS, XLSX"}
          </p>
          <input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.csv,.xls,.xlsx" className="hidden" onChange={(e) => handleFileChange(e.target.files?.[0])} />
        </div>
      </div>
    </ModalBase>
  );
}

// --- คอมโพเนนต์หลักของ Tab เอกสาร ---
// 3. เพิ่มรับค่า userRole เข้ามา
export default function DocumentsTab({ businessId, userRole }: { businessId: string; userRole?: string }) {
  const [active, setActive] = useState<FilterTab>('ทั้งหมด');
  const [openImport, setOpenImport] = useState(false);
  const [openOcr, setOpenOcr] = useState(false);
  const [ocrReviewData, setOcrReviewData] = useState<OcrReviewData | null>(null);

  const [downloading, setDownloading] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [progress, setProgress] = useState("");
  const [isWorking, setIsWorking] = useState(false);

  // 4. เช็คสิทธิ์ว่าเป็น ADMIN ไหม (เพื่อเอาไปเปิด/ปิดปุ่มลบ)
  const isAdmin = userRole === 'ADMIN';

  const tabs: FilterTab[] = useMemo(() => ['ทั้งหมด', 'บัญชีกิจการ', 'ใบแจ้งยอดธนาคาร', 'อื่นๆ'], []);

  const fetchDocuments = useCallback(async () => {
    if (!businessId) return;
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/documents?businessId=${businessId}`);
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'ไม่สามารถดึงข้อมูลเอกสารได้');
      }
      const data: Document[] = await response.json();
      setDocuments(data);
    } catch (err: unknown) {
      let message = 'เกิดข้อผิดพลาด';
      if (err instanceof Error) message = err.message;
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [businessId]); 

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]); 

  const filteredDocuments = useMemo(() => {
    if (active === 'ทั้งหมด') return documents;
    return documents.filter(doc => doc.importType === active);
  }, [documents, active]);
  
  const StatusBadge = ({ status }: { status: 'PENDING' | 'RECONCILED' | 'ERROR' }) => {
    let colors = '';
    let text = '';
    switch (status) {
      case 'RECONCILED': colors = 'bg-green-100 text-green-800 border-green-200'; text = 'กระทบยอดแล้ว'; break;
      case 'ERROR': colors = 'bg-red-100 text-red-800 border-red-200'; text = 'มีข้อผิดพลาด'; break;
      case 'PENDING': default: colors = 'bg-amber-100 text-amber-800 border-amber-200'; text = 'รอดำเนินการ';
    }
    return <span className={`px-2.5 py-1 rounded-md text-xs font-bold border ${colors}`}>{text}</span>;
  };

  const handleDownload = async (docId: string, filePath: string, fileName: string) => {
    setDownloading(docId); 
    try {
      const response = await fetch('/api/documents/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath: filePath }),
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'ไม่สามารถรับลิงก์ดาวน์โหลดได้');
      }
      const data: { url: string } = await response.json();
      const a = document.createElement('a');
      a.href = data.url;
      a.download = fileName; 
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      console.error('Download Error:', err);
      let message = 'ไม่สามารถดาวน์โหลดไฟล์ได้';
      if (err instanceof Error) message = err.message;
      Swal.fire('เกิดข้อผิดพลาด', message, 'error');
    } finally {
      setDownloading(null); 
    }
  };

  // --- 5. ฟังก์ชันลบเอกสารด้วย SweetAlert2 ---
  const handleDelete = async (docId: string, fileName: string) => {
    const result = await Swal.fire({
      title: 'ยืนยันการลบเอกสาร?',
      html: `คุณแน่ใจหรือไม่ว่าต้องการลบไฟล์ <b>${fileName}</b>?<br/><span class="text-sm text-red-500">การกระทำนี้ไม่สามารถย้อนกลับได้</span>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#9ca3af',
      confirmButtonText: 'ใช่, ลบทิ้งเลย',
      cancelButtonText: 'ยกเลิก',
      reverseButtons: true
    });

    if (!result.isConfirmed) return;

    setDeleting(docId);
    try {
      // เรียก API ลบเอกสาร
      const response = await fetch(`/api/documents?docId=${docId}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'ไม่สามารถลบเอกสารได้');
      }

      // นำเอกสารที่ถูกลบออกจากตารางทันที
      setDocuments(documents.filter(doc => doc.id !== docId));
      
      Swal.fire({
        title: 'ลบสำเร็จ!',
        text: 'เอกสารถูกลบออกจากระบบแล้ว',
        icon: 'success',
        timer: 1500,
        showConfirmButton: false
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการลบเอกสาร';
      Swal.fire('ลบเอกสารไม่สำเร็จ', msg, 'error');
    } finally {
      setDeleting(null);
    }
  };

  async function handleOcrConfirm({ file, docType }: { file: File; docType: OcrType }) {
    setIsWorking(true);
    setProgress('กำลังอ่านข้อความ (OCR) กรุณารอสักครู่...');

    try {
      const { text } = await ocrAny(file, (msg) => setProgress(msg));
      // ปิด OCR Modal แล้วเปิด Review Modal แทน
      setOpenOcr(false);
      setIsWorking(false);
      setProgress('');
      setOcrReviewData({ rawText: text, docType, fileName: file.name });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      Swal.fire('ข้อผิดพลาดระบบ OCR', msg, 'error');
      setIsWorking(false);
      setProgress('');
    }
  }

  function handleOcrReviewSave(rows: ReviewRow[]) {
    if (!ocrReviewData || rows.length === 0) return;
    const { docType, fileName } = ocrReviewData;

    // สร้าง Excel แบบมีคอลัมน์ถูกต้อง
    const header = ['Date', 'Amount', 'Type', 'Description'];
    const dataRows = rows.map(r => [r.date, parseFloat(r.amount) || 0, r.type, r.description]);
    const wsData = [header, ...dataRows];

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'OCR_Result');

    const baseName = fileName.replace(/\.[^.]+$/, '');
    XLSX.writeFile(wb, `OCR_${docType}_${baseName}.xlsx`);

    setOcrReviewData(null);
    Swal.fire({
      title: 'บันทึกสำเร็จ!',
      text: `ดาวน์โหลดไฟล์ OCR_${docType}_${baseName}.xlsx แล้ว`,
      icon: 'success',
      timer: 2000,
      showConfirmButton: false,
    });
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        
        {/* แถบเลือกประเภท */}
        <div className="inline-flex rounded-xl bg-gray-50/80 p-1.5 shadow-sm ring-1 ring-gray-200">
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => setActive(t)}
              className={`rounded-lg px-4 py-2 text-sm font-bold transition-all duration-200 ${
                active === t ? 'bg-white text-teal-700 shadow-sm ring-1 ring-gray-200' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100/50'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* ปุ่มคำสั่ง */}
        <div className="flex items-center gap-3">
          <button onClick={() => setOpenOcr(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-gray-700 shadow-sm ring-1 ring-gray-200 hover:bg-gray-50 hover:text-teal-700 transition-all active:scale-95">
            <ScanText className="w-4 h-4" /> OCR ไฟล์
          </button>
          <button onClick={() => setOpenImport(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-teal-200 hover:bg-teal-700 hover:shadow-md hover:-translate-y-0.5 transition-all active:scale-95">
            <Upload className="w-4 h-4" /> นำเข้าเอกสาร
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-gray-200 shadow-sm">
        <table className="w-full text-left text-sm text-gray-700">
          <thead className="bg-gray-50/80 border-b border-gray-200">
            <tr>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">ชื่อไฟล์เอกสาร</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider hidden md:table-cell">ประเภท</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider hidden sm:table-cell">วันที่นำเข้า</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider hidden lg:table-cell">ผู้นำเข้า</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">สถานะ</th>
              <th className="px-6 py-4 text-right"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading ? (
              <tr><td colSpan={6} className="text-center py-16 text-gray-500"><Loader2 className="w-8 h-8 animate-spin mx-auto text-teal-500 mb-3" /><p className="text-sm font-medium">กำลังโหลดเอกสาร...</p></td></tr>
            ) : error ? (
              <tr><td colSpan={6} className="text-center py-16"><div className="flex flex-col items-center"><AlertCircle className="w-10 h-10 text-red-400 mb-3" /><h3 className="text-lg font-bold text-red-800">ไม่สามารถโหลดข้อมูลได้</h3><p className="text-sm text-red-600 mt-1">{error}</p></div></td></tr>
            ) : filteredDocuments.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-16 text-gray-500"><div className="flex flex-col items-center"><FileText className="w-10 h-10 text-gray-300 mb-3" /><h4 className="text-base font-bold text-gray-900">ยังไม่มีเอกสารในหมวดหมู่นี้</h4><p className="text-sm text-gray-500 mt-1">กดปุ่ม นำเข้าเอกสาร เพื่อเริ่มต้นใช้งาน</p></div></td></tr>
            ) : (
              filteredDocuments.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50/50 transition-colors duration-200 group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-gray-100 text-gray-500 rounded-lg group-hover:bg-teal-100 group-hover:text-teal-600 transition-colors">
                          <FileText className="w-5 h-5" />
                      </div>
                      <div className="flex flex-col">
                          <button onClick={() => handleDownload(doc.id, doc.filePath, doc.fileName)} disabled={downloading === doc.id} className="font-bold text-gray-900 hover:text-teal-700 text-left transition-colors truncate max-w-[200px] sm:max-w-xs md:max-w-md">
                            {downloading === doc.id ? <span className="flex items-center gap-2"><Loader2 className="w-3.5 h-3.5 animate-spin" /> กำลังเตรียมไฟล์...</span> : doc.fileName}
                          </button>
                          <span className="text-xs font-medium text-gray-400 mt-0.5">{(doc.fileSize / 1024 / 1024).toFixed(2)} MB</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 hidden md:table-cell"><span className="text-gray-600 font-medium">{doc.importType}</span></td>
                  <td className="px-6 py-4 hidden sm:table-cell text-gray-600">{new Date(doc.uploadedAt).toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                  <td className="px-6 py-4 hidden lg:table-cell text-gray-600">{doc.owner.username}</td>
                  <td className="px-6 py-4"><StatusBadge status={doc.status} /></td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {/* 6. ซ่อนปุ่มลบ ถ้าไม่ใช่ Admin */}
                      {isAdmin && (
                          <button 
                              onClick={() => handleDelete(doc.id, doc.fileName)}
                              disabled={deleting === doc.id}
                              className="p-2 text-gray-400 bg-gray-50 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-100"
                              title="ลบเอกสาร"
                          >
                              {deleting === doc.id ? <Loader2 className="w-4 h-4 animate-spin text-red-500" /> : <Trash2 className="w-4 h-4" />}
                          </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ImportModal open={openImport} onClose={() => setOpenImport(false)} businessId={businessId} onUploadSuccess={fetchDocuments} />
      <OcrModal open={openOcr} onClose={() => { setOpenOcr(false); setIsWorking(false); setProgress(''); }} onConfirm={handleOcrConfirm} progressMsg={progress} isWorking={isWorking} />
      <OcrReviewModal data={ocrReviewData} onClose={() => setOcrReviewData(null)} onSave={handleOcrReviewSave} />
    </div>
  );
}