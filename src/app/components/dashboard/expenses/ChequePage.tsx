'use client';

import { createPortal } from "react-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Plus,
  MoreVertical,
  Edit2,
  Trash2,
  CheckCircle2,
  Clock,
  Wallet,
  Landmark,
  Calendar,
  User,
  Hash,
} from "lucide-react";
import Swal from "sweetalert2";

type Account = { id: string; name: string; type: string };

type ChequePayment = {
  id: string;
  payDate: string;
  payee: string;
  amount: number;
  bankId: string;
  chequeNumber: string;
  branchNumber: string;
  accountNumber: string;
  status: "pending" | "paid";
  paymentDate?: string;
  paymentVoucherNumber?: string;
};

type ChequeForm = {
  payDate: string;
  payee: string;
  amount: string;
  bankId: string;
  chequeNumber: string;
  branchNumber: string;
  accountNumber: string;
  isPaid: boolean;
  paymentDate: string;
};

const initialForm: ChequeForm = {
  payDate: "",
  payee: "",
  amount: "",
  bankId: "",
  chequeNumber: "",
  branchNumber: "",
  accountNumber: "",
  isPaid: false,
  paymentDate: "",
};

export default function ChequePaymentPage({ businessId }: { businessId: string }) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [cheques, setCheques] = useState<ChequePayment[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [actionMenuId, setActionMenuId] = useState<string | null>(null);
  const [actionMenuPos, setActionMenuPos] = useState<{ top: number; left: number; openUp: boolean } | null>(null);
  const [mounted, setMounted] = useState(false);
  const [form, setForm] = useState<ChequeForm>(initialForm);
  const actionMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const loadAccounts = async () => {
      if (!businessId) return;
      try {
        setAccountsLoading(true);
        const res = await fetch(`/api/financial-accounts?businessId=${businessId}`);
        if (!res.ok) throw new Error("โหลดช่องทางรับเงินไม่สำเร็จ");
        const rows: Account[] = await res.json();
        setAccounts(rows);
      } catch (error) {
        console.error(error);
        Swal.fire({
          icon: "error",
          title: "ข้อผิดพลาด",
          text: "ไม่สามารถโหลดข้อมูลช่องทางรับเงินได้",
        });
      } finally {
        setAccountsLoading(false);
      }
    };

    loadAccounts();
  }, [businessId]);

  useEffect(() => {
    const loadCheques = async () => {
      if (!businessId) return;
      try {
        const res = await fetch(`/api/expense-cheques?businessId=${businessId}`);
        if (!res.ok) throw new Error("โหลดข้อมูลเช็คจ่ายไม่สำเร็จ");
        const rows: Array<{
          id: string;
          payDate: string;
          payee: string;
          amount: number;
          cutChannelId: string;
          chequeNumber: string;
          branchNumber: string;
          accountNumber: string;
          status: "pending" | "paid";
          paymentDate?: string | null;
          paymentVoucherNumber?: string | null;
        }> = await res.json();

        setCheques(
          rows.map((r) => ({
            id: r.id,
            payDate: r.payDate?.slice(0, 10) || "",
            payee: r.payee,
            amount: r.amount,
            bankId: r.cutChannelId,
            chequeNumber: r.chequeNumber,
            branchNumber: r.branchNumber,
            accountNumber: r.accountNumber,
            status: r.status,
            paymentDate: r.paymentDate ? r.paymentDate.slice(0, 10) : undefined,
            paymentVoucherNumber: r.paymentVoucherNumber || undefined,
          }))
        );
      } catch (error) {
        console.error(error);
        Swal.fire({
          icon: "error",
          title: "ข้อผิดพลาด",
          text: "ไม่สามารถโหลดข้อมูลเช็คจ่ายได้",
        });
      }
    };

    loadCheques();
  }, [businessId]);

  const resetForm = () => {
    setForm(initialForm);
    setEditId(null);
    setShowForm(false);
  };

  const handleSave = async () => {
    if (!form.payDate || !form.payee || !form.amount || !form.bankId || !form.chequeNumber) {
      await Swal.fire({ icon: "warning", title: "ข้อมูลไม่ครบ", text: "กรุณากรอกข้อมูลให้ครบ" });
      return;
    }

    try {
      const status: "paid" | "pending" = form.isPaid ? "paid" : "pending";
      const payload = {
        businessId,
        payDate: form.payDate,
        payee: form.payee,
        amount: Number(form.amount),
        cutChannelId: form.bankId,
        chequeNumber: form.chequeNumber,
        branchNumber: form.branchNumber,
        accountNumber: form.accountNumber,
        status,
        paymentDate: status === "paid" ? form.paymentDate || new Date().toISOString().slice(0, 10) : null,
      };

      const res = await fetch(editId ? `/api/expense-cheques/${editId}` : `/api/expense-cheques`, {
        method: editId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "บันทึกเช็คจ่ายไม่สำเร็จ");
      }

      const row = await res.json();
      const mapped: ChequePayment = {
        id: row.id,
        payDate: row.payDate?.slice(0, 10) || "",
        payee: row.payee,
        amount: row.amount,
        bankId: row.cutChannelId,
        chequeNumber: row.chequeNumber,
        branchNumber: row.branchNumber,
        accountNumber: row.accountNumber,
        status: row.status,
        paymentDate: row.paymentDate ? row.paymentDate.slice(0, 10) : undefined,
        paymentVoucherNumber: row.paymentVoucherNumber || undefined,
      };

      setCheques((prev) =>
        editId ? prev.map((item) => (item.id === editId ? mapped : item)) : [mapped, ...prev]
      );
      resetForm();
      await Swal.fire({
        icon: "success",
        title: "บันทึกสำเร็จ",
        text: editId ? "อัปเดตเช็คจ่ายเรียบร้อย" : "สร้างเช็คจ่ายเรียบร้อย",
      });
    } catch (error) {
      console.error(error);
      await Swal.fire({
        icon: "error",
        title: "ข้อผิดพลาด",
        text: error instanceof Error ? error.message : "ไม่สามารถบันทึกเช็คจ่ายได้",
      });
    }
  };

  const handleEdit = (c: ChequePayment) => {
    setForm({
      payDate: c.payDate,
      payee: c.payee,
      amount: String(c.amount),
      bankId: c.bankId,
      chequeNumber: c.chequeNumber,
      branchNumber: c.branchNumber,
      accountNumber: c.accountNumber,
      isPaid: c.status === "paid",
      paymentDate: c.paymentDate || "",
    });
    setEditId(c.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    const result = await Swal.fire({
      title: "ลบรายการนี้?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "ลบ",
      cancelButtonText: "ยกเลิก",
    });
    if (result.isConfirmed) {
      try {
        const res = await fetch(`/api/expense-cheques/${id}`, { method: "DELETE" });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || "ลบเช็คจ่ายไม่สำเร็จ");
        }
        setCheques((prev) => prev.filter((c) => c.id !== id));
        await Swal.fire({ icon: "success", title: "ลบสำเร็จ", text: "ลบรายการเช็คจ่ายเรียบร้อย" });
      } catch (error) {
        console.error(error);
        await Swal.fire({
          icon: "error",
          title: "ข้อผิดพลาด",
          text: error instanceof Error ? error.message : "ไม่สามารถลบเช็คจ่ายได้",
        });
      }
    }
  };

  const openActionMenu = (id: string, buttonEl: HTMLButtonElement) => {
    if (actionMenuId === id) {
      setActionMenuId(null);
      setActionMenuPos(null);
      return;
    }

    const rect = buttonEl.getBoundingClientRect();
    const menuHeight = 86;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < menuHeight + 12;

    setActionMenuId(id);
    setActionMenuPos({
      top: openUp ? rect.top - 8 : rect.bottom + 8,
      left: rect.right - 146,
      openUp,
    });
  };

  useEffect(() => {
    const closeMenu = () => {
      setActionMenuId(null);
      setActionMenuPos(null);
    };

    const onOutside = (event: MouseEvent) => {
      if (!actionMenuRef.current) return;
      if (!actionMenuRef.current.contains(event.target as Node)) {
        closeMenu();
      }
    };

    if (actionMenuId) {
      document.addEventListener("mousedown", onOutside);
      window.addEventListener("scroll", closeMenu, true);
      window.addEventListener("resize", closeMenu);
    }

    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("scroll", closeMenu, true);
      window.removeEventListener("resize", closeMenu);
    };
  }, [actionMenuId]);

  const toggleStatus = async (id: string) => {
    const target = cheques.find((c) => c.id === id);
    if (!target) return;

    const nextStatus: "pending" | "paid" = target.status === "pending" ? "paid" : "pending";

    try {
      const res = await fetch(`/api/expense-cheques/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          paymentDate: nextStatus === "paid" ? new Date().toISOString().slice(0, 10) : null,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "อัปเดตสถานะไม่สำเร็จ");
      }

      const row = await res.json();
      setCheques((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                status: row.status,
                paymentDate: row.paymentDate ? row.paymentDate.slice(0, 10) : undefined,
                paymentVoucherNumber: row.paymentVoucherNumber || undefined,
              }
            : c
        )
      );
    } catch (error) {
      console.error(error);
      await Swal.fire({
        icon: "error",
        title: "ข้อผิดพลาด",
        text: error instanceof Error ? error.message : "ไม่สามารถอัปเดตสถานะได้",
      });
    }
  };

  const filtered = useMemo(
    () =>
      cheques.filter((c) =>
        [c.chequeNumber, c.payee].some((v) => v.toLowerCase().includes(search.toLowerCase()))
      ),
    [cheques, search]
  );

  const total = cheques.reduce((sum, c) => sum + c.amount, 0);
  const pending = cheques.filter((c) => c.status === "pending").reduce((sum, c) => sum + c.amount, 0);
  const paid = cheques.filter((c) => c.status === "paid").reduce((sum, c) => sum + c.amount, 0);

  return (
    <div className="min-h-screen bg-slate-50/50 p-4 md:p-8 font-sans text-slate-900">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-800">จัดการเช็คจ่าย</h1>
            <p className="text-slate-500 text-sm">บันทึกและติดตามสถานะการจ่ายเงินด้วยเช็ค</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                placeholder="ค้นหาเลขที่เช็ค..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 pr-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none w-full md:w-64 transition-all bg-white"
              />
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="bg-[#19A7CE] hover:bg-[#088395] text-white px-4 py-2 rounded-xl flex items-center gap-2 shadow-sm transition-all text-sm font-medium"
            >
              <Plus size={18} /> สร้างเช็คจ่าย
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { label: "ยอดรวมทั้งหมด", value: total, icon: Wallet, color: "text-blue-600", bg: "bg-blue-50" },
            { label: "รอการชำระ (Pending)", value: pending, icon: Clock, color: "text-amber-600", bg: "bg-amber-50" },
            { label: "ชำระแล้ว (Paid)", value: paid, icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50" },
          ].map((card, idx) => (
            <div key={idx} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
              <div className={`p-3 rounded-xl ${card.bg} ${card.color}`}>
                <card.icon size={24} />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">{card.label}</p>
                <p className={`text-2xl font-bold ${card.color}`}>{card.value.toLocaleString()} ฿</p>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse min-w-[980px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                  <th className="p-4">วันที่/ผู้รับ</th>
                  <th className="p-4">รายละเอียดเช็ค</th>
                  <th className="p-4 text-right">จำนวนเงิน</th>
                  <th className="p-4">วันที่จ่าย</th>
                  <th className="p-4">ใบสำคัญจ่าย</th>
                  <th className="p-4 text-center">สถานะ</th>
                  <th className="p-4 text-center">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4">
                      <div className="font-medium text-slate-800">{c.payee}</div>
                      <div className="text-xs text-slate-500 flex items-center gap-1 mt-1 font-mono">
                        <Calendar size={12} /> {c.payDate}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="text-slate-700 font-medium tracking-wide">#{c.chequeNumber}</div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1 uppercase">
                        <Landmark size={12} /> {accounts.find((a) => a.id === c.bankId)?.name || "ไม่ระบุช่องตัดเช็ค"}
                      </div>
                    </td>
                    <td className="p-4 text-right font-bold text-slate-800 text-base">{c.amount.toLocaleString()}</td>
                    <td className="p-4 text-slate-700">{c.paymentDate || "-"}</td>
                    <td className="p-4 text-blue-700 font-semibold">{c.paymentVoucherNumber || "-"}</td>
                    <td className="p-4">
                      <button
                        onClick={() => toggleStatus(c.id)}
                        className={`mx-auto flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase border transition-all ${
                          c.status === "paid"
                            ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                            : "bg-amber-50 text-amber-600 border-amber-100"
                        }`}
                      >
                        {c.status === "paid" ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                        {c.status === "paid" ? "Paid" : "Pending"}
                      </button>
                    </td>
                    <td className="p-4 text-center relative">
                      <button
                        onClick={(event) => openActionMenu(c.id, event.currentTarget)}
                        className="p-1 hover:bg-slate-100 rounded-lg transition-colors text-slate-400"
                      >
                        <MoreVertical size={20} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <div className="p-12 text-center text-slate-400">
              <div className="mb-2 flex justify-center">
                <Hash size={48} className="opacity-20" />
              </div>
              ไม่มีข้อมูลรายการเช็คจ่ายในขณะนี้
            </div>
          )}
        </div>
      </div>

      {mounted && actionMenuId && actionMenuPos &&
        createPortal(
          <div
            ref={actionMenuRef}
            className="fixed w-36 bg-white border border-slate-200 rounded-xl shadow-xl z-1200 overflow-hidden"
            style={{
              top: actionMenuPos.openUp ? actionMenuPos.top - 86 : actionMenuPos.top,
              left: Math.max(8, actionMenuPos.left),
            }}
          >
            <button
              onClick={() => {
                const target = cheques.find((item) => item.id === actionMenuId);
                if (target) handleEdit(target);
                setActionMenuId(null);
                setActionMenuPos(null);
              }}
              className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-slate-50 text-sm font-medium text-slate-800"
            >
              <Edit2 size={14} /> แก้ไข
            </button>
            <button
              onClick={() => {
                handleDelete(actionMenuId);
                setActionMenuId(null);
                setActionMenuPos(null);
              }}
              className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-rose-50 text-sm font-medium text-rose-700 border-t border-slate-100"
            >
              <Trash2 size={14} /> ลบ
            </button>
          </div>,
          document.body
        )}

      {mounted && showForm &&
        createPortal(
        <div className="fixed inset-0 z-1200 bg-slate-950/45 backdrop-blur-sm overflow-y-auto px-4 py-6 md:px-6 md:py-10 animate-in fade-in duration-200">
          <div className="min-h-full flex items-start justify-center">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in duration-200 mt-4 md:mt-8">
            <div className="sticky top-0 z-10 p-6 border-b border-slate-100 flex justify-between items-start gap-3 bg-white/95 backdrop-blur-sm shadow-sm">
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-slate-800 wrap-break-word leading-tight">
                  {editId ? "แก้ไขเช็คจ่าย" : "สร้างเช็คจ่ายใหม่"}
                </h2>
                <p className="text-sm text-slate-700 mt-1">กรอกรายละเอียดเช็คและสถานะการชำระเงิน</p>
              </div>
              <button onClick={resetForm} className="text-slate-500 hover:text-slate-700 transition-colors p-1 hover:bg-slate-100 rounded-full shrink-0">✕</button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 uppercase">วันที่ออกเช็ค</label>
                  <input
                    type="date"
                    value={form.payDate}
                    onChange={(e) => setForm({ ...form, payDate: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl p-2 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all text-slate-900"
                  />
                </div>
                <div className="space-y-1" >
                  <label className="text-xs font-semibold text-slate-700 uppercase">จำนวนเงิน (฿)</label>
                  <input
                    type="number"
                    placeholder="0.00"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl p-2 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all font-bold text-slate-900 placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 uppercase">จ่ายให้บริษัท/บุคคล</label>
                <div className="relative">
                  <User size={16} className="absolute left-3 top-3 text-slate-500" />
                  <input
                    placeholder="ระบุชื่อผู้รับเงิน"
                    value={form.payee}
                    onChange={(e) => setForm({ ...form, payee: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl p-2 pl-10 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all text-slate-900 placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 uppercase">ช่องทางตัดเช็ค</label>
                  <select
                    value={form.bankId}
                    onChange={(e) => setForm({ ...form, bankId: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl p-2 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all bg-white text-slate-900"
                    disabled={accountsLoading}
                  >
                    <option value="">{accountsLoading ? "กำลังโหลดช่องทางตัดเช็ค..." : "เลือกช่องทางตัดเช็ค"}</option>
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.type})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 uppercase">เลขที่เช็ค</label>
                  <input
                    placeholder="8 หลัก"
                    value={form.chequeNumber}
                    onChange={(e) => setForm({ ...form, chequeNumber: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl p-2 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all text-slate-900 placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl space-y-3">
                <label className="flex items-center gap-3 cursor-pointer group">
                  <div className="relative flex items-center">
                    <input
                      type="checkbox"
                      checked={form.isPaid}
                      onChange={(e) => setForm({ ...form, isPaid: e.target.checked })}
                      className="peer h-5 w-5 cursor-pointer appearance-none rounded border border-slate-300 checked:bg-emerald-500 transition-all shadow-sm"
                    />
                    <CheckCircle2 size={14} className="absolute left-0.5 text-white opacity-0 peer-checked:opacity-100 transition-opacity" />
                  </div>
                  <span className="text-sm font-bold text-slate-700 group-hover:text-emerald-600 transition-colors">ยืนยันการชำระเงินเรียบร้อยแล้ว</span>
                </label>

                {form.isPaid && (
                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200 animate-in fade-in slide-in-from-top-2">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-600 uppercase">วันที่ตัดเงิน</label>
                      <input
                        type="date"
                        value={form.paymentDate}
                        onChange={(e) => setForm({ ...form, paymentDate: e.target.value })}
                        className="w-full border border-slate-300 rounded-lg p-1.5 text-sm outline-none bg-white text-slate-900"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 border-t border-slate-100 flex justify-end gap-3 bg-slate-50/30">
              <button onClick={resetForm} className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-all">ยกเลิก</button>
              <button onClick={handleSave} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-xl font-bold shadow-lg shadow-blue-200 transition-all active:scale-95">บันทึกข้อมูล</button>
            </div>
          </div>
          </div>
        </div>
        ,
        document.body
      )}
    </div>
  );
}