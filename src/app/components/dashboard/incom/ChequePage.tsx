import { useEffect, useState } from "react";
import Swal from "sweetalert2";

type FinancialAccount = {
  id: string;
  name: string;
  icon?: string;
  type?: string;
};

export default function ChequePage({ businessId }: { businessId: string }) {
  // Types
  type Cheque = {
    id: string;
    payDate: string;
    payee: string;
    amount: number;
    bankName: string;
    chequeNumber: string;
    branchNumber: string;
    accountNumber: string;
    status: "pending" | "cleared";
    receivedDate?: string | null;
    receiveAccountId?: string | null;
    receiptNumber?: string | null;
  };

  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);

  const [cheques, setCheques] = useState<Cheque[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [actionMenuId, setActionMenuId] = useState<string | null>(null);
  const [actionMenuPosition, setActionMenuPosition] = useState<{
    top: number;
    left: number;
  } | null>(null);

  useEffect(() => {
    if (!businessId) {
      setAccounts([]);
      return;
    }

    async function fetchAccounts() {
      try {
        const res = await fetch(
          `/api/financial-accounts?businessId=${businessId}`,
        );
        if (!res.ok) return;
        const data = await res.json();
        setAccounts(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Failed to fetch financial accounts", error);
        setAccounts([]);
      }
    }

    fetchAccounts();
  }, [businessId]);

  const normalizeDate = (value?: string | null) => {
    if (!value) return null;
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    return d.toISOString().split("T")[0];
  };

  useEffect(() => {
    if (!businessId) {
      setCheques([]);
      return;
    }

    async function fetchCheques() {
      setLoading(true);
      try {
        const res = await fetch(`/api/cheques?businessId=${businessId}`);
        if (!res.ok) return;

        const data = await res.json();
        const mapped: Cheque[] = Array.isArray(data)
          ? data.map((item) => ({
              id: item.id,
              payDate: normalizeDate(item.payDate) || "",
              payee: item.payee,
              amount: Number(item.amount),
              bankName: item.bankName,
              chequeNumber: item.chequeNumber,
              branchNumber: item.branchNumber,
              accountNumber: item.accountNumber,
              status: item.status === "cleared" ? "cleared" : "pending",
              receivedDate: normalizeDate(item.receivedDate),
              receiveAccountId: item.receiveAccountId || null,
              receiptNumber: item.receiptNumber || null,
            }))
          : [];

        setCheques(mapped);
      } catch (error) {
        console.error("Failed to fetch cheques", error);
      } finally {
        setLoading(false);
      }
    }

    fetchCheques();
  }, [businessId]);

  useEffect(() => {
    const handleOutsideClick = () => {
      setActionMenuId(null);
      setActionMenuPosition(null);
    };
    window.addEventListener("click", handleOutsideClick);
    return () => window.removeEventListener("click", handleOutsideClick);
  }, []);

  const [form, setForm] = useState({
    payDate: "",
    payee: "",
    amount: "",
    bankName: "",
    chequeNumber: "",
    branchNumber: "",
    accountNumber: "",
    isCleared: false,
    receivedDate: "",
    receiveAccountId: "",
  });

  const bankOptions = ["กรุงไทย", "กสิกร", "กรุงศรี", "ไทยพาณิชย์"];

  // SAVE / UPDATE
  const handleSave = async () => {
    if (!form.payDate || !form.payee || !form.amount) {
      await Swal.fire({
        icon: "warning",
        title: "กรอกข้อมูลให้ครบ",
        confirmButtonText: "ตกลง",
      });
      return;
    }

    if (!form.bankName) {
      await Swal.fire({
        icon: "warning",
        title: "กรุณาเลือกธนาคาร",
        confirmButtonText: "ตกลง",
      });
      return;
    }

    if (form.isCleared && (!form.receivedDate || !form.receiveAccountId)) {
      await Swal.fire({
        icon: "warning",
        title: "กรอกข้อมูลการรับเงินให้ครบ",
        confirmButtonText: "ตกลง",
      });
      return;
    }

    const status = form.isCleared ? "cleared" : "pending";

    const payload = {
      businessId,
      payDate: form.payDate,
      payee: form.payee,
      amount: Number(form.amount),
      bankName: form.bankName,
      chequeNumber: form.chequeNumber,
      branchNumber: form.branchNumber,
      accountNumber: form.accountNumber,
      status,
      receivedDate: status === "cleared" ? form.receivedDate : null,
      receiveAccountId: status === "cleared" ? form.receiveAccountId : null,
    };

    try {
      if (editId) {
        const res = await fetch(`/api/cheques/${editId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          const updated = await res.json();
          setCheques((prev) =>
            prev.map((c) =>
              c.id === editId
                ? {
                    ...c,
                    id: updated.id,
                    payDate: normalizeDate(updated.payDate) || "",
                    payee: updated.payee,
                    amount: Number(updated.amount),
                    bankName: updated.bankName,
                    chequeNumber: updated.chequeNumber,
                    branchNumber: updated.branchNumber,
                    accountNumber: updated.accountNumber,
                    status:
                      updated.status === "cleared" ? "cleared" : "pending",
                    receivedDate: normalizeDate(updated.receivedDate),
                    receiveAccountId: updated.receiveAccountId || null,
                    receiptNumber: updated.receiptNumber || null,
                  }
                : c,
            ),
          );
        }
      } else {
        const res = await fetch("/api/cheques", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          const created = await res.json();
          setCheques((prev) => [
            {
              id: created.id,
              payDate: normalizeDate(created.payDate) || "",
              payee: created.payee,
              amount: Number(created.amount),
              bankName: created.bankName,
              chequeNumber: created.chequeNumber,
              branchNumber: created.branchNumber,
              accountNumber: created.accountNumber,
              status: created.status === "cleared" ? "cleared" : "pending",
              receivedDate: normalizeDate(created.receivedDate),
              receiveAccountId: created.receiveAccountId || null,
              receiptNumber: created.receiptNumber || null,
            },
            ...prev,
          ]);
        }
      }
    } catch (error) {
      console.error("Failed to save cheque", error);
      await Swal.fire({
        icon: "error",
        title: "บันทึกรายการไม่สำเร็จ",
        confirmButtonText: "ตกลง",
      });
      return;
    }

    resetForm();
  };
  const resetForm = () => {
    setForm({
      payDate: "",
      payee: "",
      amount: "",
      bankName: "",
      chequeNumber: "",
      branchNumber: "",
      accountNumber: "",

      // เพิ่ม 3 field ใหม่
      isCleared: false,
      receivedDate: "",
      receiveAccountId: "",
    });
    setEditId(null);
    setShowForm(false);
  };

  // EDIT
  const handleEdit = (c: Cheque) => {
    setForm({
      payDate: c.payDate,
      payee: c.payee,
      amount: String(c.amount),
      bankName: c.bankName,
      chequeNumber: c.chequeNumber,
      branchNumber: c.branchNumber,
      accountNumber: c.accountNumber,
      isCleared: c.status === "cleared",
      receivedDate: c.receivedDate || "",
      receiveAccountId: c.receiveAccountId || "",
    });
    setEditId(c.id);
    setShowForm(true);
  };

  // DELETE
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
      const res = await fetch(`/api/cheques/${id}`, { method: "DELETE" });
      if (res.ok) {
        setCheques((prev) => prev.filter((c) => c.id !== id));
      }
    } catch (error) {
      console.error("Failed to delete cheque", error);
    }
  };

  // CHANGE STATUS
  const toggleStatus = async (cheque: Cheque) => {
    const nextStatus = cheque.status === "pending" ? "cleared" : "pending";

    if (
      nextStatus === "cleared" &&
      (!cheque.receivedDate || !cheque.receiveAccountId)
    ) {
      await Swal.fire({
        icon: "info",
        title: "กรุณาแก้ไขรายการก่อน",
        text: "ระบุวันที่รับเงินและบัญชีรับเงินก่อนเปลี่ยนเป็นเช็คผ่านแล้ว",
        confirmButtonText: "ตกลง",
      });
      return;
    }

    try {
      const res = await fetch(`/api/cheques/${cheque.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!res.ok) return;

      const updated = await res.json();
      setCheques((prev) =>
        prev.map((c) =>
          c.id === cheque.id
            ? {
                ...c,
                status: updated.status === "cleared" ? "cleared" : "pending",
                receivedDate: normalizeDate(updated.receivedDate),
                receiveAccountId: updated.receiveAccountId || null,
                receiptNumber: updated.receiptNumber || null,
              }
            : c,
        ),
      );
    } catch (error) {
      console.error("Failed to update cheque status", error);
    }
  };

  // FILTER
  const filtered = cheques.filter((c) =>
    c.chequeNumber.toLowerCase().includes(search.toLowerCase()),
  );

  // SUMMARY
  const total = cheques.reduce((sum, c) => sum + c.amount, 0);
  const pending = cheques
    .filter((c) => c.status === "pending")
    .reduce((sum, c) => sum + c.amount, 0);
  const cleared = cheques
    .filter((c) => c.status === "cleared")
    .reduce((sum, c) => sum + c.amount, 0);

  const activeCheque = actionMenuId
    ? cheques.find((c) => c.id === actionMenuId) || null
    : null;

  return (
    <div className="px-6 py-4 space-y-6 text-black">
      {/* HEADER */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">เช็ครับ</h1>
          <p className="text-sm text-gray-500 mt-0.5">จัดการและติดตามเช็ครับทั้งหมด</p>
        </div>

        <div className="flex gap-3">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
            </svg>
            <input
              placeholder="ค้นหาเลขที่เช็ค..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="border border-gray-200 pl-10 pr-4 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] w-64 bg-white shadow-sm text-black transition"
            />
          </div>
          <button
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="bg-[#5A9C9C] text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-[#4A8C8C] active:scale-95 transition-all shadow-sm flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            สร้างเช็ครับ
          </button>
        </div>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
          <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">ยอดรวม</p>
          <p className="text-xl font-bold text-gray-900 mt-1">{total.toLocaleString()} <span className="text-sm font-normal text-gray-500">บาท</span></p>
        </div>
        <div className="bg-amber-50 p-5 rounded-2xl border border-amber-100">
          <p className="text-xs font-medium text-amber-500 uppercase tracking-wide">ยังไม่ขึ้นเงิน</p>
          <p className="text-xl font-bold text-amber-700 mt-1">{pending.toLocaleString()} <span className="text-sm font-normal">บาท</span></p>
        </div>
        <div className="bg-green-50 p-5 rounded-2xl border border-green-100">
          <p className="text-xs font-medium text-green-500 uppercase tracking-wide">ขึ้นเงินแล้ว</p>
          <p className="text-xl font-bold text-green-700 mt-1">{cleared.toLocaleString()} <span className="text-sm font-normal">บาท</span></p>
        </div>
      </div>

      {/* FORM */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-md flex items-start justify-center z-50 pt-56 pb-6 px-4">
          <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-full">
            {/* HEADER */}
            <div className="sticky top-0 bg-white border-b border-gray-100 px-8 py-5 flex justify-between items-center rounded-t-3xl z-10">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {editId ? "แก้ไขเช็ครับ" : "สร้างเช็ครับใหม่"}
                </h2>
                <p className="text-sm text-gray-500 mt-0.5">กรอกรายละเอียดเช็คและสถานะ</p>
              </div>
              <button
                onClick={resetForm}
                className="text-gray-400 hover:text-gray-600 transition"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* BODY */}
            <div className="px-8 py-6 space-y-5 overflow-y-auto flex-1">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">วันที่จ่ายเช็ค</label>
                <input
                  type="date"
                  value={form.payDate}
                  onChange={(e) =>
                    setForm({ ...form, payDate: e.target.value })
                  }
                  className="border border-gray-300 px-3 py-2 w-full rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">ผู้รับเงิน</label>
                <input
                  placeholder="เช่น บริษัท ABC จำกัด"
                  value={form.payee}
                  onChange={(e) => setForm({ ...form, payee: e.target.value })}
                  className="border border-gray-300 px-3 py-2 w-full rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">จำนวนเงิน (บาท)</label>
                <input
                  type="number"
                  placeholder="0.00"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  className="border border-gray-300 px-3 py-2 w-full rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
                />
              </div>

              {/* dropdown ธนาคาร */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">ธนาคาร</label>
                <select
                  value={form.bankName}
                  onChange={(e) =>
                    setForm({ ...form, bankName: e.target.value })
                  }
                  className="border border-gray-300 px-3 py-2 w-full rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
                >
                  <option value="">-- เลือกธนาคาร --</option>
                  {bankOptions.map((bank) => (
                    <option key={bank} value={bank}>
                      {bank}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">เลขที่เช็ค</label>
                  <input
                    placeholder="เช่น 123456"
                    value={form.chequeNumber}
                    onChange={(e) =>
                      setForm({ ...form, chequeNumber: e.target.value })
                    }
                    className="border border-gray-300 px-3 py-2 w-full rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">เลขที่สาขา</label>
                  <input
                    placeholder="เช่น 001"
                    value={form.branchNumber}
                    onChange={(e) =>
                      setForm({ ...form, branchNumber: e.target.value })
                    }
                    className="border border-gray-300 px-3 py-2 w-full rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">เลขที่บัญชี</label>
                <input
                  placeholder="เช่น 123456789"
                  value={form.accountNumber}
                  onChange={(e) =>
                    setForm({ ...form, accountNumber: e.target.value })
                  }
                  className="border border-gray-300 px-3 py-2 w-full rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
                />
              </div>

              {/* Separator */}
              <div className="border-t border-gray-100 pt-1"></div>

              {/* ✅ checkbox */}
              <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100 transition border border-gray-200">
                <input
                  type="checkbox"
                  checked={form.isCleared}
                  onChange={(e) =>
                    setForm({ ...form, isCleared: e.target.checked })
                  }
                  className="w-4 h-4 rounded border-gray-300"
                />
                <span className="font-medium text-gray-700">เช็คผ่านแล้ว</span>
              </label>

              {/* ✅ ถ้าติ๊กแล้ว ค่อยโชว์ */}
              {form.isCleared && (
                <div className="space-y-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">วันที่รับเงิน</label>
                    <input
                      type="date"
                      value={form.receivedDate}
                      onChange={(e) =>
                        setForm({ ...form, receivedDate: e.target.value })
                      }
                      className="border border-gray-300 px-3 py-2 w-full rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
                    />
                  </div>

                  {/* dropdown ช่องทางรับเงิน */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">บัญชีรับเงิน</label>
                    <select
                      value={form.receiveAccountId}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          receiveAccountId: e.target.value,
                        })
                      }
                      className="border border-gray-300 px-3 py-2 w-full rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] transition"
                    >
                      <option value="">-- เลือกบัญชีรับเงิน --</option>
                      {accounts.length === 0 ? (
                        <option disabled>ไม่พบบัญชีการเงิน</option>
                      ) : (
                        accounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.icon ? `${a.icon} ` : ""}
                            {a.name}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* FOOTER */}
            <div className="sticky bottom-0 bg-white border-t border-gray-100 px-8 py-5 flex gap-3 rounded-b-3xl">
              <button
                onClick={resetForm}
                className="flex-1 px-6 py-3 text-gray-700 font-semibold rounded-xl border border-gray-300 hover:bg-gray-50 transition"
              >
                ยกเลิก
              </button>
              <button
                onClick={handleSave}
                className="flex-1 px-6 py-3 bg-[#2563EB] text-white font-semibold rounded-xl hover:bg-[#1D4ED8] transition"
              >
                บันทึกข้อมูล
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TABLE */}
      <div className="bg-white rounded-2xl shadow-sm overflow-visible border border-gray-100">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide border-b border-gray-100">
                <th className="px-6 py-3 text-left font-semibold">วันที่</th>
                <th className="px-6 py-3 text-left font-semibold">ผู้รับ</th>
                <th className="px-6 py-3 text-right font-semibold">จำนวนเงิน</th>
                <th className="px-6 py-3 text-left font-semibold">เลขที่เช็ค</th>
                <th className="px-6 py-3 text-left font-semibold">วันที่รับเงิน</th>
                <th className="px-6 py-3 text-left font-semibold">ใบสำคัญรับ</th>
                <th className="px-6 py-3 text-center font-semibold">สถานะ</th>
                <th className="px-6 py-3 text-center font-semibold">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading && (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-gray-400">
                    กำลังโหลดข้อมูล...
                  </td>
                </tr>
              )}

              {!loading &&
                filtered.map((c) => (
                  <tr
                    key={c.id}
                    className={`hover:bg-gray-50 transition ${actionMenuId === c.id ? "relative z-20 bg-gray-50" : ""}`}
                  >
                    <td className="px-6 py-4 text-sm text-gray-700 font-medium">
                      {c.payDate}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      {c.payee}
                    </td>
                    <td className="px-6 py-4 text-sm text-right font-semibold text-gray-900">
                      {c.amount.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {c.chequeNumber}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {c.receivedDate || "—"}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {c.receiptNumber ? (
                        <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded-lg text-xs font-semibold">
                          {c.receiptNumber}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => toggleStatus(c)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                          c.status === "pending"
                            ? "bg-amber-100 text-amber-700 hover:bg-amber-200"
                            : "bg-green-100 text-green-700 hover:bg-green-200"
                        }`}
                      >
                        {c.status === "pending"
                          ? "ยังไม่ขึ้นเงิน"
                          : "ขึ้นเงินแล้ว"}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-center relative overflow-visible">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();

                          if (actionMenuId === c.id) {
                            setActionMenuId(null);
                            setActionMenuPosition(null);
                            return;
                          }

                          const rect = e.currentTarget.getBoundingClientRect();
                          const menuWidth = 128;
                          const left = Math.max(
                            8,
                            Math.min(
                              rect.right - menuWidth,
                              window.innerWidth - menuWidth - 8,
                            ),
                          );

                          setActionMenuId(c.id);
                          setActionMenuPosition({
                            top: rect.bottom + 8,
                            left,
                          });
                        }}
                        className={`p-1.5 bg-gray-100 rounded-lg hover:bg-gray-200 text-gray-500 transition`}
                      >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                          <circle cx="12" cy="5" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="12" cy="19" r="1.5" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                ))}

              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-14 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center">
                        <svg className="w-7 h-7 text-gray-400" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                        </svg>
                      </div>
                      <p className="text-gray-400 text-sm">ยังไม่มีข้อมูลเช็ค</p>
                      <p className="text-gray-300 text-xs">กดปุ่ม &quot;สร้างเช็ครับ&quot; เพื่อเพิ่มใหม่</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {activeCheque && actionMenuPosition && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fixed w-36 bg-white border border-gray-100 rounded-xl shadow-lg z-80 overflow-hidden"
          style={{ top: actionMenuPosition.top, left: actionMenuPosition.left }}
        >
          <button
            onClick={() => {
              handleEdit(activeCheque);
              setActionMenuId(null);
              setActionMenuPosition(null);
            }}
            className="block w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 text-gray-700"
          >
            แก้ไข
          </button>

          <button
            onClick={() => {
              handleDelete(activeCheque.id);
              setActionMenuId(null);
              setActionMenuPosition(null);
            }}
            className="block w-full text-left px-4 py-2.5 text-sm text-red-500 hover:bg-red-50"
          >
            ลบ
          </button>
        </div>
      )}
    </div>
  );
}
