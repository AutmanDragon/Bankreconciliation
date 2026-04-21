"use client";

import { createPortal } from "react-dom";
import { useState, useEffect } from "react";
import { X, Calendar, User, ShoppingBag, DollarSign, CreditCard, Wallet, AlertCircle } from "lucide-react";

type ExpenseForm = {
  date: string;
  vendor: string;
  dueDate: string;
  item: string;
  total: number;
  payNow: boolean;
  paymentDate: string;
  paymentAccountId: string;
  paid: number;
};

type FinancialAccount = {
  id: string;
  name: string;
  type: string;
};

type InitialExpenseData = {
  id: string;
  vendor: string;
  total: number;
  date: string;
  description?: string;
  note?: string;
};

export default function ExpenseFormModal({
  open,
  onClose,
  onSave,
  accounts,
  accountsLoading,
  initialData,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (data: ExpenseForm) => void;
  accounts: FinancialAccount[];
  accountsLoading: boolean;
  initialData: InitialExpenseData | null;
}) {
  const [mounted, setMounted] = useState(false);
  const [form, setForm] = useState<ExpenseForm>({
    date: new Date().toISOString().split('T')[0], // Default เป็นวันนี้
    vendor: "",
    dueDate: "",
    item: "",
    total: 0,
    payNow: false,
    paymentDate: new Date().toISOString().split('T')[0],
    paymentAccountId: "",
    paid: 0,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;

    if (initialData) {
      setForm({
        date: initialData.date ? initialData.date.split('T')[0] : new Date().toISOString().split('T')[0],
        vendor: initialData.vendor,
        dueDate: "",
        item: initialData.description || "",
        total: initialData.total,
        payNow: false,
        paymentDate: new Date().toISOString().split('T')[0],
        paymentAccountId: "",
        paid: 0,
      });
    } else {
      setForm({
        date: new Date().toISOString().split('T')[0],
        vendor: "",
        dueDate: "",
        item: "",
        total: 0,
        payNow: false,
        paymentDate: new Date().toISOString().split('T')[0],
        paymentAccountId: "",
        paid: 0,
      });
    }
  }, [open, initialData]);

  if (!open || !mounted) return null;

  const remaining = form.total - form.paid;

  const handleSave = () => {
    onSave(form);
    onClose();
  };

  const inputClass = "w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all text-sm text-slate-700";
  const labelClass = "block text-xs font-semibold text-slate-500 mb-1.5 ml-1 uppercase tracking-wider";

  return createPortal(
    <div className="fixed inset-0 z-1200 bg-slate-950/45 backdrop-blur-sm overflow-y-auto px-4 py-6 md:px-6 md:py-10 animate-in fade-in duration-200">
      <div className="min-h-full flex items-start justify-center">
        <div className="bg-white rounded-3xl w-full max-w-[680px] shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-200 mt-4 md:mt-8">
          <div className="sticky top-0 z-10 px-6 py-5 border-b border-slate-100 flex justify-between items-start gap-4 bg-white/95 backdrop-blur-sm shadow-sm">
            <div className="min-w-0">
              <div className="inline-flex items-center rounded-full bg-teal-50 text-teal-700 px-3 py-1 text-xs font-semibold mb-2">
                {initialData ? "โหมดแก้ไข" : "โหมดสร้างรายการ"}
              </div>
              <h2 className="text-xl md:text-2xl font-bold text-slate-900 leading-tight wrap-break-word">
                {initialData ? "แก้ไขรายการค่าใช้จ่าย" : "สร้างรายการค่าใช้จ่าย"}
              </h2>
              <p className="text-sm text-slate-600 mt-1">กรอกรายละเอียดเอกสารและข้อมูลการชำระเงิน</p>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-500 transition-colors shrink-0">
              <X size={20} />
            </button>
          </div>

          <div className="p-6 md:p-7 max-h-[calc(100vh-220px)] overflow-y-auto">
          {/* Section 1: Basic Information */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="col-span-2 md:col-span-1">
              <label className={labelClass}>วันที่เอกสาร</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input type="date" className={inputClass} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </div>
            </div>
            <div className="col-span-2 md:col-span-1">
              <label className={labelClass}>วันครบกำหนด</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input type="date" className={inputClass} value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
              </div>
            </div>
            <div className="col-span-2">
              <label className={labelClass}>ผู้ขาย / Vendor</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input placeholder="ระบุชื่อบริษัทหรือผู้ขาย" className={inputClass} value={form.vendor} onChange={(e) => setForm({ ...form, vendor: e.target.value })} />
              </div>
            </div>
            <div className="col-span-2">
              <label className={labelClass}>รายการ / Description</label>
              <div className="relative">
                <ShoppingBag className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input placeholder="เช่น ค่าเช่าที่พัก, ค่าอุปกรณ์สำนักงาน" className={inputClass} value={form.item} onChange={(e) => setForm({ ...form, item: e.target.value })} />
              </div>
            </div>
            <div className="col-span-2">
              <label className={labelClass}>จำนวนเงินรวม (Total)</label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input type="number" placeholder="0.00" className={`${inputClass} font-bold text-lg text-indigo-600`} value={form.total || ""} onChange={(e) => setForm({ ...form, total: Number(e.target.value) })} />
              </div>
            </div>
          </div>

          {/* Section 2: Payment Toggle */}
          <div className={`p-4 rounded-2xl border transition-all ${form.payNow ? 'bg-indigo-50/50 border-indigo-100' : 'bg-slate-50 border-slate-100'}`}>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                className="w-5 h-5 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500 transition-all cursor-pointer"
                checked={form.payNow}
                onChange={(e) => setForm({ ...form, payNow: e.target.checked, paid: e.target.checked ? form.total : 0 })}
              />
              <span className="font-bold text-slate-700">ต้องการบันทึกการชำระเงินทันที</span>
            </label>

            {form.payNow && (
              <div className="mt-4 space-y-4 animate-in slide-in-from-top-2 duration-200">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>วันที่ชำระ</label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                      <input type="date" className={inputClass} value={form.paymentDate} onChange={(e) => setForm({ ...form, paymentDate: e.target.value })} />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>ช่องทาง/บัญชี</label>
                    <div className="relative">
                      <Wallet className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                      <select
                        className={inputClass}
                        value={form.paymentAccountId}
                        onChange={(e) => setForm({ ...form, paymentAccountId: e.target.value })}
                        disabled={accountsLoading}
                      >
                        <option value="">{accountsLoading ? "กำลังโหลดบัญชี..." : "เลือกบัญชีการเงิน"}</option>
                        {accounts.map((account) => (
                          <option key={account.id} value={account.id}>
                            {account.name} ({account.type})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
                <div>
                  <label className={labelClass}>ยอดเงินที่ชำระจริง</label>
                  <div className="relative">
                    <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input type="number" className={`${inputClass} font-semibold text-emerald-600`} value={form.paid || ""} onChange={(e) => setForm({ ...form, paid: Number(e.target.value) })} />
                  </div>
                </div>
                
                {remaining !== 0 && (
                  <div className={`flex items-center gap-2 text-xs font-medium px-3 py-2 rounded-lg ${remaining > 0 ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'}`}>
                    <AlertCircle size={14} />
                    คงเหลือค้างจ่าย: <span className="underline">{remaining.toLocaleString()}</span> บาท
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

          {/* Footer Actions */}
          <div className="px-6 py-4 md:px-7 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
            <button
              onClick={onClose}
              className="px-5 py-2 text-sm font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200 rounded-xl transition-all"
            >
              ยกเลิก
            </button>
            <button
              onClick={handleSave}
              disabled={
                !form.vendor ||
                form.total <= 0 ||
                (form.payNow && (!form.paymentAccountId || form.paid <= 0))
              }
              className="bg-[#5A9C9C] hover:bg-[#4A8C8C] disabled:bg-slate-300 disabled:cursor-not-allowed text-white px-8 py-2 rounded-xl text-sm font-bold shadow-lg shadow-indigo-200 transition-all active:scale-95"
            >
              บันทึกรายการ
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}