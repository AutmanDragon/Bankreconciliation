'use client';

// (Imports ... เหมือนเดิม)
import { useEffect, useMemo, useRef, useState, type ReactNode, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Search, Upload, ScanText, FileText, Trash2, Loader2 } from 'lucide-react';
// import { createClient } from '@supabase/supabase-js'; // 1. ลบ Import นี้ (เราจะไม่ใช้ Client ฝั่ง Frontend ดาวน์โหลด)

// (Interface Document, Types, Portal, Modals ... เหมือนเดิม)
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
function OcrModal({ open, onClose }: { open: boolean; onClose: () => void }) {
   /* ... โค้ด Modal OCR เหมือนเดิม ... */
   const [kind, setKind] = useState<'บัญชีกิจการ' | 'ใบแจ้งยอดธนาคาร'>('บัญชีกิจการ');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  return (
    <ModalBase
      title="อ่านข้อมูลจากรูปภาพ (OCR)"
      onClose={onClose}
      footer={
        <div className="flex justify-center gap-3">
          <button
            className="rounded-full bg-gray-200 px-5 py-2 text-sm text-gray-700 hover:bg-gray-300 transition-colors"
            onClick={onClose}
          >
            ยกเลิก
          </button>
          <button
            className="rounded-full bg-teal-600 px-5 py-2 text-sm text-white hover:bg-teal-700 transition-colors"
            onClick={() => alert(`ยืนยัน OCR: ประเภท ${kind}`)}
          >
            ยืนยัน
          </button>
        </div>
      }
    >
      <div className="flex flex-wrap items-center justify-center gap-8">
        {(['บัญชีกิจการ', 'ใบแจ้งยอดธนาคาร'] as ('บัญชีกิจการ' | 'ใบแจ้งยอดธนาคาร')[]).map((k) => (
          <label key={k} className="inline-flex cursor-pointer items-center gap-2 text-gray-700">
            <input
              type="radio"
              name="ocrType"
              checked={kind === k}
              onChange={() => setKind(k)}
              className="h-5 w-5 appearance-none rounded-full border-2 border-gray-300 checked:bg-teal-600 checked:border-teal-600 outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-teal-500 transition-colors cursor-pointer"
            />
            {k}
          </label>
        ))}
      </div>

      <div
        className="mt-6 rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50/60 p-8 transition-colors hover:border-teal-500 hover:bg-teal-50"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files?.[0];
          if (f) alert(`ลากไฟล์มา: ${f.name}`);
        }}
      >
        <div className="grid place-items-center gap-2 text-center">
          <ScanText className="w-8 h-8 text-gray-400" />
          <div className="text-sm text-gray-600">
            ลากไฟล์รูปภาพมาวางหรือ{' '}
            <button
              className="text-teal-700 font-medium underline underline-offset-2 hover:text-teal-800"
              onClick={() => fileInputRef.current?.click()}
            >
              ค้นหา
            </button>{' '}
            จากเครื่องของคุณ
          </div>
           <p className="text-xs text-gray-500">รองรับ: PDF (รูปภาพ), JPG, PNG</p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) alert(`เลือกไฟล์: ${f.name}`);
            }}
          />
        </div>
      </div>
    </ModalBase>
  );
}
// (ImportModal ... เหมือนเดิม)
function ImportModal({ open, onClose, businessId, onUploadSuccess }: { 
  open: boolean; 
  onClose: () => void;
  businessId: string;
  onUploadSuccess: () => void; 
}) {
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
    if (!file) {
      setError('กรุณาเลือกไฟล์ก่อน');
      return;
    }
    if (!businessId) {
      setError('ไม่พบ ID ธุรกิจ');
      return;
    }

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
            <button
              className="rounded-full bg-gray-200 px-5 py-2 text-sm text-gray-700 hover:bg-gray-300 transition-colors"
              onClick={handleClose}
              disabled={isLoading}
            >
              ยกเลิก
            </button>
            <button
              className="rounded-full bg-teal-600 px-5 py-2 text-sm text-white hover:bg-teal-700 transition-colors flex items-center gap-2 disabled:bg-gray-400"
              onClick={handleSubmit}
              disabled={isLoading || !file} 
            >
              {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              {isLoading ? 'กำลังอัปโหลด...' : 'ยืนยัน'}
            </button>
          </div>
        </div>
      }
    >
      <div className="flex flex-wrap items-center justify-center gap-8">
        {(['บัญชีกิจการ', 'ใบแจ้งยอดธนาคาร', 'อื่นๆ'] as ImportType[]).map((k) => (
          <label key={k} className="inline-flex cursor-pointer items-center gap-2 text-gray-700">
            <input
              type="radio"
              name="importType"
              checked={kind === k}
              onChange={() => setKind(k)}
              className="h-5 w-5 appearance-none rounded-full border-2 border-gray-300 checked:bg-teal-600 checked:border-teal-600 outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-teal-500 transition-colors cursor-pointer"
            />
            {k}
          </label>
        ))}
      </div>

      <div
        className={`mt-6 rounded-2xl border-2 border-dashed ${file ? 'border-green-500 bg-green-50' : 'border-gray-300 bg-gray-50/60'} p-8 transition-colors hover:border-teal-500 hover:bg-teal-50`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFileChange(e.dataTransfer.files?.[0]);
        }}
      >
        <div className="grid place-items-center gap-2 text-center">
          <Upload className={`w-8 h-8 ${file ? 'text-green-600' : 'text-gray-400'}`} />
          <div className="text-sm text-gray-600">
            {file ? (
              <span className="font-medium text-gray-800">{file.name}</span>
            ) : (
              <>
                ลากไฟล์มาวางหรือ{' '}
                <button
                  className="text-teal-700 font-medium underline underline-offset-2 hover:text-teal-800"
                  onClick={() => fileInputRef.current?.click()}
                >
                  ค้นหา
                </button>{' '}
                จากเครื่องของคุณ
              </>
            )}
          </div>
          <p className="text-xs text-gray-500">
            {file ? `ขนาด: ${(file.size / 1024 / 1024).toFixed(2)} MB` : "รองรับ: PDF, JPG, PNG, CSV, XLS, XLSX"}
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.csv,.xls,.xlsx"
            className="hidden"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
          />
        </div>
      </div>
    </ModalBase>
  );
}

// --- 2. ลบ Supabase Client (Frontend) ทิ้ง ---
// (เราจะเรียก API ของเราแทน)
// ----------------------------------------

// --- คอมโพเนนต์หลักของ Tab เอกสาร ---
export default function DocumentsTab({ businessId }: { businessId: string }) {
  const [active, setActive] = useState<FilterTab>('ทั้งหมด');
  const [openImport, setOpenImport] = useState(false);
  const [openOcr, setOpenOcr] = useState(false);
  
  const [downloading, setDownloading] = useState<string | null>(null); // State สำหรับ ID ที่กำลังโหลด

  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const tabs: FilterTab[] = useMemo(
    () => ['ทั้งหมด', 'บัญชีกิจการ', 'ใบแจ้งยอดธนาคาร', 'อื่นๆ'],
    []
  );

  const fetchDocuments = useCallback(async () => {
    // (ฟังก์ชัน fetchDocuments ... เหมือนเดิม)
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
    // (โค้ด StatusBadge ... เหมือนเดิม)
    let colors = '';
    let text = '';
    switch (status) {
      case 'RECONCILED': colors = 'bg-green-100 text-green-800'; text = 'กระทบยอดแล้ว'; break;
      case 'ERROR': colors = 'bg-red-100 text-red-800'; text = 'มีข้อผิดพลาด'; break;
      case 'PENDING': default: colors = 'bg-yellow-100 text-yellow-800'; text = 'รอดำเนินการ';
    }
    return <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${colors}`}>{text}</span>;
  };

  // --- 3. แก้ไขฟังก์ชัน handleDownload ---
  const handleDownload = async (docId: string, filePath: string, fileName: string) => {
    setDownloading(docId); // เริ่มหมุน
    try {
      // 3.1 เรียก API 'download' ที่เราสร้างขึ้น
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

      // 3.2 สร้างลิงก์ชั่วคราวเพื่อดาวน์โหลด
      const a = document.createElement('a');
      a.href = data.url; // <-- ใช้ URL ที่มีลายเซ็น (Presigned URL)
      a.download = fileName; // ตั้งชื่อไฟล์ตอนเซฟ
      document.body.appendChild(a);
      a.click();
      a.remove();
      // (เราไม่ต้องใช้ Blob หรือ revokeObjectURL อีกต่อไป)

    } catch (err) {
      console.error('Download Error:', err);
      let message = 'ไม่สามารถดาวน์โหลดไฟล์ได้';
      if (err instanceof Error) message = err.message;
      alert(message);
    } finally {
      setDownloading(null); // หยุดหมุน
    }
  };
  // ---------------------------------

  return (
    <div className="space-y-6">
      {/* (Action Row ... เหมือนเดิม) */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="inline-flex rounded-xl bg-white p-1 shadow-sm ring-1 ring-gray-200">
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => setActive(t)}
              className={`min-w-[140px] rounded-lg px-4 py-2 text-sm font-medium transition-all duration-150 ${
                active === t ? 'bg-teal-50 text-gray-900 shadow-sm' : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setOpenImport(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-500 text-white font-semibold px-4 py-2 text-sm shadow-sm hover:bg-blue-600 transition-colors"
          >
            <Upload className="w-4 h-4" />
            นำเข้าไฟล์
          </button>
          <button
            onClick={() => setOpenOcr(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm text-gray-700 shadow-sm ring-1 ring-gray-200 hover:bg-gray-50 transition-colors"
          >
            <ScanText className="w-4 h-4" />
            OCR
          </button>
          <button className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm text-gray-700 shadow-sm ring-1 ring-gray-200 hover:bg-gray-50 transition-colors">
            <Search className="w-4 h-4" />
            ค้นหา
          </button>
        </div>
      </div>

      {/* 4. ตารางข้อมูลจริง (อัปเดตปุ่ม Download) */}
      <div className="overflow-hidden rounded-xl bg-white ring-1 ring-gray-200">
        <table className="w-full text-sm divide-y divide-gray-100">
          <thead className="bg-gray-50">
            <tr className="text-left text-gray-600">
              <th className="px-4 py-3 font-medium">ชื่อไฟล์</th>
              <th className="px-4 py-3 font-medium">ประเภท</th>
              <th className="px-4 py-3 font-medium">วันที่นำเข้า</th>
              <th className="px-4 py-3 font-medium">ผู้นำเข้า</th>
              <th className="px-4 py-3 font-medium">สถานะ</th>
              <th className="px-4 py-3 font-medium text-center">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading ? (
              <tr><td colSpan={6} className="text-center py-10 text-gray-500"><Loader2 className="w-6 h-6 animate-spin inline-block" /></td></tr>
            ) : error ? (
              <tr><td colSpan={6} className="text-center py-10 text-red-500">{error}</td></tr>
            ) : filteredDocuments.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-10 text-gray-500">ไม่พบเอกสาร</td></tr>
            ) : (
              filteredDocuments.map((doc) => (
                <tr key={doc.id} className="hover:bg-gray-50 transition-colors duration-150">
                  <td className="px-4 py-3 text-gray-800 font-medium">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-gray-500" />
                      <button 
                        onClick={() => handleDownload(doc.id, doc.filePath, doc.fileName)}
                        disabled={downloading === doc.id}
                        className="hover:underline hover:text-blue-600 disabled:text-gray-400 disabled:no-underline text-left"
                        title={`คลิกเพื่อดาวน์โหลด (${(doc.fileSize / 1024 / 1024).toFixed(2)} MB)`}
                      >
                        {downloading === doc.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            doc.fileName
                        )}
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{doc.importType}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {new Date(doc.uploadedAt).toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{doc.owner.username}</td>
                  <td className="px-4 py-3"><StatusBadge status={doc.status} /></td>
                  <td className="px-4 py-3 text-center">
                    <button 
                      // onClick={() => handleDelete(doc.id)}
                      className="text-gray-400 hover:text-red-600 transition-colors p-1 rounded-full hover:bg-red-100"
                      title="ลบเอกสาร"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modals */}
      <ImportModal 
        open={openImport} 
        onClose={() => setOpenImport(false)} 
        businessId={businessId}
        onUploadSuccess={fetchDocuments}
      />
      <OcrModal open={openOcr} onClose={() => setOpenOcr(false)} />
    </div>
  );
}

