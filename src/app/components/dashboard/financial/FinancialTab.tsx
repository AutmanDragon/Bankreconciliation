'use client';

import { useState } from "react";
import { ShieldAlert } from "lucide-react";
import AccountCard from "./AccountCard";
import AddAccountModal from "./AddAccountModal";
import AccountStatement from "./AccountStatement"; // 🌟 Import ไฟล์หน้า Statement ที่คุณเพิ่งสร้าง

export type Account = {
  id: number;
  type: "cash" | "bank" | "ewallet" | "advance";
  name: string;
  code: string;
  amount: number;
  icon: string;
  bankName?: string;
  accountNumber?: string;
  provider?: string;
};

type TabKey = "cash" | "advance" | "reconcile" | "chart";

const tabs = [
  { key: "cash", label: "เงินสด / ธนาคาร / e-Wallet" },
  { key: "advance", label: "สำรองรับจ่าย" },
  { key: "reconcile", label: "กระทบยอด" },
  { key: "chart", label: "ผังบัญชี" },
] as const;

export default function FinancialTab({ businessId, userRole }: { businessId: string; userRole?: string }) {
  const isAdmin = userRole === 'ADMIN';

  const [activeTab, setActiveTab] = useState<TabKey>("cash");
  const [accounts, setAccounts] = useState<Account[]>([
    { id: 1, type: "cash", name: "เงินสด", code: "CSH001", amount: 366755.8, icon: "💵" },
    { id: 2, type: "bank", name: "ธนาคารกสิกรไทย", code: "ktb", amount: 1250000, icon: "🏦", bankName: "ktb", accountNumber: "1234567890" },
    { id: 3, type: "advance", name: "เงินทดรองผู้จัดการ", code: "ADV001", amount: 20000, icon: "📦" },
  ]);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);

  // 🌟 สร้างตัวจำว่า "กำลังกดดู Statement ของบัญชีไหนอยู่"
  const [viewingStatementFor, setViewingStatementFor] = useState<Account | null>(null);

  const handleDeleteAccount = (id: number) => { if (!isAdmin) return; setDeleteId(id); };
  const handleEditAccount = (account: Account) => { if (!isAdmin) return; setEditingAccount(account); setIsModalOpen(true); };
  const handleAddAccount = (account: Account) => {
    if (!isAdmin) return; 
    if (editingAccount) {
      setAccounts((prev) => prev.map((a) => (a.id === account.id ? account : a)));
      setEditingAccount(null);
    } else {
      setAccounts((prev) => [...prev, account]);
    }
  };
  const confirmDelete = () => {
    if (!isAdmin) return;
    if (deleteId !== null) { setAccounts((prev) => prev.filter((a) => a.id !== deleteId)); setDeleteId(null); }
  };

  // 🌟 ถ้าระบบจำได้ว่ากำลังดู Statement อยู่ ให้สลับไปเรนเดอร์หน้า Statement แทนหน้าการ์ด
  if (viewingStatementFor) {
      return (
          <div className="w-full bg-transparent min-h-screen animate-fade-in pt-2">
              <AccountStatement 
                  account={viewingStatementFor} 
                  isAdmin={isAdmin} 
                  onBack={() => setViewingStatementFor(null)} // 🌟 ส่งปุ่มกดกลับไป
              />
          </div>
      );
  }

  // ---------------- ลงไปด้านล่างคือหน้าจอแสดงการ์ดปกติ ----------------
  return (
    <div className="w-full bg-transparent min-h-screen animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4 mb-6">
          <div>
              <h3 className="text-xl font-bold text-gray-900 tracking-tight">บัญชีการเงิน</h3>
              <p className="text-sm font-medium text-gray-500 mt-1">จัดการสมุดบัญชีธนาคารและเงินสดของกิจการ</p>
          </div>
      </div>

      {!isAdmin && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 mb-6">
              <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                  <h4 className="text-sm font-bold text-amber-800">คุณมีสิทธิ์เข้าถึงแบบ "อ่านเท่านั้น"</h4>
                  <p className="text-xs text-amber-700 mt-1">เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น ที่สามารถเพิ่ม แก้ไข หรือลบบัญชีการเงินได้</p>
              </div>
          </div>
      )}

      <AddAccountModal
        open={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingAccount(null); }}
        onAddAccount={handleAddAccount}
        editingAccount={editingAccount}
        accounts={accounts}
      />

      <div className="border-b border-gray-200 bg-white rounded-t-xl px-2 pt-2">
        <div className="flex overflow-x-auto no-scrollbar">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className="relative px-6 py-3 text-sm font-medium text-center transition-colors whitespace-nowrap"
              >
                <span className={isActive ? "text-teal-700 font-bold" : "text-gray-500 hover:text-gray-800"}>
                  {tab.label}
                </span>
                {isActive && <div className="absolute left-0 right-0 bottom-0 h-[2px] bg-teal-600 rounded-t-full" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-6 bg-white rounded-b-xl border border-t-0 border-gray-200 shadow-sm min-h-[400px]">
        {activeTab === "cash" && (
          <CashSection
            accounts={accounts}
            onAddAccount={() => setIsModalOpen(true)}
            onDelete={handleDeleteAccount}
            onEdit={handleEditAccount}
            onViewStatement={(acc: Account) => setViewingStatementFor(acc)} // 🌟 ส่งฟังก์ชันไปให้การ์ด
            isAdmin={isAdmin}
          />
        )}
        {activeTab === "advance" && (
          <AdvanceSection
            accounts={accounts}
            onDelete={handleDeleteAccount}
            onEdit={handleEditAccount}
            onViewStatement={(acc: Account) => setViewingStatementFor(acc)} // 🌟 ส่งฟังก์ชันไปให้การ์ด
            isAdmin={isAdmin} 
          />
        )}
        {activeTab === "reconcile" && <SimpleSection title="กระทบยอด" />}
        {activeTab === "chart" && <SimpleSection title="ผังบัญชี" />}
      </div>

      {deleteId !== null && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center z-[10000]">
          <div className="bg-white rounded-2xl p-6 w-80 space-y-4 shadow-xl animate-fade-in-down">
            <h2 className="text-lg font-bold text-gray-900">ลบบัญชีนี้หรือไม่?</h2>
            <p className="text-sm text-gray-500 leading-relaxed">การลบจะไม่สามารถกู้คืนได้ และอาจส่งผลต่อการกระทบยอดที่เคยทำไว้</p>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setDeleteId(null)} className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-xl text-gray-700 text-sm font-bold transition-colors">ยกเลิก</button>
              <button onClick={confirmDelete} className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-bold shadow-sm transition-colors">ใช่, ลบทิ้ง</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ========================= Sections ========================= */

function CashSection({ accounts, onAddAccount, onDelete, onEdit, onViewStatement, isAdmin }: any) {
  const cashAccounts = accounts.filter((a: Account) => a.type === "cash");
  const bankAccounts = accounts.filter((a: Account) => a.type === "bank");
  const ewalletAccounts = accounts.filter((a: Account) => a.type === "ewallet");

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-2 border-b border-gray-100 pb-4">
        <h2 className="text-lg font-bold text-gray-800">เงินสด / ธนาคาร / E-Wallet</h2>
        {isAdmin && (
            <button onClick={onAddAccount} className="bg-teal-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm hover:bg-teal-700 transition-all active:scale-95">
            + เพิ่มช่องทางการเงิน
            </button>
        )}
      </div>

      <div>
        <h3 className="text-base font-bold text-gray-700 mb-4 flex items-center gap-2"><span className="w-1.5 h-5 bg-teal-500 rounded-full"></span>เงินสด</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cashAccounts.map((account: Account) => (
            <AccountCard key={account.id} account={account} onDelete={onDelete} onEdit={onEdit} onViewStatement={onViewStatement} isAdmin={isAdmin} />
          ))}
          {cashAccounts.length === 0 && <p className="text-sm text-gray-400 p-4 bg-gray-50 rounded-xl border border-dashed border-gray-200">ยังไม่มีบัญชีเงินสด</p>}
        </div>
      </div>

      <div>
         <h3 className="text-base font-bold text-gray-700 mb-4 flex items-center gap-2"><span className="w-1.5 h-5 bg-blue-500 rounded-full"></span>เงินฝากธนาคาร</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {bankAccounts.map((account: Account) => (
            <AccountCard key={account.id} account={account} onDelete={onDelete} onEdit={onEdit} onViewStatement={onViewStatement} isAdmin={isAdmin} />
          ))}
           {bankAccounts.length === 0 && <p className="text-sm text-gray-400 p-4 bg-gray-50 rounded-xl border border-dashed border-gray-200">ยังไม่มีบัญชีเงินฝากธนาคาร</p>}
        </div>
      </div>

      <div>
         <h3 className="text-base font-bold text-gray-700 mb-4 flex items-center gap-2"><span className="w-1.5 h-5 bg-purple-500 rounded-full"></span>E-Wallet</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ewalletAccounts.map((account: Account) => (
            <AccountCard key={account.id} account={account} onDelete={onDelete} onEdit={onEdit} onViewStatement={onViewStatement} isAdmin={isAdmin} />
          ))}
           {ewalletAccounts.length === 0 && <p className="text-sm text-gray-400 p-4 bg-gray-50 rounded-xl border border-dashed border-gray-200">ยังไม่มีบัญชี E-Wallet</p>}
        </div>
      </div>
    </div>
  );
}

function AdvanceSection({ accounts, onDelete, onEdit, onViewStatement, isAdmin }: any) {
  const advanceAccounts = accounts.filter((a: Account) => a.type === "advance");

  return (
    <div className="animate-fade-in">
       <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 border-b border-gray-100 pb-4">
            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2"><span className="w-1.5 h-5 bg-amber-500 rounded-full"></span>สำรองรับจ่าย</h3>
       </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {advanceAccounts.map((account: Account) => (
          <AccountCard key={account.id} account={account} onDelete={onDelete} onEdit={onEdit} onViewStatement={onViewStatement} isAdmin={isAdmin} />
        ))}
         {advanceAccounts.length === 0 && <p className="text-sm text-gray-400 p-4 bg-gray-50 rounded-xl border border-dashed border-gray-200">ยังไม่มีบัญชีสำรองรับจ่าย</p>}
      </div>
    </div>
  );
}

function SimpleSection({ title }: { title: string }) {
  return <div className="text-gray-500 text-sm py-20 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200 animate-fade-in">เนื้อหาสำหรับหน้า <b>{title}</b> จะแสดงที่นี่...</div>;
}