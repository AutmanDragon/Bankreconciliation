'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

import { LayoutDashboard, CreditCard, ArrowDownLeft, ArrowUpRight, FileText, Settings, HelpCircle, Loader2 } from 'lucide-react';

// --- 1. Import Layout และ Type User ---
import DashboardLayout from '../components/dashboard/DashboardLayout';
// ------------------------------------

// --- ข้อมูลตัวอย่างและ State ---
// (ข้อมูล businesses ยังเป็น Mock - เราจะดึงข้อมูลนี้พร้อมกับ User)
const businesses = [
    { id: '1', name: 'บริษัท โชคดี จำกัด' },
    { id: '2', name: 'ห้างหุ้นส่วน มีสุข' },
];

// --- 2. ลบ User Mock Data ทิ้ง ---
// const user = { ... }; // <--- ลบส่วนนี้
// -----------------------------

// (Interface HomeData, Tx, CardStat, formatMoney ... เหมือนเดิม)
interface HomeData {
  monthIncome: number;
  monthExpense: number;
  pendingDocs: number;
  latestTx: Tx[];
}
type Tx = {
  id: number;
  date: string;
  type: 'INCOME' | 'EXPENSE';
  amount: number;
  note?: string;
};
function CardStat({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-xl border border-gray-200 p-4 shadow-sm bg-white hover:shadow-md transition-shadow duration-200">
      <div className="text-sm text-gray-500 mb-1">{title}</div>
      <div className="text-2xl font-semibold text-gray-800">{value}</div>
    </div>
  );
}
function formatMoney(n: number) {
  const v = Number(n || 0);
  return v.toLocaleString('th-TH', { style: 'currency', currency: 'THB', minimumFractionDigits: 0, maximumFractionDigits: 0 });
}
// ------------------------------------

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
    const searchParams = useSearchParams();
    
    const [activeTab, setActiveTab] = useState('หน้าหลัก');
    const [selectedBusiness, setSelectedBusiness] = useState(businesses[0]);
    
    // --- 3. สร้าง State สำหรับ User และ Data ---
    const [user, setUser] = useState<UserProfile | null>(null); // State สำหรับ User จริง
    const [dashboardData, setDashboardData] = useState<HomeData | null>(null);
    const [isLoading, setIsLoading] = useState(true); // State โหลดรวม (User + Data)
    const [error, setError] = useState<string | null>(null);
    // ----------------------------------------

    const businessId = searchParams.get('businessId');

    // 4. useEffect สำหรับ Fetch ข้อมูล (User และ Dashboard Data)
    useEffect(() => {
        if (!businessId) {
            router.push('/select');
            return;
        }

        const fetchData = async () => {
            setIsLoading(true);
            setError(null);
            try {
                // --- 5. ดึงข้อมูล User และ Dashboard พร้อมกัน ---
                const [userResponse, dataResponse] = await Promise.all([
                    fetch('/api/me'), // เรียก API ใหม่
                    fetch(`/api/dashboard?businessId=${businessId}`)
                ]);
                // -----------------------------------------

                // 6. ตรวจสอบ User
                if (!userResponse.ok) {
                    // ถ้าดึง User ไม่ผ่าน (เช่น Token หมดอายุ) ให้เด้งไปหน้า Login
                    throw new Error('Failed to fetch user data');
                }
                const userData: UserProfile = await userResponse.json();
                setUser(userData); // <-- 8. ตั้งค่า User จริง!

                // 7. ตรวจสอบ Dashboard Data
                if (!dataResponse.ok) {
                    const errData = await dataResponse.json();
                    throw new Error(errData.message || 'Failed to fetch dashboard data');
                }
                const data: HomeData = await dataResponse.json();
                setDashboardData(data);
                
            } catch (err: unknown) {
                let message = 'เกิดข้อผิดพลาดในการดึงข้อมูล';
                if (err instanceof Error) {
                    message = err.message;
                    if (message.includes('fetch user')) {
                        // ถ้าดึง User ไม่ผ่าน ให้เด้งไป Login
                        router.push('/login');
                        return;
                    }
                }
                setError(message);
                console.error(err);
            } finally {
                setIsLoading(false); // 9. โหลดเสร็จ
            }
        };

        fetchData();
    }, [businessId, router]); // ทำงานใหม่เมื่อ businessId เปลี่ยน

    // (ฟังก์ชัน handle... เหมือนเดิม)
    const handleTabClick = (tabName: string) => { setActiveTab(tabName); };
    const handleSelectBusiness = (business: { id: string, name: string }) => {
        setSelectedBusiness(business);
        router.push(`/dashboard?businessId=${business.id}`);
    };
    const handleLogout = async () => { 
        console.log("Logging out...");
        try {
            await fetch('/api/logout'); 
        } catch (error) {
            console.error("Failed to logout:", error);
        } finally {
            router.push('/login');
        }
    };
    
    const ActiveIcon = tabIcons[activeTab] || HelpCircle;

    // ฟังก์ชัน Render เนื้อหาตาม Tab
    const renderTabContent = () => {
        // --- 10. เปลี่ยนไปใช้ isLoading (ที่รวม User) ---
        if (isLoading) {
            return (
                <div className="flex justify-center items-center py-20">
                    <Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
                    <span className="ml-3 text-gray-500">กำลังโหลดข้อมูล...</span>
                </div>
            );
        }
        if (error) {
            return <div className="text-center text-red-500 py-10">เกิดข้อผิดพลาด: {error}</div>;
        }
        // -------------------------------------------

        switch (activeTab) {
            case 'หน้าหลัก':
                if (!dashboardData) return <div className="text-center text-gray-500 py-10">ไม่พบข้อมูล Dashboard</div>;
                const data = dashboardData;
                return (
                    <>
                        <div className="flex items-center mb-6 border-b border-gray-200 pb-4">
                             <ActiveIcon className="w-6 h-6 text-teal-600 mr-3 flex-shrink-0" />
                             <h1 className="text-xl md:text-2xl font-semibold text-gray-800">
                                 {activeTab} ({selectedBusiness.name})
                             </h1>
                        </div>
                        {/* (โค้ดแสดงผล การ์ด 4 ใบ + ตาราง เหมือนเดิม) */}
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
            user={user} // <-- 11. ส่ง user (ที่เป็น state) เข้าไป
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

