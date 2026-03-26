'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic'; 
import { LayoutDashboard, CreditCard, ArrowDownLeft, ArrowUpRight, FileText, Settings, HelpCircle, Loader2 } from 'lucide-react';
import DashboardLayout, { UserProfile } from '../components/dashboard/DashboardLayout';
// ลบ import FinancialPage แบบธรรมดาที่ซ้ำซ้อนออกไป (เพราะเราใช้แบบ dynamic ด้านล่างแล้ว)

// 1. Import 'DocumentsTab' (แบบ Dynamic)
const DocumentsTab = dynamic(
  () => import('../components/dashboard/DocumentsTab'),
  { 
    ssr: false,
    loading: () => (
      <div className="flex justify-center items-center py-20">
        <Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
        <span className="ml-3 text-gray-500">กำลังโหลดเครื่องมือเอกสาร...</span>
      </div>
    )
  }
);

// 👇 เพิ่มการ Import FinancialTab ตรงนี้ครับ 👇
const FinancialTab = dynamic(
  () => import('../components/dashboard/financial/FinancialTab'),
  { 
    ssr: false,
    loading: () => (
      <div className="flex justify-center items-center py-20">
        <Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
        <span className="ml-3 text-gray-500">กำลังโหลดข้อมูลการเงิน...</span>
      </div>
    )
  }
);
// 👆 จบการเพิ่ม Import 👆

// --- 2. Import 'SettingsTab' ---
import SettingsTab from '../components/dashboard/SettingsTab';
// ----------------------------------------

// ✅ จุดที่ 1: เพิ่มคำว่า role เข้าไปใน Interface Business ให้ระบบรู้จัก
interface Business {
  id: string;
  name: string; 
  office: string;
  role?: string; // 🌟 เพิ่มบรรทัดนี้ เพื่อรับค่า Role ของกิจการนั้นๆ
}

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
    
    const [user, setUser] = useState<UserProfile | null>(null);
    const [businesses, setBusinesses] = useState<Business[]>([]); 
    const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null); 
    const [dashboardData, setDashboardData] = useState<HomeData | null>(null);
    const [isLoading, setIsLoading] = useState(true); 
    const [error, setError] = useState<string | null>(null);

    const businessId = searchParams.get('businessId');

    useEffect(() => {
        if (!businessId) {
            router.push('/select');
            return;
        }

        const fetchData = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const [userResponse, dataResponse, businessesResponse] = await Promise.all([
                    fetch('/api/me'), 
                    fetch(`/api/dashboard?businessId=${businessId}`), 
                    fetch('/api/businesses') 
                ]);

                if (!userResponse.ok) throw new Error('Failed to fetch user data');
                const userData: UserProfile = await userResponse.json();
                setUser(userData); 

                if (!dataResponse.ok) {
                    const errData = await dataResponse.json();
                    throw new Error(errData.message || 'Failed to fetch dashboard data');
                }
                const data: HomeData = await dataResponse.json();
                setDashboardData(data);

                if (!businessesResponse.ok) {
                    const errData = await businessesResponse.json();
                    throw new Error(errData.message || 'Failed to fetch businesses');
                }
                
                // ✅ จุดที่ 2: ดึงค่า role มาจาก API แล้วเก็บใส่ State ของธุรกิจ
                const businessesDataRaw: { id: string, businessName: string, office: string, role: string }[] = await businessesResponse.json();
                const businessesData: Business[] = businessesDataRaw.map(b => ({
                    id: b.id,
                    name: b.businessName, 
                    office: b.office,
                    role: b.role // 🌟 ดึง role จาก API มาใช้งาน
                }));
                setBusinesses(businessesData); 

                const currentBusiness = businessesData.find(b => b.id === businessId);
                if (currentBusiness) {
                    setSelectedBusiness(currentBusiness);
                } else if (businessesData.length > 0) {
                    setSelectedBusiness(businessesData[0]);
                    router.push(`/dashboard?businessId=${businessesData[0].id}`); 
                } else {
                    router.push('/create');
                }
                
            } catch (err: unknown) {
                let message = 'เกิดข้อผิดพลาดในการดึงข้อมูล';
                if (err instanceof Error) {
                    message = err.message;
                    if (message.includes('fetch user')) {
                        router.push('/login');
                        return;
                    }
                }
                setError(message);
                console.error(err);
            } finally {
                setIsLoading(false); 
            }
        };
        fetchData();
    }, [businessId, router]); 

    const handleTabClick = (tabName: string) => { setActiveTab(tabName); };
    const handleSelectBusiness = (business: { id: string; name: string; }) => { 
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

    const renderTabContent = () => {
        const renderHeader = (
            <div className="flex items-center mb-6 border-b border-gray-200 pb-4">
                <ActiveIcon className="w-6 h-6 text-teal-600 mr-3 flex-shrink-0" />
                <h1 className="text-xl md:text-2xl font-semibold text-gray-800 flex items-center flex-wrap gap-3">
                    {activeTab} ({selectedBusiness?.name}) 
                    {/* 🌟 (แถม) โชว์ป้ายกำกับสิทธิ์หลังชื่อร้านให้รู้ตัว */}
                    {selectedBusiness?.role && (
                        <span className={`text-xs px-2.5 py-1 rounded-md font-bold tracking-wide ${selectedBusiness.role === 'ADMIN' ? 'bg-indigo-100 text-indigo-700 border border-indigo-200' : 'bg-teal-100 text-teal-700 border border-teal-200'}`}>
                            {selectedBusiness.role === 'ADMIN' ? 'ผู้ดูแลระบบ' : 'พนักงาน'}
                        </span>
                    )}
                </h1>
            </div>
        );

        switch (activeTab) {
            case 'หน้าหลัก':
                if (!dashboardData) return <div className="text-center text-gray-500 py-10">ไม่พบข้อมูล Dashboard</div>;
                const data = dashboardData;
                return (
                    <>
                        {renderHeader}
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
            
            // 👇 เพิ่ม Case สำหรับ 'การเงิน' ตรงนี้ครับ (เพื่อให้แท็บกดแล้วเปลี่ยนหน้าได้) 👇
            case 'การเงิน':
                return (
                    <>
                        {renderHeader}
                        <FinancialTab businessId={selectedBusiness?.id || ''} userRole={selectedBusiness?.role} />
                    </>
                );

            case 'เอกสาร':
                return (
                    <>
                        {renderHeader}
                        {/* 👇 เติม userRole เข้าไปให้หน้าเอกสาร เพื่อให้ปุ่ม 'ลบ' แสดงเฉพาะ Admin */}
                        <DocumentsTab businessId={selectedBusiness?.id || ''} userRole={selectedBusiness?.role} />
                    </>
                );
            
            case 'ตั้งค่า':
                return (
                    <>
                        {renderHeader}
                        {/* ✅ จุดที่ 3: ตรงนี้สำคัญที่สุด! ส่ง userRole เป็น selectedBusiness?.role ของร้านนี้ ไม่ใช่ user?.role */}
                        <SettingsTab businessId={selectedBusiness?.id || ''} userRole={selectedBusiness?.role} />
                    </>
                );

             default:
                 return ( 
                     <>
                          {renderHeader}
                          <p>เนื้อหาสำหรับส่วน "{activeTab}" จะแสดงที่นี่...</p>
                     </>
                 );
        }
    };

    if (isLoading || !user || !selectedBusiness) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <Loader2 className="w-10 h-10 text-teal-500 animate-spin" />
            </div>
        );
    }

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