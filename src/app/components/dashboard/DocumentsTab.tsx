'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Search, Upload, ScanText, FileText, Trash2, Loader2, AlertCircle } from 'lucide-react';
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
      <div className="fixed inset-0 z-[10000] animate-fade-in-fast">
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
      <div className="fixed inset-0 z-[10000] animate-fade-in-fast">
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
    setProgress("กำลังอ่านข้อความ (OCR) กรุณารอสักครู่...");

    try {
      const { text } = await ocrAny(file, (msg) => setProgress(msg)); 
      setProgress("กำลังสร้างไฟล์ Excel ...");

      const wsData = [["ประเภทเอกสาร", docType], ["ข้อความ OCR จากไฟล์"], [text]];
      const ws = XLSX.utils.aoa_to_sheet(wsData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "OCR_Result");

      const filename = `OCR_${docType}_${file.name.replace(/.[^.]+$/, "")}.xlsx`; 
      XLSX.writeFile(wb, filename);

      setProgress("ดาวน์โหลดไฟล์ Excel สำเร็จ ✅");
      setTimeout(() => {
        setOpenOcr(false);
        setIsWorking(false);
        setProgress("");
        // เด้งแจ้งเตือนเมื่อ OCR เสร็จ
        Swal.fire({ title: 'สกัดข้อความสำเร็จ!', text: 'ไฟล์ Excel ถูกดาวน์โหลดลงเครื่องของคุณแล้ว', icon: 'success', timer: 2000, showConfirmButton: false });
      }, 1000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      Swal.fire("ข้อผิดพลาดระบบ OCR", msg, "error");
      setIsWorking(false);
      setProgress("");
    }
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
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ImportModal open={openImport} onClose={() => setOpenImport(false)} businessId={businessId} onUploadSuccess={fetchDocuments} />
      <OcrModal open={openOcr} onClose={() => { setOpenOcr(false); setIsWorking(false); setProgress(""); }} onConfirm={handleOcrConfirm} progressMsg={progress} isWorking={isWorking} />
    </div>
  );
}