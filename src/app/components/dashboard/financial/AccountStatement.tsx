"use client";

import { ArrowLeft, Upload, CheckCircle, CornerDownRight, PlusCircle, Loader2, Trash2 } from "lucide-react";
import { Account } from "./FinancialTab";
import { useState, useEffect, useCallback } from "react";
import Swal from "sweetalert2";
import TemplateImportModal from "../shared/TemplateImportModal";

interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: string;
  status: string;
  ref?: string;
}

function normalizeImportDate(input: string): string | null {
  const value = input.trim();
  if (!value) return null;

  const ddmmyyyy = value.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (ddmmyyyy) {
    const day = Number(ddmmyyyy[1]);
    const month = Number(ddmmyyyy[2]);
    let year = Number(ddmmyyyy[3]);
    if (year > 2400) year -= 543;
    const date = new Date(year, month - 1, day);
    if (
      !Number.isNaN(date.getTime()) &&
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day
    ) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
    return null;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10);
}

function parseImportAmount(input: string): number {
  const normalized = input.replace(/,/g, "").trim();
  const value = Number(normalized);
  return Number.isFinite(value) ? value : Number.NaN;
}

export default function AccountStatement({
  account,
  onBack,
  isAdmin,
  onAccountUpdated,
}: {
  account: Account;
  onBack: () => void;
  isAdmin: boolean;
  onAccountUpdated?: () => void;
}) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  // Form state
  const [form, setForm] = useState({ date: '', description: '', withdraw: '', deposit: '' });
  const [isSaving, setIsSaving] = useState(false);

  const fetchTransactions = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/financial-transactions?accountId=${account.id}`);
      if (!res.ok) throw new Error('โหลดรายการไม่สำเร็จ');
      const data = await res.json();
      setTransactions(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [account.id]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const handleAddTransaction = async () => {
    if (!form.date || !form.description || (!form.withdraw && !form.deposit)) {
      Swal.fire('ข้อมูลไม่ครบ', 'กรุณากรอกวันที่, รายการ และยอดถอน หรือ ฝาก', 'warning');
      return;
    }
    if (form.withdraw && form.deposit) {
      Swal.fire('ข้อมูลไม่ถูกต้อง', 'กรุณากรอกเฉพาะช่องถอน หรือ ฝาก เพียงช่องเดียว', 'warning');
      return;
    }
    setIsSaving(true);
    try {
      const isOut = !!form.withdraw;
      const amountVal = isOut ? parseFloat(form.withdraw) : parseFloat(form.deposit);
      const amount = isOut ? -Math.abs(amountVal) : Math.abs(amountVal);
      const type = isOut ? 'OUT' : 'IN';

      const res = await fetch('/api/financial-transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountId: account.id,
          date: form.date,
          description: form.description,
          amount,
          type,
          ref: null,
        }),
      });
      if (!res.ok) throw new Error('บันทึกไม่สำเร็จ');
      setForm({ date: '', description: '', withdraw: '', deposit: '' });
      setShowAddForm(false);
      await fetchTransactions();
      onAccountUpdated?.();
    } catch (err: any) {
      Swal.fire('เกิดข้อผิดพลาด', err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!isAdmin) return;
    const result = await Swal.fire({
      title: 'ลบรายการนี้?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#9ca3af',
      confirmButtonText: 'ลบ',
      cancelButtonText: 'ยกเลิก',
    });
    if (!result.isConfirmed) return;
    await fetch(`/api/financial-transactions?id=${id}`, { method: 'DELETE' });
    await fetchTransactions();
  };

  const handleImportStatementRows = async (rows: Record<string, string>[]) => {
    const errors: string[] = [];
    const payloads: Array<{
      accountId: string;
      date: string;
      description: string;
      amount: number;
      type: "IN" | "OUT";
      ref: string | null;
    }> = [];

    rows.forEach((row, index) => {
      const rowNo = index + 2;
      const rawDate = String(row.date || row["วันที่"] || "").trim();
      const description = String(row.description || row["รายการ"] || "").trim();
      const withdrawText = String(row.withdraw || row["ถอน"] || "").trim();
      const depositText = String(row.deposit || row["ฝาก"] || "").trim();

      const date = normalizeImportDate(rawDate);
      const withdraw = withdrawText ? parseImportAmount(withdrawText) : 0;
      const deposit = depositText ? parseImportAmount(depositText) : 0;

      if (!date) {
        errors.push(`แถว ${rowNo}: วันที่ไม่ถูกต้อง`);
        return;
      }

      if (!description) {
        errors.push(`แถว ${rowNo}: กรุณาระบุรายการ`);
        return;
      }

      if (withdrawText && Number.isNaN(withdraw)) {
        errors.push(`แถว ${rowNo}: ถอนไม่เป็นตัวเลข`);
        return;
      }

      if (depositText && Number.isNaN(deposit)) {
        errors.push(`แถว ${rowNo}: ฝากไม่เป็นตัวเลข`);
        return;
      }

      if ((withdraw > 0 && deposit > 0) || (withdraw <= 0 && deposit <= 0)) {
        errors.push(`แถว ${rowNo}: ต้องกรอกถอนหรือฝากอย่างใดอย่างหนึ่ง`);
        return;
      }

      payloads.push({
        accountId: account.id,
        date,
        description,
        amount: withdraw > 0 ? -Math.abs(withdraw) : Math.abs(deposit),
        type: withdraw > 0 ? "OUT" : "IN",
        ref: null,
      });
    });

    if (errors.length > 0) {
      throw new Error(`ไฟล์ไม่ถูกต้อง\n${errors.slice(0, 8).join("\n")}${errors.length > 8 ? "\n..." : ""}`);
    }

    await Promise.all(
      payloads.map(async (payload) => {
        const res = await fetch('/api/financial-transactions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: 'นำเข้า statement ไม่สำเร็จ' }));
          throw new Error(err.error || 'นำเข้า statement ไม่สำเร็จ');
        }
      })
    );

    await fetchTransactions();
    onAccountUpdated?.();

    await Swal.fire({
      icon: 'success',
      title: 'นำเข้า Statement สำเร็จ',
      text: `นำเข้ารายการ ${payloads.length} รายการเรียบร้อย`,
    });
  };

  // คำนวณยอดคงเหลือ = ยอดยกมา + ผลรวมรายการ
  const totalTx = transactions.reduce((sum, t) => sum + (typeof t.amount === 'string' ? parseFloat(t.amount) : t.amount), 0);
  const currentBalance = account.amount + totalTx;

  // คำนวณยอดคงเหลือสะสมจากเก่าไปใหม่ (asc) — บวก/ลบจากยอดยกมาไปข้างหน้า
  let runningBalance = account.amount;
  const transactionsWithBalance = transactions.map((tx) => {
    const amount = typeof tx.amount === 'string' ? parseFloat(tx.amount) : tx.amount;
    runningBalance += amount;
    return { ...tx, amount, balance: runningBalance };
  });

  return (
    <div className="animate-fade-in space-y-6">

      {/* Header */}
      <div className="flex items-center gap-4 border-b border-gray-100 pb-4">
        <button
          onClick={onBack}
          className="p-2 bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-lg transition-colors flex items-center gap-2 text-sm font-bold"
        >
          <ArrowLeft className="w-4 h-4" /> กลับ
        </button>
        <div className="flex-1">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            {account.icon} {account.name}
          </h2>
          <p className="text-sm text-gray-500 font-mono mt-0.5">
            {account.accountNumber ? `เลขบัญชี: ${account.accountNumber}` : `รหัสบัญชี: ${account.code}`}
          </p>
        </div>
        {/* ยอดคงเหลือปัจจุบัน */}
        <div className="text-right bg-teal-50 border border-teal-100 rounded-xl px-5 py-3">
          <p className="text-xs text-teal-600 font-bold mb-0.5">ยอดคงเหลือปัจจุบัน</p>
          <p className="text-2xl font-bold text-teal-700">
            ฿{currentBalance.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => setShowImportModal(true)}
          className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-colors active:scale-95"
        >
          <Upload className="w-4 h-4" /> นำเข้าไฟล์ธนาคาร
        </button>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-2 bg-gray-800 hover:bg-gray-900 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-colors active:scale-95"
        >
          <PlusCircle className="w-4 h-4" /> เพิ่มรายการ
        </button>
      </div>

      {/* Add Transaction Form */}
      {showAddForm && (
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 space-y-4 animate-fade-in">
          <h3 className="text-sm font-bold text-gray-800">เพิ่มรายการทางการเงิน</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="text-xs font-bold text-gray-700 mb-1 block">วันที่</label>
              <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white" />
            </div>
            <div className="md:col-span-1">
              <label className="text-xs font-bold text-gray-700 mb-1 block">รายการ</label>
              <input type="text" placeholder="เช่น ชำระค่าเน็ต" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-700 mb-1 block">ถอน (จ่ายออก)</label>
              <input type="number" placeholder="0.00" value={form.withdraw} onChange={e => setForm(f => ({ ...f, withdraw: e.target.value, deposit: '' }))}
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm text-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 bg-white" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-700 mb-1 block">ฝาก (รับเข้า)</label>
              <input type="number" placeholder="0.00" value={form.deposit} onChange={e => setForm(f => ({ ...f, deposit: e.target.value, withdraw: '' }))}
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
            </div>
          </div>
          <div className="flex gap-3 justify-end">
            <button onClick={() => setShowAddForm(false)} className="px-5 py-2 rounded-xl bg-gray-100 text-sm font-bold text-gray-600 hover:bg-gray-200 transition-colors">
              ยกเลิก
            </button>
            <button onClick={handleAddTransaction} disabled={isSaving}
              className="px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-bold hover:bg-teal-700 transition-colors flex items-center gap-2 disabled:opacity-50">
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
              บันทึก
            </button>
          </div>
        </div>
      )}

      {/* ตาราง Statement */}
      <div className="overflow-hidden rounded-2xl bg-white border border-gray-200 shadow-sm">
        {isLoading ? (
          <div className="flex justify-center items-center py-16 text-gray-400">
            <Loader2 className="w-6 h-6 animate-spin text-teal-500 mr-2" />
            <span className="text-sm">กำลังโหลดรายการ...</span>
          </div>
        ) : (
          <table className="w-full text-left text-sm text-gray-700">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 font-bold text-gray-600">วันที่</th>
                <th className="px-6 py-4 font-bold text-gray-600">รายการ</th>
                <th className="px-6 py-4 font-bold text-gray-600 text-right">ถอน</th>
                <th className="px-6 py-4 font-bold text-gray-600 text-right">ฝาก</th>
                <th className="px-6 py-4 font-bold text-gray-600 text-right">คงเหลือ</th>
                <th className="px-6 py-4 font-bold text-gray-600 text-center">สถานะ</th>
                {isAdmin && <th className="px-6 py-4 font-bold text-gray-600 text-center w-12"></th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {/* ยอดยกมา */}
              <tr className="bg-teal-50/30">
                <td className="px-6 py-4 whitespace-nowrap text-teal-700 font-medium">(ยอดยกมา)</td>
                <td className="px-6 py-4 flex items-center gap-2">
                  <CornerDownRight className="w-4 h-4 text-teal-500" />
                  <span className="font-bold text-teal-800">Initial Balance</span>
                </td>
                <td className="px-6 py-4 text-right"></td>
                <td className="px-6 py-4 text-right"></td>
                <td className="px-6 py-4 text-right font-bold whitespace-nowrap text-gray-900">
                  {account.amount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                </td>
                <td className="px-6 py-4 text-center">
                  <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-gray-100 text-gray-500">ยอดตั้งต้น</span>
                </td>
                {isAdmin && <td></td>}
              </tr>

              {transactionsWithBalance.map((tx) => (
                <tr key={tx.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    {new Date(tx.date).toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' })}
                  </td>
                  <td className="px-6 py-4">
                    <p>{tx.description}</p>
                    {tx.ref && <p className="text-xs text-gray-400 mt-0.5 font-mono">{tx.ref}</p>}
                  </td>
                  <td className="px-6 py-4 text-right font-bold whitespace-nowrap text-red-600">
                    {tx.amount < 0 ? Math.abs(tx.amount).toLocaleString('th-TH', { minimumFractionDigits: 2 }) : '-'}
                  </td>
                  <td className="px-6 py-4 text-right font-bold whitespace-nowrap text-blue-600">
                    {tx.amount > 0 ? tx.amount.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : '-'}
                  </td>
                  <td className="px-6 py-4 text-right font-bold whitespace-nowrap text-gray-900">
                    {tx.balance.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-6 py-4 text-center whitespace-nowrap">
                    <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${
                      tx.status === 'RECONCILED' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {tx.status === 'RECONCILED' ? 'กระทบยอดแล้ว' : 'รอกระทบยอด'}
                    </span>
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-4 text-center">
                      <button onClick={() => handleDeleteTransaction(tx.id)}
                        className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}

              {transactionsWithBalance.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 7 : 6} className="py-12 text-center text-sm text-gray-400">
                    ยังไม่มีรายการโอนเงิน — กด "เพิ่มรายการ" หรือ "นำเข้าไฟล์ธนาคาร"
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <TemplateImportModal
        open={showImportModal}
        onClose={() => setShowImportModal(false)}
        title="นำเข้า Statement ธนาคาร"
        subtitle={`บัญชี: ${account.name}`}
        requiredColumns={["date", "description", "withdraw", "deposit"]}
        columnAliases={{
          date: ["วันที่"],
          description: ["รายการ"],
          withdraw: ["ถอน"],
          deposit: ["ฝาก"],
        }}
        templateFileName="statement-import-template.xlsx"
        templateDownloadUrl="/templates/statement-import-template.xlsx"
        templateSampleRows={[]}
        onImportRows={handleImportStatementRows}
      />
    </div>
  );
}