'use client';

import { useState } from 'react';
import { FileText, Save, CalendarClock, Hash, Settings2, Info } from 'lucide-react';

// Tab ย่อย
type DocumentSubTab = 'running_number' | 'due_date';

// ประเภทเอกสารที่จะตั้งค่า
const docTypes = [
    { id: 'IV', label: 'ใบแจ้งหนี้ (Invoice)', defaultPrefix: 'IV' },
    { id: 'RE', label: 'ใบเสร็จรับเงิน (Receipt)', defaultPrefix: 'RE' },
    { id: 'BN', label: 'ใบสำคัญรับ (Receive Voucher)', defaultPrefix: 'RV' }, 
    { id: 'PV', label: 'ใบสำคัญจ่าย (Payment Voucher)', defaultPrefix: 'PV' },
    { id: 'PO', label: 'ค่าใช้จ่าย (Expenses)', defaultPrefix: 'EXP' }, 
    { id: 'QT', label: 'ใบกำกับภาษีซื้อ (Tax Invoice)', defaultPrefix: 'TIV' }, 
    { id: 'TAX', label: 'ใบกำกับภาษีขาย (Tax Invoice)', defaultPrefix: 'IVT' },
];

export default function DocumentSettings() {
  const [activeTab, setActiveTab] = useState<DocumentSubTab>('running_number');

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* 1. Header และ Tabs ย่อย */}
      <div className="border-b border-gray-100 pb-1">
        <div className="flex justify-between items-center mb-4">
             <h3 className="text-xl font-semibold text-gray-800">ตั้งค่าเอกสาร</h3>
             {/* ปุ่มบันทึกย้ายมาไว้ข้างบนเพื่อให้กดง่าย */}
             <button className="flex items-center gap-2 px-5 py-2 bg-teal-600 text-white text-sm font-medium rounded-lg hover:bg-teal-700 shadow-sm transition-all hover:shadow-md active:scale-95">
                <Save className="w-4 h-4" />
                บันทึกทั้งหมด
            </button>
        </div>
        
        {/* แถบ Tab ย่อย */}
        <div className="flex gap-8">
            <TabButton 
                active={activeTab === 'running_number'} 
                onClick={() => setActiveTab('running_number')} 
                icon={Hash} 
                label="เลขที่เอกสาร" 
            />
            <TabButton 
                active={activeTab === 'due_date'} 
                onClick={() => setActiveTab('due_date')} 
                icon={CalendarClock} 
                label="วันที่ครบกำหนด (Credit Term)" 
            />
        </div>
      </div>

      {/* 2. ส่วนเนื้อหา */}
      <div className="min-h-[400px]">
        
        {/* --- เนื้อหา: เลขที่เอกสาร (แบบละเอียด) --- */}
        {activeTab === 'running_number' && (
            <div className="space-y-6 animate-fade-in">
                
                <div className="bg-blue-50 p-4 rounded-xl flex items-start gap-3 border border-blue-100">
                    <Info className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" />
                    <div>
                        <h4 className="text-sm font-semibold text-blue-800">คำแนะนำ</h4>
                        <p className="text-xs text-blue-600 mt-1">
                            กำหนดรูปแบบเลขที่เอกสารสำหรับแต่ละประเภท ตัวอย่างเช่น <b>IV-202401-00001</b> <br/>
                            ระบบจะรันเลขที่เอกสารให้อัตโนมัติ โดยอ้างอิงจากรูปแบบที่คุณกำหนด
                        </p>
                    </div>
                </div>

                <div className="space-y-4">
                    {docTypes.map((doc) => (
                        <DocumentNumberConfig key={doc.id} label={doc.label} defaultPrefix={doc.defaultPrefix} />
                    ))}
                </div>
            </div>
        )}

        {/* --- เนื้อหา: วันที่ครบกำหนด --- */}
        {activeTab === 'due_date' && (
            <div className="space-y-6 animate-fade-in">
                <div className="bg-amber-50 p-4 rounded-xl border border-amber-100">
                    <h4 className="text-sm font-semibold text-amber-800 mb-1">เครดิตเทอมเริ่มต้น</h4>
                    <p className="text-xs text-amber-700">
                        จำนวนวันที่กำหนดไว้ที่นี่จะถูกนำไปคำนวณวันครบกำหนดชำระเงินอัตโนมัติเมื่อสร้างเอกสาร
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* เหลือแค่ใบแจ้งหนี้อันเดียวแล้วครับ */}
                    <CreditTermInput label="ใบแจ้งหนี้ (Invoice)" defaultValue="30" />
                </div>
            </div>
        )}

      </div>
    </div>
  );
}

// --- Helper Components ---

type TabButtonProps = {
  active: boolean
  onClick: () => void
  icon: React.ElementType
  label: string
}

function TabButton({ active, onClick, icon: Icon, label }: TabButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`pb-3 text-sm font-medium transition-all relative flex items-center gap-2 ${
        active ? 'text-teal-600' : 'text-gray-500 hover:text-gray-700'
      }`}
    >
      <Icon className="w-4 h-4" />
      {label}
      {active && (
        <span className="absolute bottom-0 left-0 w-full h-0.5 bg-teal-600 rounded-t-full"></span>
      )}
    </button>
  )
}

// คอมโพเนนต์ตั้งค่าเลขที่เอกสาร (แต่ละแถว)
function DocumentNumberConfig({ label, defaultPrefix }: { label: string, defaultPrefix: string }) {
    // State จำลองสำหรับการ Preview
    const [prefix, setPrefix] = useState(defaultPrefix);
    const [separator, setSeparator] = useState('-');
    const [yearFormat, setYearFormat] = useState('YYYY');
    const [monthFormat, setMonthFormat] = useState('MM');
    const [runningLength, setRunningLength] = useState(5);

    // คำนวณตัวอย่าง Preview
    const year = new Date().getFullYear();
    const month = String(new Date().getMonth() + 1).padStart(2, '0');
    const running = '1'.padStart(runningLength, '0');
    
    // สร้าง String ตัวอย่างตาม format ที่เลือก
    const yearStr = yearFormat === 'YYYY' ? year : String(year).slice(-2);
    const monthStr = monthFormat === 'MM' ? month : '';
    const datePart = [yearStr, monthStr].filter(Boolean).join('');
    
    const previewText = `${prefix}${separator}${datePart}${datePart ? separator : ''}${running}`;

    return (
        <div className="bg-white border border-gray-200 rounded-xl p-5 hover:border-teal-200 transition-all shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-4">
                <label className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-teal-600" />
                    {label}
                </label>
                
                {/* Preview Box */}
                <div className="mt-2 md:mt-0 flex items-center gap-2">
                    <span className="text-xs text-gray-500">ตัวอย่าง:</span>
                    <span className="px-3 py-1 bg-gray-100 rounded-md text-sm font-mono text-gray-700 border border-gray-200">
                        {previewText}
                    </span>
                </div>
            </div>

            {/* Grid การตั้งค่า */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                
                <div className="space-y-1">
                    <span className="text-[10px] text-gray-400 font-medium">ตัวอักษรเริ่ม</span>
                    <input 
                        type="text" 
                        value={prefix}
                        onChange={(e) => setPrefix(e.target.value)}
                        className="w-full p-2 bg-white border border-gray-200 rounded-lg text-sm text-center text-gray-900 font-medium focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-200"
                    />
                </div>

                <div className="space-y-1">
                    <span className="text-[10px] text-gray-400 font-medium">ตัวคั่น</span>
                    <select 
                        value={separator}
                        onChange={(e) => setSeparator(e.target.value)}
                        className="w-full p-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 focus:border-teal-500 focus:outline-none"
                    >
                        <option value="-">- (ขีดกลาง)</option>
                        <option value="/">/ (ทับ)</option>
                        <option value="">(ไม่มี)</option>
                    </select>
                </div>

                <div className="space-y-1">
                    <span className="text-[10px] text-gray-400 font-medium">รูปแบบปี</span>
                    <select 
                         value={yearFormat}
                         onChange={(e) => setYearFormat(e.target.value)}
                         className="w-full p-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 focus:border-teal-500 focus:outline-none"
                    >
                        <option value="YYYY">2024 (ค.ศ.)</option>
                        <option value="YY">24 (ค.ศ. ย่อ)</option>
                        <option value="NONE">ไม่แสดง</option>
                    </select>
                </div>

                <div className="space-y-1">
                    <span className="text-[10px] text-gray-400 font-medium">รูปแบบเดือน</span>
                    <select 
                         value={monthFormat}
                         onChange={(e) => setMonthFormat(e.target.value)}
                         className="w-full p-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 focus:border-teal-500 focus:outline-none"
                    >
                        <option value="MM">01-12</option>
                        <option value="NONE">ไม่แสดง</option>
                    </select>
                </div>

                <div className="space-y-1">
                    <span className="text-[10px] text-gray-400 font-medium">จำนวนหลัก</span>
                    <select 
                         value={runningLength}
                         onChange={(e) => setRunningLength(Number(e.target.value))}
                         className="w-full p-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 focus:border-teal-500 focus:outline-none"
                    >
                        <option value={4}>4 หลัก (0001)</option>
                        <option value={5}>5 หลัก (00001)</option>
                        <option value={6}>6 หลัก (000001)</option>
                    </select>
                </div>

            </div>
        </div>
    );
}

function CreditTermInput({ label, defaultValue }: { label: string, defaultValue: string }) {
    return (
        <div className="p-4 border border-gray-200 rounded-xl bg-white hover:border-amber-200 transition-colors">
            <label className="block text-sm font-medium text-gray-700 mb-3">{label}</label>
            <div className="relative">
                <input 
                    type="number" 
                    defaultValue={defaultValue}
                    className="w-full p-2 pr-12 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 font-mono focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-200 transition-all"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">วัน</span>
            </div>
        </div>
    );
}