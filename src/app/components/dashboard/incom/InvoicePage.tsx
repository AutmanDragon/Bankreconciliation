"use client";

import { useState, useEffect } from "react";
import Swal from 'sweetalert2';

type Invoice = {
    id: string;
    invoiceNo: string;
    businessId: string;
    customerName: string;
    description: string;
    amount: number;
    status: "paid" | "unpaid";
    issueDate: string;
    dueDate?: string;
    note?: string;
    paidDate?: string;
    paymentMethod?: "cash" | "bank" | "ewallet";
    reference?: string;
};

export default function InvoicePage({ businessId }: { businessId: string }) {
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState({
        customer: "",
        description: "",
        amount: "",
        issueDate: "",
        dueDate: "",
        note: "",
    });
    const [filter, setFilter] = useState<"all" | "overdue">("all");
    const [search, setSearch] = useState("");

    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!businessId) return;
        async function fetchInvoices() {
            setLoading(true);
            try {
                const res = await fetch(`/api/invoices?businessId=${businessId}`);
                if (res.ok) {
                    const data = await res.json();
                    setInvoices(data);
                }
            } catch (error) {
                console.error("Failed to fetch invoices", error);
            } finally {
                setLoading(false);
            }
        }
        fetchInvoices();
    }, [businessId]);
    const [payModal, setPayModal] = useState<null | string>(null);
    const [actionMenuId, setActionMenuId] = useState<string | null>(null);
    const [editInvoice, setEditInvoice] = useState<any | null>(null);
    const [showModal, setShowModal] = useState(false);
    const [paymentData, setPaymentData] = useState({
        date: "",
        method: "bank" as "cash" | "bank" | "ewallet",
        note: "",
    });
    const markAsPaid = (id: string) => {
        setInvoices((prev) =>
            prev.map((inv) =>
                inv.id === id
                    ? {
                        ...inv,
                        status: "paid",
                        paidDate: new Date().toISOString(),
                        paymentMethod: "bank", // fix ไปก่อน
                    }
                    : inv,
            ),
        );
    };

    const filteredInvoices = invoices.filter((inv) => {
        const today = new Date();
        const due = inv.dueDate ? new Date(inv.dueDate) : null;

        const isOverdue =
            inv.status !== "paid" && due ? due < today : false;

        const matchStatus =
            filter === "all" ? true : filter === "overdue" ? isOverdue : true;

        const matchSearch = inv.customerName
            .toLowerCase()
            .includes(search.toLowerCase());

        return matchStatus && matchSearch;
    });
    const total = invoices.reduce((sum, i) => sum + i.amount, 0);

    const paidTotal = invoices
        .filter((i) => i.status === "paid")
        .reduce((sum, i) => sum + i.amount, 0);

    const unpaidTotal = invoices
        .filter((i) => i.status === "unpaid")
        .reduce((sum, i) => sum + i.amount, 0);
    const confirmPayment = async () => {
        if (!payModal) return;

        try {
            const res = await fetch(`/api/invoices/${payModal}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    status: "paid",
                    paidDate: paymentData.date ? new Date(paymentData.date).toISOString() : new Date().toISOString(),
                    paymentMethod: paymentData.method,
                }),
            });

            if (res.ok) {
                const updated = await res.json();
                setInvoices((prev) =>
                    prev.map((inv) => (inv.id === payModal ? updated : inv)),
                );
            }
        } catch (error) {
            console.error("Failed to confirm payment", error);
        }

        setPayModal(null);
    };
    return (
        <div className="space-y-6 px-6 py-4">
            {/* Header */}
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">ใบแจ้งหนี้</h1>
                    <p className="text-sm text-gray-500 mt-0.5">จัดการและติดตามใบแจ้งหนี้ทั้งหมด</p>
                </div>

                <button
                    onClick={() => {
                        const today = new Date();
                        const due = new Date();
                        due.setDate(today.getDate() + 7);

                        setOpen(true);
                        setForm({
                            customer: "",
                            description: "",
                            amount: "",
                            issueDate: today.toISOString().split("T")[0],
                            dueDate: due.toISOString().split("T")[0],
                            note: "",
                        });
                    }}
                    className="bg-[#5A9C9C] text-white px-5 py-2.5 rounded-xl font-medium hover:bg-[#4A8C8C] active:scale-95 transition-all shadow-sm"
                >
                    + สร้าง
                </button>
            </div>

            {/* Search */}
            <div className="relative">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
                </svg>
                <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="ค้นหาลูกค้า..."
                    className="w-full border border-gray-200 pl-10 pr-4 py-2.5 rounded-xl text-black bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
                />
            </div>
            {/* Summary */}
            <div className="grid grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                    <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">รายได้ทั้งหมด</p>
                    <p className="text-xl font-bold text-gray-900 mt-1">
                        {total.toLocaleString("th-TH")} <span className="text-sm font-normal text-gray-500">บาท</span>
                    </p>
                </div>

                <div className="bg-green-50 p-5 rounded-2xl hidden border border-green-100">
                    <p className="text-xs font-medium text-green-500 uppercase tracking-wide">ยอดรับเงิน</p>
                    <p className="text-xl font-bold text-green-700 mt-1">
                        {paidTotal.toLocaleString("th-TH")} <span className="text-sm font-normal">บาท</span>
                    </p>
                </div>

                <div className="bg-amber-50 p-5 rounded-2xl border border-amber-100">
                    <p className="text-xs font-medium text-amber-500 uppercase tracking-wide">ค้างชำระ</p>
                    <p className="text-xl font-bold text-amber-700 mt-1">
                        {unpaidTotal.toLocaleString("th-TH")} <span className="text-sm font-normal">บาท</span>
                    </p>
                </div>
            </div>

            <div className="flex gap-2">
            <button
                onClick={() => setFilter("all")}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${filter === "all" ? "bg-gray-800 text-white shadow-sm" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
            >
                ทั้งหมด ({invoices.length})
            </button>

            <button
                onClick={() => setFilter("overdue")}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${filter === "overdue"
                    ? "bg-red-600 text-white shadow-sm"
                    : "bg-red-50 text-red-600 hover:bg-red-100"
                    }`}
            >
                เกินกำหนดชำระ (
                {invoices.filter((inv) => {
                    const today = new Date();
                    const due = inv.dueDate ? new Date(inv.dueDate) : null;
                    return inv.status !== "paid" && due ? due < today : false;
                }).length}
                )
            </button>
            </div>

            {/* Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <table className="w-full text-sm text-gray-800 border-separate border-spacing-y-0">
                <thead>
                    <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
                        <th className="px-4 py-3 text-left font-semibold">เลขที่เอกสาร</th>
                        <th className="px-4 py-3 text-center font-semibold">วันที่</th>
                        <th className="px-4 py-3 text-left font-semibold">รายการ</th>
                        <th className="px-4 py-3 text-center font-semibold">ครบกำหนด</th>
                        <th className="px-4 py-3 text-left font-semibold">ลูกค้า</th>
                        <th className="px-4 py-3 text-right font-semibold">จำนวนเงิน</th>
                        <th className="px-4 py-3 text-center font-semibold">วันที่รับเงิน</th>
                        <th className="px-4 py-3 text-center font-semibold">จัดการ</th>
                    </tr>
                </thead>

                <tbody>
                    {filteredInvoices.map((inv) => {
                        const isOverdue =
                            inv.status !== "paid" &&
                            inv.dueDate &&
                            new Date(inv.dueDate) < new Date();

                        return (
                            <tr
                                key={inv.id}
                                className={`border-t border-gray-100 ${
                                    isOverdue ? "bg-orange-50 hover:bg-orange-100" : "bg-white hover:bg-gray-50"
                                } transition cursor-pointer`}
                            >
                                <td className="px-4 py-3 text-left font-medium text-gray-700">{inv.invoiceNo}</td>

                            <td className="px-4 py-3 text-center text-gray-500">
                                {new Date(inv.issueDate).toLocaleDateString("th-TH")}
                            </td>

                            <td className="px-4 py-3 text-left text-gray-600">{inv.description || "-"}</td>

                            <td className="px-4 py-3 text-center">
                                {inv.dueDate ? (
                                    <span className={isOverdue ? "text-red-600 font-medium" : "text-gray-500"}>
                                        {new Date(inv.dueDate).toLocaleDateString("th-TH")}
                                    </span>
                                ) : "-"}
                            </td>

                            <td className="px-4 py-3 text-left font-medium text-gray-800">{inv.customerName}</td>

                            <td className="px-4 py-3 text-right font-semibold text-gray-900">
                                {inv.amount.toLocaleString("th-TH", {
                                    minimumFractionDigits: 2,
                                })}
                            </td>

                            <td className="px-4 py-3 text-center text-gray-500">
                                {inv.paidDate
                                    ? new Date(inv.paidDate).toLocaleDateString("th-TH")
                                    : "-"}
                            </td>

                            {/* ปุ่มจัดการ */}
                            <td className="p-4 text-center relative">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setActionMenuId(actionMenuId === inv.id ? null : inv.id);
                                    }}
                                    className="p-1.5 bg-gray-100 rounded-lg hover:bg-gray-200 text-gray-500 transition"
                                >
                                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                                        <circle cx="12" cy="5" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="12" cy="19" r="1.5" />
                                    </svg>
                                </button>

                                {actionMenuId === inv.id && (
                                    <div className="absolute right-0 mt-2 w-36 bg-white border border-gray-100 rounded-xl shadow-lg z-10 overflow-hidden">
                                        <button
                                            className="block w-full text-left px-3 py-2 hover:bg-gray-100"
                                            onClick={() => {
                                                setEditInvoice(inv);
                                                setForm({
                                                    customer: inv.customerName,
                                                    description: inv.description,
                                                    amount: String(inv.amount),
                                                    issueDate: inv.issueDate.split("T")[0],
                                                    dueDate: inv.dueDate ? inv.dueDate.split("T")[0] : "",
                                                    note: inv.note || "",
                                                });
                                                setOpen(true);
                                                setActionMenuId(null); // ปิดเมนู
                                            }}
                                        >
                                            แก้ไข
                                        </button>
                                        <button
                                            className="block w-full text-left px-3 py-2 text-red-500 hover:bg-red-50"
                                            onClick={async () => {
                                                const result = await Swal.fire({
                                                    title: 'ลบรายการนี้?',
                                                    text: 'คุณแน่ใจหรือไม่ที่จะลบใบแจ้งหนี้นี้',
                                                    icon: 'warning',
                                                    showCancelButton: true,
                                                    confirmButtonText: 'ลบ',
                                                    cancelButtonText: 'ยกเลิก',
                                                    confirmButtonColor: '#dc2626',
                                                    cancelButtonColor: '#6b7280',
                                                });
                                                if (!result.isConfirmed) return;

                                                try {
                                                    const res = await fetch(`/api/invoices/${inv.id}`, { method: "DELETE" });
                                                    if (res.ok) {
                                                        const updated = invoices.filter((item) => item.id !== inv.id);
                                                        setInvoices(updated);
                                                        Swal.fire({
                                                            title: 'ลบสำเร็จ',
                                                            icon: 'success',
                                                            timer: 1500,
                                                            showConfirmButton: false
                                                        });
                                                    }
                                                } catch (error) {
                                                    console.error("Failed to delete invoice", error);
                                                    Swal.fire({
                                                        title: 'เกิดข้อผิดพลาด',
                                                        text: 'ไม่สามารถลบใบแจ้งหนี้ได้',
                                                        icon: 'error'
                                                    });
                                                }
                                            }}
                                        >
                                            ลบ
                                        </button>
                                    </div>
                                )}
                            </td>
                        </tr>
                        );
                    })}

                    {filteredInvoices.length === 0 && (
                        <tr>
                            <td colSpan={8} className="text-center py-12 text-gray-400">
                                <div className="flex flex-col items-center gap-3">
                                    <div className="w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center">
                                        <svg className="w-7 h-7 text-gray-400" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                                        </svg>
                                    </div>
                                    <span className="text-sm text-gray-400">ไม่มีข้อมูลใบแจ้งหนี้</span>
                                </div>
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
            </div>
            {/* ✅ วางตรงนี้ */}
            {open && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-md flex items-start justify-center z-50 pt-56 pb-6 px-4">
                    <div className="bg-white rounded-3xl w-full max-w-2xl max-h-full overflow-y-auto shadow-2xl animate-in fade-in zoom-in-95">
                        {/* Header */}
                        <div className="sticky top-0 bg-white border-b border-gray-100 px-8 py-5 flex justify-between items-center rounded-t-3xl z-10">
                            <div>
                                <h2 className="text-xl font-bold text-gray-900">
                                    {editInvoice ? "แก้ไขใบแจ้งหนี้" : "สร้างใบแจ้งหนี้"}
                                </h2>
                                <p className="text-sm text-gray-500 mt-0.5">กรอกรายละเอียดใบแจ้งหนี้</p>
                            </div>
                            <button
                                onClick={() => {
                                    setOpen(false);
                                    setForm({
                                        customer: "",
                                        description: "",
                                        amount: "",
                                        issueDate: "",
                                        dueDate: "",
                                        note: "",
                                    });
                                    setEditInvoice(null);
                                }}
                                className="text-gray-400 hover:text-gray-600 transition text-2xl"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Content */}
                        <div className="px-8 py-6 space-y-5">
                            {/* Row 1: วันที่ออกเอกสาร & จำนวนเงิน */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        วันที่ออกเอกสาร
                                    </label>
                                    <input
                                        type="date"
                                        value={form.issueDate}
                                        onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
                                        className="w-full border border-gray-300 px-3 py-2 rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        จำนวนเงิน (บาท)
                                    </label>
                                    <input
                                        type="number"
                                        placeholder="0.00"
                                        value={form.amount}
                                        onChange={(e) => setForm({ ...form, amount: e.target.value })}
                                        className="w-full border border-gray-300 px-3 py-2 rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
                                    />
                                </div>
                            </div>

                            {/* Row 2: ชื่อลูกค้า */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    ชื่อลูกค้า
                                </label>
                                <input
                                    placeholder="ระบุชื่อลูกค้า"
                                    value={form.customer}
                                    onChange={(e) => setForm({ ...form, customer: e.target.value })}
                                    className="w-full border border-gray-300 px-3 py-2 rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
                                />
                            </div>

                            {/* Row 3: วันครบกำหนด */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    วันที่ครบกำหนด
                                </label>
                                <input
                                    type="date"
                                    value={form.dueDate}
                                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                                    className="w-full border border-gray-300 px-3 py-2 rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
                                />
                            </div>

                            {/* Row 4: รายการสินค้า/บริการ */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    รายการสินค้า/บริการ
                                </label>
                                <input
                                    placeholder="รายการสินค้า/บริการ"
                                    value={form.description}
                                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                                    className="w-full border border-gray-300 px-3 py-2 rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
                                />
                            </div>

                            {/* Row 5: หมายเหตุ */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    หมายเหตุ
                                </label>
                                <textarea
                                    placeholder="หมายเหตุ"
                                    value={form.note}
                                    onChange={(e) => setForm({ ...form, note: e.target.value })}
                                    className="w-full border border-gray-300 px-3 py-2 rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition resize-none"
                                    rows={3}
                                />
                            </div>
                        </div>

                        {/* Action Buttons - Sticky Footer */}
                        <div className="sticky bottom-0 bg-white border-t border-gray-100 px-8 py-5 flex justify-between gap-3 rounded-b-3xl">
                            <button
                                onClick={() => {
                                    setOpen(false);
                                    setForm({
                                        customer: "",
                                        description: "",
                                        amount: "",
                                        issueDate: "",
                                        dueDate: "",
                                        note: "",
                                    });
                                    setEditInvoice(null);
                                }}
                                className="flex-1 px-6 py-3 text-gray-700 font-semibold rounded-xl border border-gray-300 hover:bg-gray-50 transition"
                            >
                                ยกเลิก
                            </button>

                            <button
                                disabled={!form.customer || !form.amount}
                                onClick={async () => {
                                    if (!form.customer || !form.amount) return;

                                    if (editInvoice) {
                                        // === แก้ไข invoice เดิม ===
                                        try {
                                            const payload = {
                                                customerName: form.customer,
                                                description: form.description,
                                                amount: Number(form.amount),
                                                issueDate: form.issueDate,
                                                dueDate: form.dueDate || undefined,
                                                note: form.note || undefined,
                                            };
                                            const res = await fetch(`/api/invoices/${editInvoice.id}`, {
                                                method: "PUT",
                                                headers: { "Content-Type": "application/json" },
                                                body: JSON.stringify(payload),
                                            });

                                            if (res.ok) {
                                                const updatedInvoice = await res.json();
                                                setInvoices((prev) =>
                                                    prev.map((inv) =>
                                                        inv.id === editInvoice.id ? updatedInvoice : inv
                                                    ),
                                                );
                                                Swal.fire({
                                                    title: 'แก้ไขใบแจ้งหนี้สำเร็จ',
                                                    icon: 'success',
                                                    timer: 1500,
                                                    showConfirmButton: false
                                                });
                                            }
                                        } catch (error) {
                                            console.error("Failed to update invoice", error);
                                            Swal.fire({
                                                title: 'เกิดข้อผิดพลาด',
                                                text: 'ไม่สามารถแก้ไขใบแจ้งหนี้ได้',
                                                icon: 'error'
                                            });
                                        }
                                    } else {
                                        // === สร้าง invoice ใหม่ ===
                                        try {
                                            const payload = {
                                                businessId,
                                                customerName: form.customer,
                                                description: form.description,
                                                amount: Number(form.amount),
                                                issueDate: form.issueDate || new Date().toISOString(),
                                                dueDate: form.dueDate || undefined,
                                                note: form.note || undefined,
                                            };
                                            const res = await fetch(`/api/invoices`, {
                                                method: "POST",
                                                headers: { "Content-Type": "application/json" },
                                                body: JSON.stringify(payload),
                                            });

                                            if (res.ok) {
                                                const newInvoice = await res.json();
                                                setInvoices([newInvoice, ...invoices]);
                                                Swal.fire({
                                                    title: 'สร้างใบแจ้งหนี้สำเร็จ',
                                                    icon: 'success',
                                                    timer: 1500,
                                                    showConfirmButton: false
                                                });
                                            }
                                        } catch (error) {
                                            console.error("Failed to create invoice", error);
                                            Swal.fire({
                                                title: 'เกิดข้อผิดพลาด',
                                                text: 'ไม่สามารถสร้างใบแจ้งหนี้ได้',
                                                icon: 'error'
                                            });
                                        }
                                    }

                                    // ปิด modal และรีเซ็ตฟอร์ม
                                    setForm({
                                        customer: "",
                                        description: "",
                                        amount: "",
                                        issueDate: "",
                                        dueDate: "",
                                        note: "",
                                    });
                                    setOpen(false);
                                    setEditInvoice(null);
                                }}
                                className="flex-1 px-6 py-3 bg-[#2563EB] text-white font-semibold rounded-xl hover:bg-[#1D4ED8] disabled:opacity-50 disabled:cursor-not-allowed transition"
                            >
                                {editInvoice ? "บันทึกการแก้ไข" : "บันทึกข้อมูล"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {payModal && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
                    <div className="bg-white p-6 rounded-xl w-[400px] space-y-4">
                        <h2 className="text-lg font-semibold">รับเงินจากลูกค้า</h2>

                        {/* วันที่ */}
                        <input
                            type="date"
                            value={paymentData.date}
                            onChange={(e) =>
                                setPaymentData({ ...paymentData, date: e.target.value })
                            }
                            className="w-full border p-2 rounded"
                        />

                        {/* ช่องทาง */}
                        <select
                            value={paymentData.method}
                            onChange={(e) =>
                                setPaymentData({
                                    ...paymentData,
                                    method: e.target.value as "cash" | "bank" | "ewallet",
                                })
                            }
                            className="w-full border p-2 rounded"
                        >
                            <option value="bank">โอนธนาคาร</option>
                            <option value="cash">เงินสด</option>
                            <option value="ewallet">e-Wallet</option>
                        </select>

                        {/* note */}
                        <input
                            placeholder="หมายเหตุ"
                            value={paymentData.note}
                            onChange={(e) =>
                                setPaymentData({ ...paymentData, note: e.target.value })
                            }
                            className="w-full border p-2 rounded"
                        />

                        <div className="flex justify-end gap-2">
                            <button
                                onClick={() => setPayModal(null)}
                                className="text-gray-500"
                            >
                                ยกเลิก
                            </button>

                            <button
                                onClick={confirmPayment}
                                className="bg-green-600 text-white px-4 py-2 rounded"
                            >
                                บันทึก
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}