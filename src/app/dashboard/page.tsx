'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

// Import ไอคอนที่เราจะใช้ในเนื้อหาหลัก
import { LayoutDashboard, CreditCard, ArrowDownLeft, ArrowUpRight, FileText, Settings, HelpCircle } from 'lucide-react';

// --- แก้ไข Import ---
// Import คอมโพเนนต์ Layout ใหม่ (จาก Path ที่ถูกต้อง)
import DashboardLayout from '../components/dashboard/DashboardLayout';
// --------------------

// --- ข้อมูลตัวอย่างและ State (เหมือนเดิม) ---
const businesses = [
    { id: '1', name: 'บริษัท โชคดี จำกัด' },
    { id: '2', name: 'ห้างหุ้นส่วน มีสุข' },
];
const user = {
    name: 'สมชาย ใจดี', // ตัวอย่าง
};
// -----------------------------

// --- ส่วนเนื้อหาสำหรับ Tab "หน้าหลัก" ---
// --- 1. สร้าง Interface ที่ชัดเจนสำหรับข้อมูลหน้าหลัก ---
interface HomeData {
  monthIncome: number;
  monthExpense: number;
  pendingDocs: number;
  latestTx: Tx[];
}
// ----------------------------------------------------

type Tx = {
  id: number;
  date: string;
  type: 'INCOME' | 'EXPENSE';
  amount: number;
  note?: string;
};

// --- 2. ใช้ Interface ที่สร้างขึ้นแทน {} ---
const MOCK_HOME_DATA: HomeData = {
// ----------------------------------------
  monthIncome: 150000,
  monthExpense: 51850,
  pendingDocs: 7,
  latestTx: [
    { id: 1, date: new Date(Date.now() - 86400000).toISOString(), type: 'INCOME', amount: 150000, note: 'โอนเข้าโครงการ A' },
    { id: 2, date: new Date(Date.now() - 172800000).toISOString(), type: 'EXPENSE', amount: 4200, note: 'ค่าน้ำมันรถบริษัท' },
    { id: 3, date: new Date(Date.now() - 259200000).toISOString(), type: 'EXPENSE', amount: 9850, note: 'ค่ากาแฟและอาหารทีม' },
    { id: 4, date: new Date(Date.now() - 345600000).toISOString(), type: 'EXPENSE', amount: 37800, note: 'ค่าเช่าออฟฟิศ' },
  ],
};
function CardStat({ title, value }: { title: string; value: string }) { /* ... component code ... */
  return (
    <div className="rounded-xl border border-gray-200 p-4 shadow-sm bg-white hover:shadow-md transition-shadow duration-200">
      <div className="text-sm text-gray-500 mb-1">{title}</div>
      <div className="text-2xl font-semibold text-gray-800">{value}</div>
    </div>
  );
}
function formatMoney(n: number) { /* ... function code ... */
  const v = Number(n || 0);
  return v.toLocaleString('th-TH', { style: 'currency', currency: 'THB', minimumFractionDigits: 0, maximumFractionDigits: 0 });
}
// ------------------------------------

// สร้าง Map เพื่อเชื่อมชื่อ Tab กับไอคอน (เหมือนเดิม)
const tabIcons: { [key: string]: React.ElementType } = {
    'หน้าหลัก': LayoutDashboard,
    'การเงิน': CreditCard,
    'รายรับ': ArrowDownLeft,
    'รายจ่าย': ArrowUpRight,
    'เอกสาร': FileText,
    'ตั้งค่า': Settings,
};

// --- Component หลัก ---
export default function DashboardPage() {
    const router = useRouter();
    const [activeTab, setActiveTab] = useState('หน้าหลัก');
    const [selectedBusiness, setSelectedBusiness] = useState(businesses[0]);

    const handleTabClick = (tabName: string) => {
        setActiveTab(tabName);
    };

    const handleSelectBusiness = (business: { id: string, name: string }) => {
        setSelectedBusiness(business);
    };

    // --- เพิ่มฟังก์ชัน Logout ---
    const handleLogout = () => {
        console.log("Logging out...");
        router.push('/login');
    };
    // -------------------------

    const ActiveIcon = tabIcons[activeTab] || HelpCircle;

    // ฟังก์ชันสำหรับ Render เนื้อหาตาม Tab (เหมือนเดิม)
    const renderTabContent = () => {
        switch (activeTab) {
            case 'หน้าหลัก':
                const data = MOCK_HOME_DATA;
                return (
                    <>
                        <div className="flex items-center mb-6 border-b border-gray-200 pb-4">
                             <ActiveIcon className="w-6 h-6 text-teal-600 mr-3 flex-shrink-0" />
                             <h1 className="text-xl md:text-2xl font-semibold text-gray-800">
                                 {activeTab} ({selectedBusiness.name})
                             </h1>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                            <CardStat title="รายรับเดือนนี้" value={formatMoney(data.monthIncome)} />
                            <CardStat title="รายจ่ายเดือนนี้" value={formatMoney(data.monthExpense)} />
                            <CardStat title="เอกสารค้างกระทบยอด" value={String(data.pendingDocs)} />
                            <CardStat
                                title="คงเหลือ (ประมาณการ)"
                                value={formatMoney(data.monthIncome - data.monthExpense)}
                            />
                        </div>
                        <div>
                            <div className="text-lg font-medium text-gray-700 mb-4">รายการล่าสุด</div>
                            <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
                                <table className="w-full text-sm">
                                    <thead className="bg-gray-50">
                                        <tr className="text-left text-gray-600">
                                            <th className="px-4 py-3 font-medium">วันที่</th>
                                            <th className="px-4 py-3 font-medium">ประเภท</th>
                                            <th className="px-4 py-3 font-medium text-right">จำนวนเงิน</th>
                                            <th className="px-4 py-3 font-medium">หมายเหตุ</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {data.latestTx.map((t) => (
                                            <tr key={t.id} className="hover:bg-gray-50 transition-colors duration-150">
                                                <td className="px-4 py-3 text-gray-700">
                                                    {new Date(t.date).toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: 'numeric' })}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${t.type === 'INCOME' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                                        {t.type === 'INCOME' ? 'รายรับ' : 'รายจ่าย'}
                                                    </span>
                                                </td>
                                                <td className={`px-4 py-3 text-right font-medium ${t.type === 'INCOME' ? 'text-green-600' : 'text-red-600'}`}>
                                                     {t.type === 'INCOME' ? '+' : '-'}{formatMoney(t.amount)}
                                                </td>
                                                <td className="px-4 py-3 text-gray-500">{t.note ?? '-'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                {data.latestTx.length === 0 && (
                                    <div className="text-center py-10 text-gray-500">ยังไม่มีรายการ</div>
                                )}
                            </div>
                        </div>
                    </>
                );
             default:
                 return (
                     <>
                          <div className="flex items-center mb-6 border-b border-gray-200 pb-4">
                             <ActiveIcon className="w-6 h-6 text-teal-600 mr-3 flex-shrink-0" />
                             <h1 className="text-xl md:text-2xl font-semibold text-gray-800">
                                 {activeTab} ({selectedBusiness.name})
                             </h1>
                         </div>
                         <p>เนื้อหาสำหรับส่วน "{activeTab}" จะแสดงที่นี่...</p>
                     </>
                 );
        }
    };

    return (
        <DashboardLayout
            businesses={businesses}
            selectedBusiness={selectedBusiness}
            user={user}
            onSelectBusiness={handleSelectBusiness}
            activeTab={activeTab}
            onTabClick={handleTabClick}
            onLogout={handleLogout}
        >
            <div className="bg-white p-6 md:p-8 rounded-lg shadow-sm border border-gray-200">
                {renderTabContent()}
            </div>
        </DashboardLayout>
    );
}

