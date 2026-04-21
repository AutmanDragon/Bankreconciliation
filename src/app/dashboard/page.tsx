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

// 👇 Income Tab (wrapper component)
const IncomeTab = dynamic(
  () => import('../components/dashboard/incom/IncomeTab'),
  { ssr: false, loading: () => <div className="flex justify-center items-center py-20"><Loader2 className="w-8 h-8 text-gray-400 animate-spin" /><span className="ml-3 text-gray-500">กำลังโหลดข้อมูลรายรับ...</span></div> }
);
// 👆 จบ Income Tab 👆

// 👇 Expense Tab (wrapper component)
const ExpenseTab = dynamic(
  () => import('../components/dashboard/expenses/ExpenseTab'),
  { ssr: false, loading: () => <div className="flex justify-center items-center py-20"><Loader2 className="w-8 h-8 text-gray-400 animate-spin" /><span className="ml-3 text-gray-500">กำลังโหลดข้อมูลรายจ่าย...</span></div> }
);
// 👆 จบ Expense Tab 👆

const HomeTab = dynamic(
    () => import('../components/dashboard/home/DashboardPage'),
    { ssr: false, loading: () => <div className="flex justify-center items-center py-20"><Loader2 className="w-8 h-8 text-gray-400 animate-spin" /><span className="ml-3 text-gray-500">กำลังโหลดหน้าหลัก...</span></div> }
);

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
    const [isLoading, setIsLoading] = useState(true); 

    const businessId = searchParams.get('businessId');

    useEffect(() => {
        if (!businessId) {
            router.push('/select');
            return;
        }

        const fetchData = async () => {
            setIsLoading(true);
            try {
                const [userResponse, businessesResponse] = await Promise.all([
                    fetch('/api/me'), 
                    fetch('/api/businesses') 
                ]);

                if (!userResponse.ok) throw new Error('Failed to fetch user data');
                const userData: UserProfile = await userResponse.json();
                setUser(userData); 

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
                <ActiveIcon className="w-6 h-6 text-teal-600 mr-3 shrink-0" />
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
                return (
                    <>
                        {renderHeader}
                        <HomeTab
                            businessName={selectedBusiness?.name || 'ธุรกิจของคุณ'}
                            businessId={selectedBusiness?.id || ''}
                        />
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

            case 'รายรับ':
                return (
                    <>
                        {renderHeader}
                        <IncomeTab businessId={selectedBusiness?.id || ''} />
                    </>
                );

            case 'รายจ่าย':
                return (
                    <>
                        {renderHeader}
                        <ExpenseTab businessId={selectedBusiness?.id || ''} />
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
                          <p>เนื้อหาสำหรับส่วน {activeTab} จะแสดงที่นี่...</p>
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