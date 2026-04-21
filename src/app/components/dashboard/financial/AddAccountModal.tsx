"use client";

import { useState, useEffect } from "react";
import { X, Wallet, Landmark, Smartphone, BriefcaseBusiness, Calculator } from "lucide-react";

type Account = {
  id: string; // cuid จาก DB
  type: "cash" | "bank" | "ewallet" | "advance";
  name: string;
  code: string;
  amount: number;
  icon: string;
  bankName?: string;
  accountNumber?: string;
  provider?: string;
};

type Props = {
  open: boolean;
  onClose: () => void;
  onAddAccount: (account: Account) => void;
  editingAccount?: Account | null;
  accounts: Account[];
};

export default function AddAccountModal({
  open,
  onClose,
  onAddAccount,
  editingAccount,
  accounts,
}: Props) {
  const [type, setType] = useState<"cash" | "bank" | "ewallet" | "advance">("cash");
  const [name, setName] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [provider, setProvider] = useState("");
  const [advanceName, setAdvanceName] = useState("");
  // 🌟 เพิ่ม State สำหรับเก็บยอดเงินเริ่มต้น (ยอดยกมา)
  const [initialAmount, setInitialAmount] = useState<number | string>(""); 
  const [error, setError] = useState("");

  const bankCodeMap: Record<string, string> = {
    ktb: "KTB",
    kbank: "KBANK",
    scb: "SCB",
  };

  const walletCodeMap: Record<string, string> = {
    truemoney: "TMN",
    shopeepay: "SPP",
    linepay: "RBT",
  };

  const generateCode = () => {
    const prefixMap: Record<string, string> = {
      cash: "CSH",
      bank: bankCodeMap[bankName] || "BNK",
      ewallet: walletCodeMap[provider] || "WAL",
      advance: "ADV",
    };

    const prefix = prefixMap[type];
    const sameType = accounts.filter((a) => a.code?.startsWith(prefix));
    const nextNumber = sameType.length + 1;

    return `${prefix}${String(nextNumber).padStart(3, "0")}`;
  };

  useEffect(() => {
    if (!open) return;

    if (editingAccount) {
      setType(editingAccount.type);
      setName(editingAccount.name || "");
      setBankName(editingAccount.bankName || "");
      setAccountNumber(editingAccount.accountNumber || "");
      setProvider(editingAccount.provider || "");
      setAdvanceName(editingAccount.name || "");
      setInitialAmount(editingAccount.amount); // ดึงยอดเงินเดิมมาโชว์ตอนกดแก้ไข
    } else {
      setName("");
      setBankName("");
      setAccountNumber("");
      setProvider("");
      setAdvanceName("");
      setInitialAmount(""); // เคลียร์ยอดเงิน
      setType("cash");
      setError("");
    }
  }, [open, editingAccount]);

  if (!open) return null;

  const handleSave = () => {
    setError("");
    if (type === "cash" && !name) { setError("กรุณากรอกชื่อช่องทางเงินสด"); return; }
    if (type === "bank" && (!bankName || !name || !accountNumber)) { setError("กรุณากรอกข้อมูลบัญชีธนาคารให้ครบถ้วน"); return; }
    if (type === "ewallet" && (!provider || !name || !accountNumber)) { setError("กรุณากรอกข้อมูล E-Wallet ให้ครบถ้วน"); return; }
    if (type === "advance" && !advanceName) { setError("กรุณากรอกชื่อผู้สำรองรับจ่าย"); return; }

    let accountName = name;
    let accountCode = editingAccount ? editingAccount.code : generateCode();
    let icon = "💵";

    if (type === "bank") { accountName = name; icon = "🏦"; }
    if (type === "ewallet") { accountName = name; icon = "📱"; }
    if (type === "advance") { accountName = advanceName; icon = "📦"; }

    const newAccount: Account = {
      id: editingAccount ? editingAccount.id : '', // DB จะเป็นคนสร้าง id ให้
      type,
      name: accountName,
      code: accountCode,
      amount: Number(initialAmount) || 0, // 🌟 บันทึกยอดเงินเริ่มต้น
      icon,
      bankName,
      accountNumber,
      provider,
    };

    onAddAccount(newAccount);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center z-[10000] p-4 animate-fade-in">
      <div className="bg-white p-6 md:p-8 rounded-2xl w-full max-w-lg shadow-xl relative animate-fade-in-down max-h-[90vh] overflow-y-auto no-scrollbar">
        
        <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-gray-900">
            {editingAccount ? "แก้ไขช่องทางการเงิน" : "เพิ่มช่องทางการเงิน"}
            </h2>
            <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-5 h-5" />
            </button>
        </div>

        <div className="space-y-6">
            <div>
            <p className="text-sm font-bold text-gray-700 mb-3">ประเภทช่องทางการเงิน</p>
            <div className="grid grid-cols-2 gap-3">
                <TypeCard id="cash" label="เงินสด" icon={Wallet} current={type} disabled={!!editingAccount} onClick={() => setType("cash")} />
                <TypeCard id="bank" label="ธนาคาร" icon={Landmark} current={type} disabled={!!editingAccount} onClick={() => setType("bank")} />
                <TypeCard id="ewallet" label="E-Wallet" icon={Smartphone} current={type} disabled={!!editingAccount} onClick={() => setType("ewallet")} />
                <TypeCard id="advance" label="สำรองจ่าย" icon={BriefcaseBusiness} current={type} disabled={!!editingAccount} onClick={() => setType("advance")} />
            </div>
            {editingAccount && <p className="text-xs text-amber-600 mt-2 font-medium">* ไม่สามารถเปลี่ยนประเภทบัญชีได้ในโหมดแก้ไข</p>}
            </div>

            {type === "cash" && (
            <div className="space-y-2 animate-fade-in">
                <label className="text-sm font-bold text-gray-700">ชื่อช่องทางเงินสด <span className="text-red-500">*</span></label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full border border-gray-300 rounded-xl p-3 text-sm text-gray-900 focus:outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 transition-all" placeholder="เช่น เงินสดหน้าร้าน" />
            </div>
            )}

            {type === "bank" && (
            <div className="space-y-4 animate-fade-in">
                <div className="flex flex-col sm:flex-row gap-4">
                    <div className="w-full sm:w-1/2 space-y-2">
                        <label className="text-sm font-bold text-gray-700">ธนาคาร <span className="text-red-500">*</span></label>
                        <select className="w-full border border-gray-300 rounded-xl p-3 text-sm text-gray-900 focus:outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 transition-all" value={bankName} onChange={(e) => setBankName(e.target.value)}>
                            <option value="">เลือกธนาคาร...</option>
                            <option value="ktb">กรุงไทย (KTB)</option>
                            <option value="kbank">กสิกรไทย (KBANK)</option>
                            <option value="scb">ไทยพาณิชย์ (SCB)</option>
                        </select>
                    </div>
                    <div className="w-full sm:w-1/2 space-y-2">
                        <label className="text-sm font-bold text-gray-700">ประเภทบัญชี</label>
                        <select className="w-full border border-gray-300 rounded-xl p-3 text-sm text-gray-900 focus:outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 transition-all">
                            <option>ออมทรัพย์</option>
                            <option>กระแสรายวัน</option>
                        </select>
                    </div>
                </div>
                <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">ชื่อบัญชี <span className="text-red-500">*</span></label>
                    <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full border border-gray-300 rounded-xl p-3 text-sm text-gray-900 focus:outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 transition-all" placeholder="เช่น บจก. บีรีโค (ออมทรัพย์)" />
                </div>
                <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">เลขบัญชีธนาคาร <span className="text-red-500">*</span></label>
                    <input type="text" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} className="w-full border border-gray-300 rounded-xl p-3 text-sm text-gray-900 font-mono focus:outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 transition-all" placeholder="xxx-x-xxxxx-x" />
                </div>
            </div>
            )}

            {type === "ewallet" && (
            <div className="space-y-4 animate-fade-in">
                <div className="flex flex-col sm:flex-row gap-4">
                    <div className="w-full sm:w-1/2 space-y-2">
                        <label className="text-sm font-bold text-gray-700">ผู้ให้บริการ <span className="text-red-500">*</span></label>
                        <select className="w-full border border-gray-300 rounded-xl p-3 text-sm text-gray-900 focus:outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 transition-all" value={provider} onChange={(e) => setProvider(e.target.value)}>
                            <option value="">เลือกผู้ให้บริการ...</option>
                            <option value="truemoney">TrueMoney</option>
                            <option value="shopeepay">ShopeePay</option>
                            <option value="linepay">LINE Pay</option>
                        </select>
                    </div>
                    <div className="w-full sm:w-1/2 space-y-2">
                        <label className="text-sm font-bold text-gray-700">รูปแบบ</label>
                        <select className="w-full border border-gray-300 rounded-xl p-3 text-sm text-gray-900 focus:outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 transition-all">
                            <option>Wallet</option>
                            <option>Payment Gateway</option>
                        </select>
                    </div>
                </div>
                <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">ชื่อบัญชี <span className="text-red-500">*</span></label>
                    <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full border border-gray-300 rounded-xl p-3 text-sm text-gray-900 focus:outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 transition-all" placeholder="เช่น ShopeePay ของร้าน" />
                </div>
                <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">เบอร์โทร / เลขที่บัญชี <span className="text-red-500">*</span></label>
                    <input type="text" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} className="w-full border border-gray-300 rounded-xl p-3 text-sm text-gray-900 font-mono focus:outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 transition-all" placeholder="08x-xxx-xxxx" />
                </div>
            </div>
            )}

            {type === "advance" && (
            <div className="space-y-2 animate-fade-in">
                <label className="text-sm font-bold text-gray-700">ชื่อผู้สำรองรับจ่าย <span className="text-red-500">*</span></label>
                <input type="text" value={advanceName} onChange={(e) => setAdvanceName(e.target.value)} className="w-full border border-gray-300 rounded-xl p-3 text-sm text-gray-900 focus:outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 transition-all" placeholder="เช่น นาย A (ผู้จัดการฝ่ายจัดซื้อ)" />
            </div>
            )}

            {/* 🌟 กล่องใหม่: ให้กรอกยอดเงินเริ่มต้น (ยอดยกมา) */}
            <div className="p-4 bg-teal-50/50 border border-teal-100 rounded-xl space-y-2 animate-fade-in">
                <label className="text-sm font-bold text-teal-800 flex items-center gap-2">
                    <Calculator className="w-4 h-4" /> 
                    ยอดเงินเริ่มต้น (ยอดยกมา)
                </label>
                <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold">฿</span>
                    <input 
                        type="number" 
                        value={initialAmount}
                        onChange={(e) => setInitialAmount(e.target.value)}
                        className="w-full pl-8 pr-4 py-3 border border-teal-200 rounded-lg text-sm text-gray-900 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 font-bold bg-white"
                        placeholder="0.00"
                    />
                </div>
                <p className="text-xs text-teal-600 font-medium">
                    * ใส่จำนวนเงินที่มีอยู่จริงในบัญชี ณ ปัจจุบัน เพื่อใช้เป็นยอดยกมา
                </p>
            </div>

        </div>

        <div className="mt-8 pt-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-sm font-semibold text-red-500">{error}</div>
            <div className="flex gap-3 w-full sm:w-auto">
                <button onClick={onClose} className="flex-1 sm:flex-none px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-bold transition-colors">ยกเลิก</button>
                <button onClick={handleSave} className="flex-1 sm:flex-none px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-bold shadow-sm transition-colors">
                    {editingAccount ? "บันทึกการแก้ไข" : "เพิ่มบัญชี"}
                </button>
            </div>
        </div>

      </div>
    </div>
  );
}

function TypeCard({ id, label, icon: Icon, current, disabled, onClick }: any) {
    const isSelected = current === id;
    return (
        <button type="button" disabled={disabled} onClick={onClick} className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all duration-200 ${isSelected ? 'border-teal-500 bg-teal-50 text-teal-700' : 'border-gray-100 bg-white text-gray-500 hover:border-gray-200 hover:bg-gray-50'} ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
            <Icon className={`w-6 h-6 mb-2 ${isSelected ? 'text-teal-600' : 'text-gray-400'}`} />
            <span className="text-xs font-bold">{label}</span>
        </button>
    );
}