'use client';

import { useState, useRef, useEffect } from 'react';
// import { usePathname, useRouter } from 'next/navigation';
import Image from 'next/image'; // Import Image component
import Link from 'next/link';
import { LayoutDashboard, CreditCard, ArrowDownLeft, ArrowUpRight, FileText, Settings, LogOut, Loader2 } from 'lucide-react'; // เพิ่ม Loader2

// --- 1. สร้าง Type สำหรับ User (เพื่อให้ใช้ซ้ำได้) ---
export interface UserProfile {
  id: string;
  email: string;
  username: string; // นี่คือ "ชื่อจริง"
  role: string;
}
// ----------------------------------------------

// --- 2. อัปเดต Props Interface ---
interface DashboardLayoutProps {
    children: React.ReactNode;
    businesses: { id: string; name: string }[];
    selectedBusiness: { id: string; name: string };
    user: UserProfile | null; // <-- เปลี่ยน type: user อาจจะเป็น null (ขณะโหลด)
    onSelectBusiness: (business: { id: string; name: string }) => void;
    activeTab: string;
    onTabClick: (tabName: string) => void;
    onLogout: () => void;
}
// ---------------------------------

// --- Tabs Configuration (Keep as is) ---
const tabs = [
    { key: 'home',     label: 'หน้าหลัก', icon: LayoutDashboard },
    { key: 'finance',  label: 'การเงิน',  icon: CreditCard },
    { key: 'income',   label: 'รายรับ',   icon: ArrowDownLeft },
    { key: 'expense',  label: 'รายจ่าย',  icon: ArrowUpRight },
    { key: 'documents',label: 'เอกสาร',   icon: FileText },
    { key: 'settings', label: 'ตั้งค่า',   icon: Settings },
];

// --- Hook for Outside Click (Keep as is) ---
function useOutsideAlerter(ref: React.RefObject<HTMLDivElement | null>, callback: () => void) {
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        callback();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [ref, callback]);
}

// --- Main Layout Component ---
export default function DashboardLayout({
    children,
    businesses,
    selectedBusiness,
    user, // user อาจจะเป็น null
    onSelectBusiness,
    activeTab,
    onTabClick,
    onLogout
}: DashboardLayoutProps) {
  const [companyOpen, setCompanyOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const companyDropdownRef = useRef<HTMLDivElement>(null);
  const profileDropdownRef = useRef<HTMLDivElement>(null);
  useOutsideAlerter(companyDropdownRef, () => setCompanyOpen(false));
  useOutsideAlerter(profileDropdownRef, () => setProfileOpen(false));

  const handleSelectAndCloseCompany = (business: { id: string; name: string }) => {
      onSelectBusiness(business);
      setCompanyOpen(false);
  };

  const handleLogoutAndClose = () => {
      onLogout();
      setProfileOpen(false);
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 font-sans">
        <header className="bg-gradient-to-r from-teal-500 via-cyan-600 to-teal-600 sticky top-0 z-30 shadow-sm">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-20">
                    {/* Left Side (Logo & Business Selector) */}
                    <div className="flex items-center gap-6">
                         <Link href="/" className="flex-shrink-0">
                            <Image
                                src="/breco-logo1.png"
                                alt="BReco Logo"
                                width={130}
                                height={40}
                                style={{ objectFit: 'contain' }}
                                priority
                            />
                         </Link>
                        <div className="relative hidden md:block" ref={companyDropdownRef}>
                            <button
                                onClick={() => setCompanyOpen(!companyOpen)}
                                className="text-white/90 hover:text-white inline-flex items-center gap-2 text-sm bg-white/5 hover:bg-white/15 px-3 py-1.5 rounded-lg transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                            >
                                {selectedBusiness.name}
                                <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${companyOpen ? 'rotate-180' : ''}`} />
                            </button>
                            {/* (Business Dropdown content... เหมือนเดิม) */}
                            {companyOpen && (
                                <div className="absolute left-0 mt-2 w-64 origin-top-left bg-white shadow-lg rounded-xl overflow-hidden z-50 ring-1 ring-black ring-opacity-5 animate-fade-in-down">
                                     {businesses.map((c) => (
                                        <button key={c.id} onClick={() => handleSelectAndCloseCompany(c)} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors duration-150">
                                            {c.name}
                                        </button>
                                    ))}
                                    <div className="border-t border-gray-100 my-1"></div>
                                     <Link href="/create" className="block px-4 py-2 text-sm text-blue-600 hover:bg-slate-50 transition-colors duration-150" onClick={() => setCompanyOpen(false)}>
                                         + สร้างธุรกิจใหม่
                                     </Link>
                                </div>
                            )}
                        </div>
                    </div>
                    {/* Right Side (User Menu) */}
                    <div className="flex items-center text-white/90">
                         <div className="relative" ref={profileDropdownRef}>
                             <button
                                 onClick={() => setProfileOpen(!profileOpen)}
                                 className="flex items-center gap-3 bg-white/10 hover:bg-white/20 pl-2 pr-3 py-1.5 rounded-full transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                             >
                                 <MenuIcon className="w-5 h-5 md:hidden" />
                                 {/* --- 3. อัปเดตการแสดงผลชื่อ --- */}
                                 <span className="hidden md:block text-sm font-medium">
                                    {/* ถ้ามี user ให้แสดง user.username, ถ้าไม่มี (กำลังโหลด) ให้แสดง "Loading..." */}
                                    {user ? user.username : 'Loading...'} 
                                 </span>
                                 {/* ----------------------------- */}
                                 <div className="w-8 h-8 rounded-full bg-white/20 grid place-items-center flex-shrink-0">
                                     {/* 4. อัปเดต Icon ตอนกำลังโหลด */}
                                     {user ? (
                                        <UserCircle className="w-6 h-6 text-white" />
                                     ) : (
                                        <Loader2 className="w-5 h-5 text-white animate-spin" />
                                     )}
                                     {/* ------------------------- */}
                                 </div>
                                 <ChevronDown className={`w-4 h-4 hidden md:block transition-transform duration-200 ${profileOpen ? 'rotate-180' : ''}`} />
                             </button>
                             {/* (User Dropdown content... เหมือนเดิม) */}
                             {profileOpen && (
                                 <div className="absolute right-0 mt-2 w-56 origin-top-right bg-white shadow-lg rounded-xl overflow-hidden z-50 ring-1 ring-black ring-opacity-5 animate-fade-in-down">
                                      <div className="py-1">
                                          <div className="px-4 py-2 border-b border-gray-100">
                                            <p className="text-sm font-medium text-gray-900 truncate">{user ? user.username : 'Loading...'}</p>
                                            <p className="text-xs text-gray-500 truncate">{user ? user.email : '...'}</p>
                                          </div>
                                          <Link href="/profile" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors duration-150" onClick={() => setProfileOpen(false)}>โปรไฟล์</Link>
                                          <Link href="/settings" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors duration-150" onClick={() => setProfileOpen(false)}>ตั้งค่าบัญชี</Link>
                                          <div className="border-t border-gray-100 my-1"></div>
                                          <button onClick={handleLogoutAndClose} className="w-full text-left flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors duration-150">
                                              <LogOut className="w-4 h-4 mr-2" />
                                              ออกจากระบบ
                                          </button>
                                      </div>
                                 </div>
                             )}
                         </div>
                    </div>
                </div>
            </div>

            {/* 2. ส่วน Tabs (สีขาว) - (เหมือนเดิม) */}
            <div className="bg-white shadow-md border-b border-gray-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                     <nav className="flex justify-center h-16 -mb-px"> 
                         {tabs.map(tab => {
                             const active = tab.label === activeTab;
                             const Icon = tab.icon;
                             return (
                                 <button
                                     key={tab.key}
                                     onClick={() => onTabClick(tab.label)}
                                     className={`flex items-center gap-2 px-5 py-3 text-sm font-medium whitespace-nowrap focus:outline-none border-b-2 transition duration-150 ${
                                         active
                                         ? 'border-teal-500 text-teal-600'
                                         : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                     }`}
                                 >
                                    <Icon className={`w-5 h-5 flex-shrink-0 ${active ? 'text-teal-500' : 'text-gray-400'}`} />
                                     {tab.label}
                                 </button>
                             );
                         })}
                     </nav>
                </div>
            </div>
        </header>
        {/* ------------------------ */}

        {/* Main Content Area - (เหมือนเดิม) */}
        <main className="flex-grow px-4 sm:px-6 lg:px-8 py-8">
            <div className="max-w-7xl mx-auto">
                {children}
            </div>
        </main>

        <footer className="py-4 text-center text-xs text-gray-400">
             © {new Date().getFullYear()} BReco • All rights reserved.
        </footer>
         {/* Animation Style (Keep as is) */}
        <style jsx global>{`
            @keyframes fade-in-down {
                0% { opacity: 0; transform: translateY(-10px); }
                100% { opacity: 1; transform: translateY(0); }
            }
            .animate-fade-in-down { animation: fade-in-down 0.2s ease-out; }
        `}</style>
    </div>
  );
}

// Inline SVGs (Keep as is)
function ChevronDown({ className }: { className?: string }) { /* ... SVG ... */
    return (
        <svg viewBox="0 0 24 24" className={className || 'w-4 h-4'} fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
}
function MenuIcon({ className }: { className?: string }) { /* ... SVG ... */
    return (
        <svg viewBox="0 0 24 24" className={className || 'w-6 h-6'} fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
}
function UserCircle({ className }: { className?: string }) { /* ... SVG ... */
    return (
        <svg viewBox="0 0 24 24" className={className || 'w-8 h-8'} fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 12a5 5 0 100-10 5 5 0 000 10z" fill="currentColor" opacity="0.25" />
          <path d="M4 20a8 8 0 1116 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
}

