"use client";

import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import BulkPaymentModal from "./BulkPaymentModal";
import TemplateImportModal from "../shared/TemplateImportModal";

type FinancialAccount = {
  id: string;
  name: string;
  icon: string;
  type: string;
};

type InvoiceSummary = {
  id: string;
  invoiceNo: string;
  customerName: string;
  amount: number;
  status: "unpaid" | "paid";
};

type Receipt = {
  id: string;
  code: string;
  businessId: string;
  invoiceId: string | null;
  invoice?: { id: string; invoiceNo: string } | null;
  customerName: string | null;
  paymentAccountId: string | null;
  totalAmount: number;
  status: "draft" | "paid";
  date: string;
  paymentDate: string | null;
  rvNumber: string | null;
  note: string | null;
};

function parseTemplateDate(input: string): string | null {
  const value = input.trim();
  if (!value) return null;

  const ddmmyyyy = value.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (ddmmyyyy) {
    const day = Number(ddmmyyyy[1]);
    const month = Number(ddmmyyyy[2]);
    let year = Number(ddmmyyyy[3]);
    if (year > 2400) year -= 543; // รองรับปี พ.ศ.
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

export default function RecieptPage({ businessId }: { businessId: string }) {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [invoices, setInvoices] = useState<InvoiceSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editReceipt, setEditReceipt] = useState<Receipt | null>(null);
  const [actionMenuId, setActionMenuId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedReceipts, setSelectedReceipts] = useState<string[]>([]);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  // Form state
  const [customerName, setCustomerName] = useState("");
  const [amount, setAmount] = useState(0);
  const [isPaid, setIsPaid] = useState(false);
  const [date, setDate] = useState("");
  const [invoiceId, setInvoiceId] = useState<string>("");
  const [paymentDate, setPaymentDate] = useState("");
  const [paymentAccountId, setPaymentAccountId] = useState<string | null>(null);
  const [note, setNote] = useState("");

  // Fetch receipts from DB
  useEffect(() => {
    if (!businessId) return;
    async function fetchData() {
      setLoading(true);
      try {
        const [recRes, accRes, invRes] = await Promise.all([
          fetch(`/api/receipts?businessId=${businessId}`),
          fetch(`/api/financial-accounts?businessId=${businessId}`),
          fetch(`/api/invoices?businessId=${businessId}`),
        ]);
        if (recRes.ok) setReceipts(await recRes.json());
        if (accRes.ok) setAccounts(await accRes.json());
        if (invRes.ok) setInvoices(await invRes.json());
      } catch (err) {
        console.error("Failed to fetch data", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [businessId]);

  // Close action menu on outside click
  useEffect(() => {
    const handleClick = () => setActionMenuId(null);
    window.addEventListener("click", handleClick);
    return () => window.removeEventListener("click", handleClick);
  }, []);

  const resetForm = () => {
    setCustomerName("");
    setAmount(0);
    setIsPaid(false);
    setDate(new Date().toISOString().split("T")[0]);
    setInvoiceId("");
    setPaymentDate("");
    setPaymentAccountId(null);
    setNote("");
    setEditReceipt(null);
  };

  const handleSubmit = async () => {
    if (!customerName && !editReceipt?.customerName) {
      await Swal.fire({
        icon: "warning",
        title: "กรุณากรอกชื่อลูกค้า",
        confirmButtonText: "ตกลง",
      });
      return;
    }
    if (amount <= 0) {
      await Swal.fire({
        icon: "warning",
        title: "จำนวนเงินต้องมากกว่า 0",
        confirmButtonText: "ตกลง",
      });
      return;
    }
    if (isPaid && !paymentAccountId) {
      await Swal.fire({
        icon: "warning",
        title: "กรุณาเลือกบัญชีรับเงิน",
        confirmButtonText: "ตกลง",
      });
      return;
    }
    if (isPaid && !paymentDate) {
      await Swal.fire({
        icon: "warning",
        title: "กรุณาเลือกวันที่รับเงิน",
        confirmButtonText: "ตกลง",
      });
      return;
    }

    const payload = {
      businessId,
      invoiceId: invoiceId || null,
      customerName: customerName || null,
      totalAmount: amount,
      date,
      isPaid,
      paymentDate: isPaid ? paymentDate : null,
      paymentAccountId: isPaid ? paymentAccountId : null,
      note: note || null,
    };

    try {
      if (editReceipt) {
        const res = await fetch(`/api/receipts/${editReceipt.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerName: payload.customerName,
            totalAmount: payload.totalAmount,
            status: isPaid ? "paid" : "draft",
            date: payload.date,
            invoiceId: payload.invoiceId,
            paymentDate: isPaid ? paymentDate : null,
            paymentAccountId: isPaid ? paymentAccountId : null,
            rvNumber: isPaid ? `RV-${editReceipt.code.replace("REC-", "")}` : null,
            note: payload.note,
          }),
        });
        if (res.ok) {
          const updated = await res.json();
          setReceipts((prev) => prev.map((r) => (r.id === editReceipt.id ? updated : r)));
        } else {
          const err = await res.json().catch(() => ({ error: "ไม่สามารถบันทึกใบเสร็จได้" }));
          await Swal.fire({ icon: "error", title: "บันทึกไม่สำเร็จ", text: err.error || "ไม่สามารถบันทึกใบเสร็จได้" });
          return;
        }
      } else {
        const res = await fetch("/api/receipts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const newReceipt = await res.json();
          setReceipts((prev) => [newReceipt, ...prev]);
        } else {
          const err = await res.json().catch(() => ({ error: "ไม่สามารถสร้างใบเสร็จได้" }));
          await Swal.fire({ icon: "error", title: "สร้างไม่สำเร็จ", text: err.error || "ไม่สามารถสร้างใบเสร็จได้" });
          return;
        }
      }
    } catch (err) {
      console.error("Failed to save receipt", err);
    }

    setShowModal(false);
    resetForm();
  };

  const handleDelete = async (id: string) => {
    const result = await Swal.fire({
      icon: "warning",
      title: "ลบรายการนี้?",
      text: "คุณแน่ใจหรือไม่",
      showCancelButton: true,
      confirmButtonText: "ลบ",
      cancelButtonText: "ยกเลิก",
      confirmButtonColor: "#ef4444",
    });
    if (!result.isConfirmed) return;
    try {
      const res = await fetch(`/api/receipts/${id}`, { method: "DELETE" });
      if (res.ok) setReceipts((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      console.error("Failed to delete receipt", err);
    }
    setActionMenuId(null);
  };

  const handleBulkPayment = async (accountId: string, pDate: string) => {
    try {
      await Promise.all(
        selectedReceipts.map((id) =>
          fetch(`/api/receipts/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              status: "paid",
              paymentAccountId: accountId,
              paymentDate: pDate,
            }),
          }),
        ),
      );
      // Refresh receipts
      const res = await fetch(`/api/receipts?businessId=${businessId}`);
      if (res.ok) setReceipts(await res.json());
    } catch (err) {
      console.error("Bulk payment failed", err);
    }
    setSelectedReceipts([]);
    setShowBulkModal(false);
  };

  const handleImportReceipts = async (rows: Record<string, string>[]) => {
    const payloads: Array<{
      businessId: string;
      invoiceId: string | null;
      customerName: string;
      totalAmount: number;
      date: string;
      isPaid: boolean;
      paymentDate: string | null;
      paymentAccountId: string | null;
      note: string | null;
    }> = [];

    const invoiceMap = new Map(
      invoices.map((inv) => [inv.invoiceNo.trim().toLowerCase(), inv.id]),
    );

    const errors: string[] = [];

    rows.forEach((row, index) => {
      const rowNo = index + 2;
      const customer = (row.customerName || row["ชื่อลูกค้า"] || "").trim();
      const total = parseTemplateAmount(String(row.totalAmount || row["จำนวนเงิน"] || "0"));
      const rawDateValue = (row.date || row["วันที่ (วว/ดด/ปปปป)"] || row["วันที่"] || "").trim();
      const normalizedDate = parseTemplateDate(rawDateValue);
      const statusText = (row.status || "draft").trim().toLowerCase();
      const invoiceNo = (row.invoiceNo || "").trim();
      let rowHasError = false;

      if (!customer) {
        errors.push(`แถว ${rowNo}: ต้องระบุ customerName`);
        rowHasError = true;
      }
      if (!Number.isFinite(total) || total <= 0) {
        errors.push(`แถว ${rowNo}: totalAmount ต้องมากกว่า 0`);
        rowHasError = true;
      }
      if (!rawDateValue || !normalizedDate) {
        errors.push(`แถว ${rowNo}: date ไม่ถูกต้อง`);
        rowHasError = true;
      }

      const isPaid = ["paid", "true", "1", "ชำระแล้ว"].includes(statusText);
      const rawPaymentDate = (row.paymentDate || "").trim();
      const normalizedPaymentDate = rawPaymentDate ? parseTemplateDate(rawPaymentDate) : null;
      if (isPaid && (!rawPaymentDate || !normalizedPaymentDate)) {
        errors.push(`แถว ${rowNo}: paymentDate ไม่ถูกต้องสำหรับรายการชำระแล้ว`);
        rowHasError = true;
      }

      let invoiceId: string | null = null;
      if (invoiceNo) {
        invoiceId = invoiceMap.get(invoiceNo.toLowerCase()) ?? null;
        if (!invoiceId) {
          errors.push(`แถว ${rowNo}: ไม่พบ invoiceNo = ${invoiceNo}`);
          rowHasError = true;
        }
      }

      if (rowHasError) return;

      payloads.push({
        businessId,
        invoiceId,
        customerName: customer,
        totalAmount: total,
        date: normalizedDate || rawDateValue,
        isPaid,
        paymentDate: isPaid ? normalizedPaymentDate : null,
        paymentAccountId: null,
        note: (row.note || "").trim() || null,
      });
    });

    if (errors.length > 0) {
      throw new Error(`ไฟล์ผิดพลาด\n${errors.slice(0, 8).join("\n")}${errors.length > 8 ? "\n..." : ""}`);
    }

    const responses = await Promise.all(
      payloads.map(async (payload) => {
        const response = await fetch("/api/receipts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const err = await response.json().catch(() => ({ error: "นำเข้าข้อมูลไม่สำเร็จ" }));
          throw new Error(err.error || "นำเข้าข้อมูลไม่สำเร็จ");
        }

        return response.json() as Promise<Receipt>;
      }),
    );

    const created: Receipt[] = responses;

    setReceipts((prev) => [...created, ...prev]);

    await Swal.fire({
      icon: "success",
      title: "นำเข้าสำเร็จ",
      text: `นำเข้าใบเสร็จ ${created.length} รายการเรียบร้อย`,
    });
  };

  const filteredReceipts = receipts.filter((r) => {
    const kw = search.toLowerCase();
    return (
      (r.customerName ?? "").toLowerCase().includes(kw) ||
      (r.code ?? "").toLowerCase().includes(kw) ||
      (r.invoice?.invoiceNo ?? "").toLowerCase().includes(kw)
    );
  });

  const totalAmount = receipts.reduce((sum, r) => sum + r.totalAmount, 0);
  const totalUnpaid = receipts
    .filter((r) => r.status !== "paid")
    .reduce((sum, r) => sum + r.totalAmount, 0);

  // Helper: get account name by id
  const getAccountName = (id: string | null) => {
    if (!id) return "-";
    const acc = accounts.find((a) => a.id === id);
    return acc ? `${acc.icon} ${acc.name}` : "-";
  };

  return (
    <div className="px-6 py-4 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">ใบเสร็จรับเงิน</h1>
          <p className="text-sm text-gray-500 mt-0.5">จัดการและติดตามใบเสร็จรับเงินทั้งหมด</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowImportModal(true)}
            className="rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-2.5 font-semibold text-cyan-700 hover:bg-cyan-100 transition text-sm"
          >
            นำเข้าไฟล์
          </button>
          <button
            onClick={() => { resetForm(); setShowModal(true); }}
            className="bg-[#5A9C9C] text-white px-5 py-2.5 rounded-xl hover:bg-[#4A8C8C] active:scale-95 transition-all font-semibold shadow-sm text-sm"
          >
            + สร้างใบเสร็จ
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
        </svg>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ค้นหาลูกค้า / เลขที่เอกสาร"
          className="w-full border border-gray-200 pl-10 pr-4 py-2.5 rounded-xl text-black bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
        />
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
          <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">ยอดเงินทั้งหมด</p>
          <p className="text-xl font-bold text-gray-900 mt-1">{totalAmount.toLocaleString("th-TH")} <span className="text-sm font-normal text-gray-500">บาท</span></p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
          <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">จำนวนใบเสร็จ</p>
          <p className="text-xl font-bold text-gray-900 mt-1">{receipts.length} <span className="text-sm font-normal text-gray-500">ใบ</span></p>
        </div>
        <div className="bg-amber-50 p-5 rounded-2xl border border-amber-100">
          <p className="text-xs font-medium text-amber-500 uppercase tracking-wide">ยอดค้างรับ</p>
          <p className="text-xl font-bold text-amber-700 mt-1">{totalUnpaid.toLocaleString("th-TH")} <span className="text-sm font-normal">บาท</span></p>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-visible">
      <table className="w-full text-sm text-gray-800">
        <thead>
          <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide border-b border-gray-100">
            <th className="px-4 py-3 text-center font-semibold">
              <input
                type="checkbox"
                checked={selectedReceipts.length === receipts.length && receipts.length > 0}
                onChange={(e) =>
                  setSelectedReceipts(e.target.checked ? receipts.map((r) => r.id) : [])
                }
              />
            </th>
            <th className="px-4 py-3 text-left font-semibold">เลขที่ใบเสร็จ</th>
            <th className="px-4 py-3 text-center font-semibold">วันที่</th>
            <th className="px-4 py-3 text-center font-semibold">อ้างอิงใบแจ้งหนี้</th>
            <th className="px-4 py-3 text-left font-semibold">ลูกค้า</th>
            <th className="px-4 py-3 text-right font-semibold">ยอดเงิน</th>
            <th className="px-4 py-3 text-center font-semibold">ใบสำคัญรับ</th>
            <th className="px-4 py-3 text-center font-semibold">บัญชีรับเงิน</th>
            <th className="px-4 py-3 text-center font-semibold">สถานะ</th>
            <th className="px-4 py-3 text-center font-semibold">วันที่รับเงิน</th>
            <th className="px-4 py-3 text-center font-semibold">จัดการ</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={11} className="py-12 text-center text-gray-400">กำลังโหลด...</td>
            </tr>
          ) : (
            <>
              {filteredReceipts.map((r) => (
                <tr key={r.id} className="border-t border-gray-100 bg-white hover:bg-gray-50 transition">
                  <td className="px-4 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={selectedReceipts.includes(r.id)}
                      onChange={(e) =>
                        setSelectedReceipts(
                          e.target.checked
                            ? [...selectedReceipts, r.id]
                            : selectedReceipts.filter((id) => id !== r.id),
                        )
                      }
                    />
                  </td>
                  <td className="px-4 py-3 text-left font-medium text-gray-700">{r.code}</td>
                  <td className="px-4 py-3 text-center text-gray-500">
                    {r.date ? new Date(r.date).toLocaleDateString("th-TH") : "-"}
                  </td>
                  <td className="px-4 py-3 text-center text-gray-500">{r.invoice?.invoiceNo ?? "ไม่มี"}</td>
                  <td className="px-4 py-3 text-left font-medium text-gray-800">{r.customerName ?? "-"}</td>
                  <td className="px-4 py-3 text-right font-semibold text-gray-900">
                    {r.totalAmount.toLocaleString("th-TH", { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-4 py-3 text-center text-gray-500">{r.rvNumber ?? "-"}</td>
                  <td className="px-4 py-3 text-center text-gray-500">{getAccountName(r.paymentAccountId)}</td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`px-3 py-1 text-xs font-semibold rounded-full ${
                        r.status === "paid"
                          ? "bg-green-100 text-green-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {r.status === "paid" ? "ชำระแล้ว" : "รอรับเงิน"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center text-gray-500">
                    {r.paymentDate ? new Date(r.paymentDate).toLocaleDateString("th-TH") : "-"}
                  </td>
                  <td className="px-4 py-3 text-center relative overflow-visible">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setActionMenuId(actionMenuId === r.id ? null : r.id);
                      }}
                      className="p-1.5 bg-gray-100 rounded-lg hover:bg-gray-200 text-gray-500 transition"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                        <circle cx="12" cy="5" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="12" cy="19" r="1.5" />
                      </svg>
                    </button>
                    {actionMenuId === r.id && (
                      <div className="absolute right-0 mt-2 w-36 bg-white border border-gray-100 rounded-xl shadow-lg z-40 overflow-hidden">
                        <button
                          className="block w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 text-gray-700"
                          onClick={() => {
                            setEditReceipt(r);
                            setCustomerName(r.customerName ?? "");
                            setAmount(r.totalAmount);
                            setIsPaid(r.status === "paid");
                            setDate(r.date ? r.date.split("T")[0] : "");
                            setInvoiceId(r.invoiceId ?? "");
                            setPaymentDate(r.paymentDate ? r.paymentDate.split("T")[0] : "");
                            setPaymentAccountId(r.paymentAccountId);
                            setNote(r.note ?? "");
                            setShowModal(true);
                            setActionMenuId(null);
                          }}
                        >
                          แก้ไข
                        </button>
                        <button
                          className="block w-full text-left px-4 py-2.5 text-sm text-red-500 hover:bg-red-50"
                          onClick={() => handleDelete(r.id)}
                        >
                          ลบ
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {filteredReceipts.length === 0 && (
                <tr>
                  <td colSpan={11} className="py-14 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center">
                        <svg className="w-7 h-7 text-gray-400" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                        </svg>
                      </div>
                      <span className="text-sm text-gray-400">ยังไม่มีใบเสร็จ — กด &quot;+ สร้างใบเสร็จ&quot;</span>
                    </div>
                  </td>
                </tr>
              )}
            </>
          )}
        </tbody>
      </table>
      </div>

      {/* Bulk action */}
      {selectedReceipts.length > 0 && (
        <button
          className="bg-green-600 text-white px-5 py-2.5 rounded-xl font-semibold shadow-sm hover:bg-green-700 active:scale-95 transition-all flex items-center gap-2 text-sm"
          onClick={() => setShowBulkModal(true)}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
          </svg>
          ชำระเงินหลายใบ ({selectedReceipts.length} ใบ)
        </button>
      )}

      {/* Modal สร้าง/แก้ไขใบเสร็จ */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-md flex items-start justify-center z-50 pt-56 pb-6 px-4">
          <div className="bg-white rounded-3xl w-full max-w-lg max-h-full overflow-y-auto shadow-2xl">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b border-gray-100 px-8 py-5 flex justify-between items-center rounded-t-3xl z-10">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {editReceipt ? "แก้ไขใบเสร็จ" : "สร้างใบเสร็จ"}
                </h2>
                <p className="text-sm text-gray-500 mt-0.5">กรอกรายละเอียดใบเสร็จรับเงิน</p>
              </div>
              <button onClick={() => { setShowModal(false); resetForm(); }} className="text-gray-400 hover:text-gray-600 transition">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Content */}
            <div className="px-8 py-6 space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">วันที่</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="border border-gray-300 px-3 py-2 w-full rounded-xl text-black focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">อ้างอิงใบแจ้งหนี้</label>
                <select
                  value={invoiceId}
                  onChange={(e) => setInvoiceId(e.target.value)}
                  className="border border-gray-300 px-3 py-2 w-full rounded-xl text-black focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
                >
                  <option value="">ไม่มี</option>
                  {invoices.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.invoiceNo} | {inv.customerName} | {inv.amount.toLocaleString("th-TH")} บาท
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">ชื่อลูกค้า</label>
                <input
                  placeholder="ชื่อลูกค้า"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="border border-gray-300 px-3 py-2 w-full rounded-xl text-black focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">จำนวนเงิน (บาท)</label>
                <input
                  type="number"
                  placeholder="0.00"
                  value={amount || ""}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="border border-gray-300 px-3 py-2 w-full rounded-xl text-black focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">หมายเหตุ</label>
                <input
                  placeholder="หมายเหตุ (ถ้ามี)"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="border border-gray-300 px-3 py-2 w-full rounded-xl text-black focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
                />
              </div>

              <label className="flex items-center gap-3 text-sm font-medium text-gray-700 cursor-pointer">
                <input type="checkbox" checked={isPaid} onChange={() => setIsPaid(!isPaid)} className="w-4 h-4 rounded" />
                ติ๊กชำระเงินแล้ว
              </label>

              {isPaid && (
                <div className="space-y-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">วันที่รับเงิน</label>
                    <input
                      type="date"
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="border border-gray-300 px-3 py-2 w-full rounded-xl text-black focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">บัญชีรับเงิน</label>
                    <select
                      value={paymentAccountId ?? ""}
                      onChange={(e) => setPaymentAccountId(e.target.value || null)}
                      className="border border-gray-300 px-3 py-2 w-full rounded-xl text-black focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
                    >
                      <option value="">-- เลือกบัญชีรับเงิน --</option>
                      {accounts.length === 0 ? (
                        <option disabled>ไม่พบบัญชี — กรุณาตั้งค่าบัญชีการเงินก่อน</option>
                      ) : (
                        accounts.map((acc) => (
                          <option key={acc.id} value={acc.id}>
                            {acc.icon} {acc.name}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="sticky bottom-0 bg-white border-t border-gray-100 px-8 py-5 flex gap-3 rounded-b-3xl">
              <button
                onClick={() => { setShowModal(false); resetForm(); }}
                className="flex-1 px-6 py-3 text-gray-700 font-semibold rounded-xl border border-gray-300 hover:bg-gray-50 transition"
              >
                ยกเลิก
              </button>
              <button
                onClick={handleSubmit}
                className="flex-1 px-6 py-3 bg-[#2563EB] text-white font-semibold rounded-xl hover:bg-[#1D4ED8] transition"
              >
                บันทึกข้อมูล
              </button>
            </div>
          </div>
        </div>
      )}

      <BulkPaymentModal
        open={showBulkModal}
        onClose={() => setShowBulkModal(false)}
        selectedReceipts={selectedReceipts}
        receipts={receipts}
        accounts={accounts}
        onSave={handleBulkPayment}
      />

      <TemplateImportModal
        open={showImportModal}
        onClose={() => setShowImportModal(false)}
        title="นำเข้าใบเสร็จรับเงิน"
        subtitle="ใช้ไฟล์เทมเพลตและกรอกข้อมูลตามคอลัมน์ก่อนนำเข้า"
        requiredColumns={["customerName", "totalAmount", "date"]}
        columnAliases={{
          customerName: ["ชื่อลูกค้า"],
          totalAmount: ["จำนวนเงิน"],
          date: ["วันที่", "วันที่ (วว/ดด/ปปปป)"],
        }}
        templateFileName="receipt-import-template.xlsx"
        templateDownloadUrl="/templates/receipt-import-template.xlsx"
        templateSampleRows={[
          {
            "วันที่ (วว/ดด/ปปปป)": "31/03/2026",
            "ชื่อลูกค้า": "บริษัท เอ บี ซี จำกัด",
            "จำนวนเงิน": "15,000.00",
          },
        ]}
        onImportRows={handleImportReceipts}
      />
    </div>
  );
}