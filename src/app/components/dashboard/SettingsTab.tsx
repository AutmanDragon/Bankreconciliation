'use client';

import { useEffect, useState } from 'react';
import { 
  Building2, 
  Users, 
  BookOpen,
  History,
  ChevronRight 
} from 'lucide-react';

import BusinessSettings from './settings/BusinessSettings';
import UserSettings from './settings/UserSettings';
import AccountingPolicySettings from './settings/AccountingPolicySettings';
import AuditLogSettings from './settings/AuditLogSettings';

const subTabs = [
  { id: 'business', label: 'ตั้งค่ากิจการ', icon: Building2 },
  { id: 'users', label: 'ผู้ใช้งาน', icon: Users },
  { id: 'accounting', label: 'นโยบายบัญชี', icon: BookOpen }, 
  { id: 'auditlog', label: 'ประวัติการใช้งาน', icon: History },
];

export default function SettingsTab({ businessId, userRole }: { businessId: string; userRole?: string }) {
  const [activeSubTab, setActiveSubTab] = useState('business');
  const isAdmin = userRole?.toUpperCase() === 'ADMIN';

  // กรองเมนูที่เฉพาะ ADMIN
  const visibleTabs = subTabs.filter(tab => {
    if ((tab.id === 'users' || tab.id === 'auditlog') && !isAdmin) return false;
    return true;
  });

  useEffect(() => {
    if (!visibleTabs.some((tab) => tab.id === activeSubTab)) {
      setActiveSubTab('business');
    }
  }, [activeSubTab, visibleTabs]);

  const renderContent = () => {
    switch (activeSubTab) {
      case 'business': return <BusinessSettings businessId={businessId} userRole={userRole} />;
      case 'users': return isAdmin ? <UserSettings businessId={businessId} /> : null;
      // 👇 เติม businessId และ userRole ส่งไปให้ลูกทั้ง 2 หน้า
      case 'accounting': return <AccountingPolicySettings businessId={businessId} userRole={userRole} />;
      case 'auditlog': return isAdmin ? <AuditLogSettings businessId={businessId} /> : null;
      default: return null;
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 min-h-[600px] animate-fade-in">
      
      {/* --- Sidebar --- */}
      <aside className="w-full lg:w-72 flex-shrink-0">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden sticky top-24">
            <div className="p-4 bg-gray-50/50 border-b border-gray-100">
                <h2 className="font-semibold text-gray-800">การตั้งค่า</h2>
                <p className="text-xs text-gray-500 mt-0.5">จัดการข้อมูลและระบบของคุณ</p>
            </div>
            <nav className="flex flex-col p-2 space-y-1">
            {visibleTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeSubTab === tab.id;
                return (
                <button
                    key={tab.id}
                    onClick={() => setActiveSubTab(tab.id)}
                    className={`group flex items-center justify-between w-full p-3 rounded-xl text-left transition-all duration-200 ${
                    isActive
                        ? 'bg-teal-50 text-teal-700 shadow-sm ring-1 ring-teal-100'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                >
                    <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg transition-colors ${isActive ? 'bg-white shadow-sm' : 'bg-gray-100 group-hover:bg-white group-hover:shadow-sm'}`}>
                            <Icon className={`w-4 h-4 ${isActive ? 'text-teal-600' : 'text-gray-500'}`} />
                        </div>
                        <div>
                            <span className="block text-sm font-medium">{tab.label}</span>
                        </div>
                    </div>
                    {isActive && <ChevronRight className="w-4 h-4 text-teal-500" />}
                </button>
                );
            })}
            </nav>
        </div>
      </aside>

      {/* --- Content --- */}
      <div className="flex-1 min-w-0">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8 h-full">
            {renderContent()}
        </div>
      </div>

      <style jsx global>{`
        @keyframes fade-in { 0% { opacity: 0; transform: translateY(5px); } 100% { opacity: 1; transform: translateY(0); } }
        .animate-fade-in { animation: fade-in 0.3s ease-out; }
      `}</style>
    </div>
  );
}