'use client';

// 1. Imports: เพิ่ม createPortal และไอคอนที่จำเป็น
import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom'; // <--- Import ที่จำเป็นสำหรับ Portal
import Image from 'next/image';
import Link from 'next/link';
import {
  LayoutDashboard,
  CreditCard,
  ArrowDownLeft,
  ArrowUpRight,
  FileText,
  Settings,
  LogOut,
  Loader2 // <--- Import ที่จำเป็นสำหรับ Loading
} from 'lucide-react';

// 2. Interfaces: ใช้ Interfaces ล่าสุดของเราที่รองรับ UserProfile | null
export interface UserProfile {
  id: string;
  email: string;
  username: string;
  role: string;
}

interface DashboardLayoutProps {
    children: React.ReactNode;
    businesses: { id: string; name: string }[];
    selectedBusiness: { id: string; name: string };
    user: UserProfile | null; // <-- ใช้ Type ที่ถูกต้อง
    onSelectBusiness: (business: { id: string; name: string }) => void;
    activeTab: string;
    onTabClick: (tabName: string) => void;
    onLogout: () => void;
}
// -----------------------------------------------------------------

// 3. Tabs Configuration: ใช้ Tabs array ล่าสุดของเรา (ที่มี icons)
const tabs = [
    { key: 'home',     label: 'หน้าหลัก', icon: LayoutDashboard },
    { key: 'finance',  label: 'การเงิน',  icon: CreditCard },
    { key: 'income',   label: 'รายรับ',   icon: ArrowDownLeft },
    { key: 'expense',  label: 'รายจ่าย',  icon: ArrowUpRight },
    { key: 'documents',label: 'เอกสาร',   icon: FileText },
    { key: 'settings', label: 'ตั้งค่า',   icon: Settings },
];
// -----------------------------------------------------------------

// --- Portal Component (จากโค้ดใหม่) ---
function Portal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(children, document.body);
}

// --- useOnClickOutside Hook (จากโค้ดใหม่ - แก้ไข Type) ---
function useOnClickOutside(
  // 4. แก้ไข Type: เพิ่ม | null เพื่อให้รองรับ Ref ที่ยังไม่ mount
  targets: Array<React.RefObject<HTMLElement | null>>, 
  handler: () => void) {
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const inside = targets.some(ref => ref.current?.contains(e.target as Node));
      if (!inside) handler();
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [targets, handler]);
}
// ---------------------------------------------------------

// --- Main Layout Component ---
export default function DashboardLayout({
    children,
    businesses,
    selectedBusiness,
    user,
    onSelectBusiness,
    activeTab,
    onTabClick,
    onLogout
}: DashboardLayoutProps) {
  // State และ Logic การจัดการ Dropdown (จากโค้ดใหม่)
  const [companyOpen, setCompanyOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const profileBtnRef = useRef<HTMLButtonElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const [profileMenuPos, setProfileMenuPos] =
  useState<{ top:number; left:number; width:number } | null>(null);
  
  const companyBtnRef = useRef<HTMLButtonElement>(null);
  const companyMenuRef = useRef<HTMLDivElement>(null);
  const [companyMenuPos, setCompanyMenuPos] = useState<{ top: number; left: number; width: number } | null>(null);

  const placeProfileMenu = () => {
    if (!profileBtnRef.current) return;
    const r = profileBtnRef.current.getBoundingClientRect();
    const desiredWidth = 224; // ≈ w-56
    const maxLeft = window.innerWidth - desiredWidth - 8;
    const left = Math.max(8, Math.min(r.right - desiredWidth, maxLeft));
    setProfileMenuPos({ top: r.bottom + 8, left, width: desiredWidth });
  };
  
  const toggleProfileMenu = () => {
    if (profileOpen) setProfileOpen(false);
    else {
      placeProfileMenu();
      setProfileOpen(true);
    }
  };

  const placeCompanyMenu = () => {
    if (!companyBtnRef.current) return;
    const r = companyBtnRef.current.getBoundingClientRect();
    setCompanyMenuPos({
      top: r.bottom + 8,
      left: r.left,
      width: Math.max(256, r.width),
    });
  };

  const toggleCompanyMenu = () => {
    if (companyOpen) setCompanyOpen(false);
    else {
      placeCompanyMenu();
      setCompanyOpen(true);
    }
  };

  // 5. แก้ไข Type: เพิ่ม | null ให้ตรงกับ Hook ที่แก้ไข
  useOnClickOutside([companyBtnRef, companyMenuRef], () => setCompanyOpen(false));
  useOnClickOutside([profileBtnRef, profileMenuRef], () => setProfileOpen(false));
  // --------------------------------------------------

  // useEffects สำหรับ re-compute (จากโค้ดใหม่)
  useEffect(() => {
    if (!companyOpen) return;
    const recompute = () => placeCompanyMenu();
    window.addEventListener('resize', recompute);
    window.addEventListener('scroll', recompute, { passive: true });
    return () => {
      window.removeEventListener('resize', recompute);
      window.removeEventListener('scroll', recompute);
    };
  }, [companyOpen]);
  
  useEffect(() => {
    if (!profileOpen) return;
    const recompute = () => placeProfileMenu();
    window.addEventListener('resize', recompute);
    window.addEventListener('scroll', recompute, { passive: true });
    return () => {
      window.removeEventListener('resize', recompute);
      window.removeEventListener('scroll', recompute);
    };
  }, [profileOpen]);

  // Handlers (จาก Logic เดิมของเรา)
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
        {/* Header Section (UI ใหม่) */}
        <header className="bg-gradient-to-r from-teal-500 via-cyan-600 to-teal-600 sticky top-0 z-10 shadow-sm">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-32"> {/* ความสูง Header ใหม่ */}
                    {/* Left Side */}
                    <div className="flex items-center gap-6">
                         <Link href="/" className="flex-shrink-0">
                            <Image
                                src="/breco-logo1.png"
                                alt="BReco Logo"
                                width={146} // ขนาดใหม่
                                height={48} // ขนาดใหม่
                                style={{ objectFit: 'contain' }}
                                priority
                            />
                         </Link>
                        <div className="relative hidden md:block">
                            <button
                              ref={companyBtnRef}
                              onClick={toggleCompanyMenu}
                              className="text-white/90 hover:text-white inline-flex items-center gap-2 text-sm bg-white/5 hover:bg-white/15 px-3 py-1.5 rounded-lg transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                            >
                              {/* 6. ใช้ selectedBusiness จาก Props */}
                              {selectedBusiness.name}
                              <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${companyOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {companyOpen && companyMenuPos && (
                              <Portal>
                                <div
                                  ref={companyMenuRef}
                                  className="fixed bg-white shadow-lg rounded-xl ring-1 ring-black/5 animate-fade-in-down z-[9999]"
                                  style={{ top: companyMenuPos.top, left: companyMenuPos.left, minWidth: companyMenuPos.width }}
                                >
                                  {/* 7. ใช้ businesses จาก Props */}
                                  {businesses.map((c) => (
                                    <button
                                      key={c.id}
                                      onClick={() => handleSelectAndCloseCompany(c)}
                                      className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors duration-150"
                                    >
                                      {c.name}
                                    </button>
                                  ))}
                                  <div className="border-t border-gray-100 my-1" />
                                  <Link
                                    href="/create"
                                    className="block px-4 py-2 text-sm text-blue-600 hover:bg-slate-50 transition-colors duration-150"
                                    onClick={() => setCompanyOpen(false)}
                                  >
                                    + สร้างธุรกิจใหม่
                                  </Link>
                                </div>
                              </Portal>
                            )}
                        </div>
                    </div>
                    {/* Right Side */}
                    <div className="flex items-center text-white/90">
                         <div className="relative">
                             <button
                                ref={profileBtnRef}
                                onClick={toggleProfileMenu}
                                className="flex items-center gap-3 bg-white/10 hover:bg-white/20 pl-2 pr-3 py-1.5 rounded-full transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                             >
                                 <MenuIcon className="w-5 h-5 md:hidden" />
                                 {/* 8. ใช้ user.username จาก Props */}
                                 <span className="hidden md:block text-sm font-medium">
                                    {user ? user.username : 'Loading...'}
                                 </span>
                                 <div className="w-8 h-8 rounded-full bg-white/20 grid place-items-center flex-shrink-0">
                                     {/* 9. ใช้ Loader2 ที่ import มา */}
                                     {user ? (
                                        <UserCircle className="w-6 h-6 text-white" />
                                     ) : (
                                        <Loader2 className="w-5 h-5 text-white animate-spin" />
                                     )}
                                 </div>
                                 <ChevronDown className={`w-4 h-4 hidden md:block transition-transform duration-200 ${profileOpen ? 'rotate-180' : ''}`} />
                             </button>
                             {profileOpen && profileMenuPos && (
                                <Portal>
                                  <div
                                    ref={profileMenuRef}
                                    className="fixed bg-white shadow-lg rounded-xl ring-1 ring-black/5 animate-fade-in-down z-[9999]"
                                    style={{ top: profileMenuPos.top, left: profileMenuPos.left, minWidth: profileMenuPos.width }}
                                  >
                                    {/* 10. ใช้ Dropdown Menu ที่มี Logic ของเรา */}
                                    <div className="px-4 py-3 border-b border-gray-100">
                                        <p className="text-sm font-semibold text-gray-900 truncate">{user?.username ?? 'Loading...'}</p>
                                        <p className="text-xs text-gray-500 truncate">{user?.email ?? '...'}</p>
                                    </div>
                                    <Link
                                      href="/profile"
                                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors duration-150"
                                      onClick={() => setProfileOpen(false)}
                                    >
                                      โปรไฟล์
                                    </Link>
                                    <Link
                                      href="/settings"
                                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors duration-150"
                                      onClick={() => setProfileOpen(false)}
                                    >
                                      ตั้งค่าบัญชี
                                    </Link>
                                    <div className="border-t border-gray-100 my-1"></div>
                                    <button
                                      onClick={handleLogoutAndClose} // <-- ใช้ Handler ของเรา
                                      className="w-full text-left flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors duration-150"
                                    >
                                      <LogOut className="w-4 h-4 mr-2" />
                                      ออกจากระบบ
                                    </button>
                                    {/* ---------------------------------- */}
                                  </div>
                                </Portal>
                             )}
                         </div>
                    </div>
                </div>
            </div>
        </header>

        {/* --- Tabs Section (UI ใหม่) --- */}
        <nav className="flex justify-center -mt-4 bg-transparent sticky top-20 z-20">
            <div className="flex w-full max-w-7xl bg-white shadow-md rounded-lg">
                {/* 11. ใช้ tabs array และ Logic ของเรา */}
                {tabs.map((tab, index) => {
                    const active = tab.label === activeTab;
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.key}
                            onClick={() => onTabClick(tab.label)} // <-- ใช้ Handler ของเรา
                            className={`flex-1 flex items-center justify-center gap-2 py-4
                                        rounded-lg text-base font-medium
                                        transition-all duration-200
                                        ${
                                          active
                                            ? 'bg-[#E8F7EE] text-gray-900 shadow-inner' // <-- UI ใหม่
                                            : 'text-gray-600 hover:bg-gray-50'
                                        }
                                        ${index === 0 ? '' : 'border-l border-gray-100'}
                                      `}
                        >
                            <Icon
                                className={`w-5 h-5 ${
                                active ? 'text-[#1F7A57]' : 'text-gray-400' // <-- UI ใหม่
                                }`}
                            />
                            {tab.label}
                        </button>
                    );
                })}
                {/* -------------------------------- */}
            </div>
        </nav>
        {/* ------------------------ */}

        {/* Main Content Area (UI ใหม่) */}
        <main className="flex-grow px-4 sm:px-6 lg:px-8 py-8">
            <div className="max-w-7xl mx-auto">
                {/* 12. Main Content จะถูก render ที่นี่ (จาก page.tsx) */}
                {/* ไม่ต้องมีกล่องขาวครอบ เพราะ page.tsx จะจัดการเอง */}
                {children}
            </div>
        </main>

        <footer className="py-4 text-center text-xs text-gray-400">
             © {new Date().getFullYear()} BReco • All rights reserved.
        </footer>
         {/* Animation Style (จากโค้ดใหม่) */}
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

// Inline SVGs (จากโค้ดใหม่)
function ChevronDown({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" className={className || 'w-4 h-4'} fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
}
function MenuIcon({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" className={className || 'w-6 h-6'} fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
}
function UserCircle({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" className={className || 'w-8 h-8'} fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 12a5 5 0 100-10 5 5 0 000 10z" fill="currentColor" opacity="0.25" />
          <path d="M4 20a8 8 0 1116 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
}

