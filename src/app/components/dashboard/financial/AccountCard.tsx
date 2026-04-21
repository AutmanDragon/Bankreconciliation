import { Wallet, Package, MoreVertical, Edit2, Trash2, Landmark, Smartphone } from "lucide-react";
import { useState, useRef, useEffect } from "react";

type Account = {
  id: string; // cuid จาก DB
  type: "cash" | "bank" | "ewallet" | "advance";
  name: string;
  code: string;
  amount: number;         // initialBalance
  currentBalance?: number; // ยอดจริงรวม transactions
  icon: string;
  bankName?: string;
  accountNumber?: string;
  provider?: string;
};

const bankLogo: Record<string, string> = {
  ktb: "/banks/ktb.png",
  kbank: "/banks/kbank.png",
  scb: "/banks/scb.png",
};

const walletLogo: Record<string, string> = {
  truemoney: "/wallets/truemoney.png",
  shopeepay: "/wallets/shopeepay.png",
  linepay: "/wallets/linepay.png",
};

export default function AccountCard({
  account,
  onDelete,
  onEdit,
  onViewStatement, // 🌟 เพิ่มตัวรับคำสั่งคลิกดู Statement
  isAdmin = true, 
}: {
  account: Account;
  onDelete?: (id: string) => void;
  onEdit?: (account: Account) => void;
  onViewStatement?: (account: Account) => void;
  isAdmin?: boolean;
}) {
  const [openMenu, setOpenMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenu(false);
      }
    };
    if (openMenu) {
        document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [openMenu]);

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    e.currentTarget.style.display = 'none';
    if (e.currentTarget.nextElementSibling) {
        (e.currentTarget.nextElementSibling as HTMLElement).style.display = 'flex';
    }
  };

  return (
    <div 
      // 🌟 สั่งให้พอกดที่การ์ดแล้ว ให้เปิดหน้า Statement
      onClick={() => onViewStatement?.(account)}
      className="relative bg-white border border-gray-200 rounded-2xl shadow-sm p-5 hover:shadow-md hover:border-teal-300 transition-all duration-200 group flex flex-col h-full cursor-pointer"
    >
      
      {isAdmin && (
          <div className="absolute top-3 right-3 z-10" ref={menuRef}>
            <button
              onClick={(e) => {
                  e.stopPropagation(); // 🌟 ดักไว้ไม่ให้ตอนกด 3 จุดแล้วมันเผลอไปเปิดหน้า Statement
                  setOpenMenu(!openMenu);
              }}
              className="p-1.5 rounded-lg text-gray-400 hover:text-teal-700 hover:bg-teal-50 transition-colors"
            >
              <MoreVertical size={20} />
            </button>

            {openMenu && (
              <div className="absolute right-0 mt-1 w-32 bg-white border border-gray-100 rounded-xl shadow-lg overflow-hidden animate-fade-in-down">
                <button
                  onClick={(e) => {
                    e.stopPropagation(); // 🌟 ดักไว้
                    onEdit?.(account);
                    setOpenMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <Edit2 className="w-4 h-4 text-teal-600" /> แก้ไข
                </button>

                <div className="border-t border-gray-100"></div>

                <button
                  onClick={(e) => {
                    e.stopPropagation(); // 🌟 ดักไว้
                    onDelete?.(account.id);
                    setOpenMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" /> ลบ
                </button>
              </div>
            )}
          </div>
      )}

      {/* เนื้อหาการ์ดเหมือนเดิม */}
      <div className="flex items-start gap-4 mb-4 pr-6">
        <div className="w-12 h-12 flex-shrink-0 flex items-center justify-center rounded-xl overflow-hidden bg-gray-50 border border-gray-100 group-hover:scale-105 transition-transform duration-300">
          {account.type === "bank" ? (
            <>
                <img src={bankLogo[account.bankName?.toLowerCase() || ""] || "/banks/default.png"} alt={account.bankName} onError={handleImageError} className="w-full h-full object-cover p-1" />
                <div className="hidden w-full h-full items-center justify-center bg-blue-50 text-blue-600"><Landmark size={24} /></div>
            </>
          ) : account.type === "ewallet" ? (
             <>
                <img src={walletLogo[account.provider?.toLowerCase() || ""] || "/wallets/default.png"} alt={account.provider} onError={handleImageError} className="w-full h-full object-cover p-1" />
                <div className="hidden w-full h-full items-center justify-center bg-purple-50 text-purple-600"><Smartphone size={24} /></div>
             </>
          ) : account.type === "cash" ? (
            <div className="w-full h-full flex items-center justify-center bg-teal-50 text-teal-600"><Wallet size={24} /></div>
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-amber-50 text-amber-600"><Package size={24} /></div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <h4 className="text-base font-bold text-gray-900 truncate" title={account.name}>{account.name}</h4>
          {(account.accountNumber || account.type === "bank" || account.type === "ewallet") && (
              <p className="text-sm font-mono text-gray-500 mt-0.5 truncate">{account.accountNumber || "ไม่มีเลขบัญชี"}</p>
          )}
        </div>
      </div>

      <div className="mt-auto pt-4 border-t border-gray-100 flex items-end justify-between">
        <div><p className="text-xs font-semibold text-gray-400 mb-1">รหัส: {account.code}</p></div>
        <div className="text-right">
            <p className="text-xl font-bold text-gray-900">
                <span className="text-sm font-medium text-gray-500 mr-1">฿</span>
                {(account.currentBalance ?? account.amount).toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
        </div>
      </div>
    </div>
  );
}