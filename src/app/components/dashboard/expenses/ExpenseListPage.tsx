"use client";

import { useCallback, useMemo, useState, Fragment, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  Search,
  Plus,
  MoreVertical,
  Edit2,
  Trash2,
  CheckCircle2,
  Clock,
  AlertCircle,
  History,
  CreditCard,
  Loader2,
} from "lucide-react";
import Swal from "sweetalert2";

import ExpenseFormModal from "./ExpenseFormModal";
import PaymentModal from "@/app/components/dashboard/expenses/PaymentModal";
import TemplateImportModal from "../shared/TemplateImportModal";

type ExpensePayment = {
  id: string;
  expenseId: string;
  amount: number;
  date: string;
  account: string;
  pvCode: string;
};

type Expense = {
  id: string;
  code: string;
  vendor: string;
  total: number;
  paid: number;
  status: "unpaid" | "partial" | "paid";
  date: string;
  description?: string | null;
  note?: string | null;
  payments: ExpensePayment[];
};

type FinancialAccount = {
  id: string;
  name: string;
  type: string;
};

type ExpenseFormPayload = {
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

interface ExpenseListPageProps {
  businessId: string;
}

function parseTemplateDate(input: string): string | null {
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

function parseTemplateAmount(input: string): number {
  const normalized = input.replace(/,/g, "").trim();
  const value = Number(normalized);
  return Number.isFinite(value) ? value : Number.NaN;
}

export default function ExpenseListPage({ businessId }: ExpenseListPageProps) {
  const [data, setData] = useState<Expense[]>([]);
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [open, setOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [actionMenuId, setActionMenuId] = useState<string | null>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [actionMenuPos, setActionMenuPos] = useState<{
    top: number;
    left: number;
    openUp: boolean;
  } | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const loadExpenses = useCallback(async () => {
    const res = await fetch(`/api/expenses?businessId=${businessId}`);
    if (!res.ok) throw new Error("Failed to fetch expenses");
    const expenses: Expense[] = await res.json();
    setData(expenses);
  }, [businessId]);

  const loadAccounts = useCallback(async () => {
    const res = await fetch(`/api/financial-accounts?businessId=${businessId}`);
    if (!res.ok) throw new Error("Failed to fetch financial accounts");
    const rows: FinancialAccount[] = await res.json();
    setAccounts(rows);
  }, [businessId]);

  useEffect(() => {
    const loadAll = async () => {
      if (!businessId) return;
      try {
        setIsLoading(true);
        setAccountsLoading(true);
        await Promise.all([loadExpenses(), loadAccounts()]);
      } catch (error) {
        console.error("Error loading expense page:", error);
        Swal.fire({
          icon: "error",
          title: "ข้อผิดพลาด",
          text: "ไม่สามารถโหลดข้อมูลรายจ่ายได้",
        });
      } finally {
        setIsLoading(false);
        setAccountsLoading(false);
      }
    };
    loadAll();
  }, [businessId, loadAccounts, loadExpenses]);

  const allPayments = useMemo(
    () => data.flatMap((expense) => expense.payments || []),
    [data]
  );

  const totals = useMemo(() => {
    const totalAmount = data.reduce((sum, item) => sum + item.total, 0);
    const paidAmount = data.reduce((sum, item) => sum + item.paid, 0);
    return {
      totalAmount,
      paidAmount,
      unpaidAmount: totalAmount - paidAmount,
    };
  }, [data]);

  const filteredData = useMemo(
    () =>
      data.filter(
        (e) =>
          !searchTerm ||
          e.vendor.toLowerCase().includes(searchTerm.toLowerCase()) ||
          e.code.toLowerCase().includes(searchTerm.toLowerCase())
      ),
    [data, searchTerm]
  );

  const getStatus = (e: Expense) => {
    if (e.status === "unpaid") {
      return {
        label: "ยังไม่ชำระ",
        color: "bg-rose-50 text-rose-700 border-rose-200",
        icon: <AlertCircle size={14} />,
      };
    }
    if (e.status === "partial") {
      return {
        label: "ชำระบางส่วน",
        color: "bg-amber-50 text-amber-700 border-amber-200",
        icon: <Clock size={14} />,
      };
    }
    return {
      label: "ชำระครบแล้ว",
      color: "bg-emerald-50 text-emerald-700 border-emerald-200",
      icon: <CheckCircle2 size={14} />,
    };
  };

  const handleSaveExpense = async (form: ExpenseFormPayload) => {
    try {
      if (editingExpense) {
        const res = await fetch(`/api/expenses/${editingExpense.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            vendor: form.vendor,
            total: form.total,
            description: form.item,
            note: "",
            date: form.date,
          }),
        });

        if (!res.ok) throw new Error("Failed to update expense");

        await loadExpenses();
        Swal.fire({
          icon: "success",
          title: "บันทึกสำเร็จ",
          text: "อัปเดตรายจ่ายเรียบร้อย",
        });
      } else {
        const res = await fetch("/api/expenses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            businessId,
            vendor: form.vendor,
            total: form.total,
            description: form.item,
            date: form.date,
            note: "",
            payNow: form.payNow,
            paid: form.payNow ? form.paid : 0,
            paymentDate: form.paymentDate,
            paymentAccountId: form.paymentAccountId,
          }),
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.message || "Failed to create expense");
        }

        await loadExpenses();
        Swal.fire({
          icon: "success",
          title: "บันทึกสำเร็จ",
          text: "สร้างรายจ่ายเรียบร้อย",
        });
      }

      setOpen(false);
      setEditingExpense(null);
    } catch (error) {
      console.error("Error saving expense:", error);
      Swal.fire({
        icon: "error",
        title: "ข้อผิดพลาด",
        text: error instanceof Error ? error.message : "ไม่สามารถบันทึกรายจ่ายได้",
      });
    }
  };

  const handlePayment = async (
    ids: string[],
    amount: number,
    paymentDate: string,
    accountId: string
  ) => {
    try {
      if (!ids.length || amount <= 0) return;

      const selectedExpenses = data.filter((item) => ids.includes(item.id));
      let remaining = amount;
      const lastPvNo = allPayments.reduce((max, p) => {
        const no = Number((p.pvCode || "").split("-")[1]) || 0;
        return Math.max(max, no);
      }, 0);
      let pvCounter = lastPvNo + 1;

      for (const expense of selectedExpenses) {
        const expenseRemain = Math.max(0, expense.total - expense.paid);
        if (expenseRemain <= 0 || remaining <= 0) continue;

        const paidNow = Math.min(remaining, expenseRemain);
        remaining -= paidNow;

        const pvCode = `PV-${String(pvCounter).padStart(3, "0")}`;
        pvCounter += 1;

        const res = await fetch(`/api/expenses/${expense.id}/payments`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: paidNow,
            date: paymentDate || new Date().toISOString().split("T")[0],
            accountId,
            pvCode,
          }),
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.message || "Failed to record payment");
        }
      }

      await loadExpenses();
      setBulkOpen(false);
      setSelectedIds([]);
      Swal.fire({
        icon: "success",
        title: "บันทึกสำเร็จ",
        text: "บันทึกการชำระเงินเรียบร้อย",
      });
    } catch (error) {
      console.error("Error recording payment:", error);
      Swal.fire({
        icon: "error",
        title: "ข้อผิดพลาด",
        text: error instanceof Error ? error.message : "ไม่สามารถบันทึกการชำระเงินได้",
      });
    }
  };

  const handleDelete = async (id: string) => {
    const result = await Swal.fire({
      title: "ต้องการลบรายการนี้ใช่หรือไม่?",
      text: "การลบจะไม่สามารถกู้คืนได้",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      confirmButtonText: "ลบ",
      cancelButtonText: "ยกเลิก",
    });

    if (!result.isConfirmed) return;

    try {
      const res = await fetch(`/api/expenses/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Failed to delete expense");

      await loadExpenses();
      Swal.fire({
        icon: "success",
        title: "ลบสำเร็จ",
        text: "ลบรายจ่ายเรียบร้อย",
      });
    } catch (error) {
      console.error("Error deleting expense:", error);
      Swal.fire({
        icon: "error",
        title: "ข้อผิดพลาด",
        text: "ไม่สามารถลบรายจ่ายได้",
      });
    }
  };

  const handleImportExpenses = async (rows: Record<string, string>[]) => {
    const accountMap = new Map(accounts.map((acc) => [acc.name.trim().toLowerCase(), acc.id]));
    const payloads: Array<Record<string, unknown>> = [];
    const errors: string[] = [];

    rows.forEach((row, index) => {
      const rowNo = index + 2;
      const vendor = (row.vendor || row["ผู้ขาย"] || "").trim();
      const total = parseTemplateAmount(String(row.total || row["จำนวนเงิน"] || "0"));
      const rawDate = (row.date || row["วันที่เอกสาร"] || row["วันที่"] || "").trim();
      const date = parseTemplateDate(rawDate);
      const rawDueDate = (row.dueDate || row["วันที่ครบกำหนด"] || "").trim();
      const dueDate = rawDueDate ? parseTemplateDate(rawDueDate) : null;
      const description = (row.description || row["รายการ"] || "").trim();
      const note = (row.note || "").trim();
      const payNowText = (row.payNow || "false").trim().toLowerCase();
      const payNow = ["true", "1", "yes", "paid", "ชำระแล้ว"].includes(payNowText);
      const paid = parseTemplateAmount(String(row.paid || "0"));
      const rawPaymentDate = (row.paymentDate || "").trim();
      const paymentDate = rawPaymentDate ? parseTemplateDate(rawPaymentDate) : null;
      const paymentAccountName = (row.paymentAccountName || row["บัญชีจ่ายเงิน"] || "").trim();

      let rowHasError = false;
      if (!vendor) {
        errors.push(`แถว ${rowNo}: ต้องระบุ vendor`);
        rowHasError = true;
      }
      if (!Number.isFinite(total) || total <= 0) {
        errors.push(`แถว ${rowNo}: total ต้องมากกว่า 0`);
        rowHasError = true;
      }
      if (!rawDate || !date) {
        errors.push(`แถว ${rowNo}: date ไม่ถูกต้อง`);
        rowHasError = true;
      }
      if (rawDueDate && !dueDate) {
        errors.push(`แถว ${rowNo}: dueDate ไม่ถูกต้อง`);
        rowHasError = true;
      }

      let paymentAccountId = "";
      if (payNow) {
        if (!Number.isFinite(paid) || paid <= 0) {
          errors.push(`แถว ${rowNo}: paid ต้องมากกว่า 0 เมื่อ payNow = true`);
          rowHasError = true;
        }
        if (!rawPaymentDate || !paymentDate) {
          errors.push(`แถว ${rowNo}: paymentDate ไม่ถูกต้องเมื่อ payNow = true`);
          rowHasError = true;
        }
        paymentAccountId = accountMap.get(paymentAccountName.toLowerCase()) || "";
        if (!paymentAccountId) {
          errors.push(`แถว ${rowNo}: ไม่พบบัญชี paymentAccountName = ${paymentAccountName}`);
          rowHasError = true;
        }
      }

      if (rowHasError) return;

      payloads.push({
        businessId,
        vendor,
        total,
        description,
        date,
        note: [note, dueDate ? `ครบกำหนด: ${dueDate}` : ""].filter(Boolean).join(" | "),
        payNow,
        paid: payNow ? paid : 0,
        paymentDate: payNow ? paymentDate : null,
        paymentAccountId: payNow ? paymentAccountId : null,
      });
    });

    if (errors.length > 0) {
      throw new Error(`ไฟล์ผิดพลาด\n${errors.slice(0, 8).join("\n")}${errors.length > 8 ? "\n..." : ""}`);
    }

    await Promise.all(
      payloads.map(async (payload) => {
        const response = await fetch("/api/expenses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const err = await response.json().catch(() => ({ message: "นำเข้าค่าใช้จ่ายไม่สำเร็จ" }));
          throw new Error(err.message || "นำเข้าค่าใช้จ่ายไม่สำเร็จ");
        }
      }),
    );

    await loadExpenses();

    await Swal.fire({
      icon: "success",
      title: "นำเข้าสำเร็จ",
      text: `นำเข้าค่าใช้จ่าย ${payloads.length} รายการเรียบร้อย`,
    });
  };

  const openActionMenu = (id: string, buttonEl: HTMLButtonElement) => {
    if (actionMenuId === id) {
      setActionMenuId(null);
      setActionMenuPos(null);
      return;
    }

    const rect = buttonEl.getBoundingClientRect();
    const menuHeight = 84;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < menuHeight + 12;

    setActionMenuId(id);
    setActionMenuPos({
      top: openUp ? rect.top - 8 : rect.bottom + 8,
      left: rect.right - 128,
      openUp,
    });
  };

  useEffect(() => {
    const closeMenu = () => {
      setActionMenuId(null);
      setActionMenuPos(null);
    };

    const onOutside = (event: MouseEvent) => {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(event.target as Node)) {
        closeMenu();
      }
    };

    if (actionMenuId) {
      document.addEventListener("mousedown", onOutside);
      window.addEventListener("resize", closeMenu);
      window.addEventListener("scroll", closeMenu, true);
    }

    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("resize", closeMenu);
      window.removeEventListener("scroll", closeMenu, true);
    };
  }, [actionMenuId]);

  return (
    <div className="min-h-screen bg-slate-50/50 p-4 md:p-8 font-sans">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">ค่าใช้จ่าย</h1>
            <p className="text-slate-700 text-sm">ระบบจัดการค่าใช้จ่ายและประวัติการชำระเงิน</p>
          </div>
          <div className="flex gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
              <input
                placeholder="ค้นหาผู้ขาย..."
                className="pl-10 pr-4 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none w-full md:w-64 transition-all bg-white text-slate-900 placeholder:text-slate-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <button
              onClick={() => setShowImportModal(true)}
              className="rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-2 text-sm font-medium text-cyan-700 transition-all hover:bg-cyan-100"
            >
              นำเข้าไฟล์
            </button>
            <button
              onClick={() => {
                setEditingExpense(null);
                setOpen(true);
              }}
              className="bg-[#19A7CE] hover:bg-[#088395] text-white px-4 py-2 rounded-xl flex items-center gap-2 shadow-sm transition-all text-sm font-medium"
            >
              <Plus size={18} /> สร้างใหม่
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <p className="text-slate-700 text-sm font-semibold mb-1">ยอดรวมทั้งหมด</p>
            <p className="text-2xl font-bold text-slate-900">
              {totals.totalAmount.toLocaleString()} ฿
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-2 h-2 rounded-full bg-emerald-500" />
              <p className="text-slate-700 text-sm font-semibold">ชำระแล้ว</p>
            </div>
            <p className="text-2xl font-bold text-emerald-700">
              {totals.paidAmount.toLocaleString()} ฿
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-2 h-2 rounded-full bg-rose-500" />
              <p className="text-slate-700 text-sm font-semibold">ยังไม่ชำระ</p>
            </div>
            <p className="text-2xl font-bold text-rose-700">
              {totals.unpaidAmount.toLocaleString()} ฿
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="w-8 h-8 text-gray-500 animate-spin" />
            <span className="ml-3 text-slate-700">กำลังโหลดข้อมูล...</span>
          </div>
        ) : data.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center">
            <p className="text-slate-700 text-lg">ยังไม่มีข้อมูลรายจ่าย</p>
            <p className="text-slate-600 text-sm mt-2">เริ่มเพิ่มรายจ่ายใหม่โดยคลิก &quot;สร้างใหม่&quot;</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr className="text-slate-700 font-semibold">
                  <th className="p-4 w-10" />
                  <th className="p-4 text-left">เลขที่</th>
                  <th className="p-4 text-left">วันที่เอกสาร</th>
                  <th className="p-4 text-left">ผู้ขาย</th>
                  <th className="p-4 text-right">ยอดรวม</th>
                  <th className="p-4 text-right text-emerald-700">จ่ายแล้ว</th>
                  <th className="p-4 text-right text-slate-700">คงเหลือ</th>
                  <th className="p-4 text-center">สถานะ</th>
                  <th className="p-4 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredData.map((e) => {
                  const status = getStatus(e);
                  const relatedPayments = (e.payments || []).slice().sort((a, b) =>
                    new Date(b.date).getTime() - new Date(a.date).getTime()
                  );

                  return (
                    <Fragment key={e.id}>
                      <tr className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-4 text-center">
                          <input
                            type="checkbox"
                            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                            checked={selectedIds.includes(e.id)}
                            onChange={() => {
                              setSelectedIds((prev) =>
                                prev.includes(e.id)
                                  ? prev.filter((id) => id !== e.id)
                                  : [...prev, e.id]
                              );
                            }}
                          />
                        </td>
                        <td className="p-4 font-medium text-slate-800">{e.code}</td>
                        <td className="p-4 text-slate-700 whitespace-nowrap">
                          {new Date(e.date).toLocaleDateString("th-TH")}
                        </td>
                        <td className="p-4 text-slate-700">{e.vendor}</td>
                        <td className="p-4 text-right font-semibold text-slate-900">{e.total.toLocaleString()}</td>
                        <td className="p-4 text-right text-emerald-700 font-semibold">{e.paid.toLocaleString()}</td>
                        <td className="p-4 text-right text-slate-700 font-semibold">
                          {(e.total - e.paid).toLocaleString()}
                        </td>
                        <td className="p-4">
                          <div
                            className={`mx-auto flex items-center justify-center gap-1.5 px-2 py-1 rounded-full text-[11px] font-bold uppercase border ${status.color}`}
                          >
                            {status.icon} {status.label}
                          </div>
                        </td>
                        <td className="p-4 text-right relative">
                          <button
                            onClick={(event) => openActionMenu(e.id, event.currentTarget)}
                            className="p-1 hover:bg-slate-100 rounded-md transition-colors"
                          >
                            <MoreVertical size={18} className="text-slate-500" />
                          </button>
                        </td>
                      </tr>

                      {relatedPayments.map((p) => (
                        <tr key={p.id} className="bg-slate-50/50">
                          <td colSpan={9} className="p-3 border-l-4 border-blue-400">
                            <div className="flex items-center gap-6 ml-8 text-[11px] text-slate-700">
                              <span className="flex items-center gap-1 font-bold text-blue-700">
                                <History size={12} /> {p.pvCode}
                              </span>
                              <span>วันที่: {new Date(p.date).toLocaleDateString("th-TH")}</span>
                              <span className="font-bold text-slate-800">จำนวน: {p.amount.toLocaleString()} ฿</span>
                              <span className="bg-white px-2 py-0.5 rounded border border-slate-200">🏦 {p.account}</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
            </div>
          </div>
        )}
      </div>

      {actionMenuId && actionMenuPos &&
        createPortal(
          <div
            ref={menuRef}
            className="fixed w-36 bg-white border border-slate-200 rounded-xl shadow-xl z-100 overflow-hidden"
            style={{
              top: actionMenuPos.openUp ? actionMenuPos.top - 84 : actionMenuPos.top,
              left: Math.max(8, actionMenuPos.left),
            }}
          >
            <button
              onClick={() => {
                const target = data.find((item) => item.id === actionMenuId);
                if (target) {
                  setEditingExpense(target);
                  setOpen(true);
                }
                setActionMenuId(null);
                setActionMenuPos(null);
              }}
              className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-slate-50 text-sm text-slate-800"
            >
              <Edit2 size={14} /> แก้ไข
            </button>
            <button
              onClick={() => {
                handleDelete(actionMenuId);
                setActionMenuId(null);
                setActionMenuPos(null);
              }}
              className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-rose-50 text-sm text-rose-700"
            >
              <Trash2 size={14} /> ลบ
            </button>
          </div>,
          document.body
        )}

      {selectedIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-6 animate-in slide-in-from-bottom-5">
          <span className="text-sm font-medium border-r border-slate-700 pr-6">
            เลือกแล้ว {selectedIds.length} รายการ
          </span>
          <button
            onClick={() => setBulkOpen(true)}
            className="bg-emerald-500 hover:bg-emerald-600 px-4 py-1.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2"
          >
            <CreditCard size={16} /> ชำระเงินรวม
          </button>
          <button
            onClick={() => setSelectedIds([])}
            className="text-xs text-slate-300 hover:text-white underline"
          >
            ยกเลิก
          </button>
        </div>
      )}

      <ExpenseFormModal
        open={open}
        onClose={() => {
          setOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveExpense}
        accounts={accounts}
        accountsLoading={accountsLoading}
        initialData={
          editingExpense
            ? {
                id: editingExpense.id,
                vendor: editingExpense.vendor,
                total: editingExpense.total,
                date: editingExpense.date,
                description: editingExpense.description || "",
                note: editingExpense.note || "",
              }
            : null
        }
      />

      <PaymentModal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        selectedIds={selectedIds}
        expenses={data}
        accounts={accounts}
        accountsLoading={accountsLoading}
        onSave={handlePayment}
      />

      <TemplateImportModal
        open={showImportModal}
        onClose={() => setShowImportModal(false)}
        title="นำเข้าค่าใช้จ่าย"
        subtitle="กรอกข้อมูลตามเทมเพลตก่อนนำเข้ารายการค่าใช้จ่าย"
        requiredColumns={["vendor", "total", "date"]}
        columnAliases={{
          date: ["วันที่เอกสาร", "วันที่"],
          vendor: ["ผู้ขาย"],
          total: ["จำนวนเงิน"],
        }}
        templateFileName="expense-import-template.xlsx"
        templateDownloadUrl="/templates/expense-import-template.xlsx"
        templateSampleRows={[
          {
            "วันที่เอกสาร": "31/03/2026",
            "วันที่ครบกำหนด": "01/03/2026",
            "ผู้ขาย": "test",
            "รายการ": "test",
            "จำนวนเงิน": "1,234.00",
          },
        ]}
        onImportRows={handleImportExpenses}
      />
    </div>
  );
}