"use client";

import { useState, useMemo } from "react";

type Expense = {
  id: string;
  vendor: string;
  total: number;
  paid: number;
};

type FinancialAccount = {
  id: string;
  name: string;
  type: string;
};

export default function PaymentModal({
  open,
  onClose,
  selectedIds,
  expenses,
  accounts,
  accountsLoading,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  selectedIds: string[];
  expenses: Expense[];
  accounts: FinancialAccount[];
  accountsLoading: boolean;
  onSave: (
    ids: string[],
    amount: number,
    paymentDate: string,
    accountId: string,
  ) => void;
}) {
  // ✅ Hook ต้องอยู่บนสุดเสมอ
  const [paymentDate, setPaymentDate] = useState("");
  const [accountId, setAccountId] = useState("");
  const [amount, setAmount] = useState(0);

  const selectedExpenses = useMemo(
    () => expenses.filter((e) => selectedIds.includes(e.id)),
    [selectedIds, expenses],
  );

  const totalRemaining = selectedExpenses.reduce(
    (sum, e) => sum + (e.total - e.paid),
    0,
  );

  // ✅ ค่อยเช็ค open ทีหลัง
  if (!open) return null;

  const handleSubmit = () => {
    if (amount <= 0 || !accountId) return;

    onSave(selectedIds, amount, paymentDate, accountId);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center">
      <div className="bg-white p-6 rounded-xl w-[500px]">
        <h2 className="text-lg font-semibold mb-4">ชำระเงิน</h2>

        <div className="mb-2 text-sm text-gray-600">
          เลือก {selectedExpenses.length} รายการ
        </div>

        <div className="mb-4 text-sm">
          ยอดคงเหลือรวม:{" "}
          <span className="font-semibold">
            {totalRemaining.toLocaleString()}
          </span>
        </div>

        <input
          type="date"
          className="border p-2 w-full mb-2"
          value={paymentDate}
          onChange={(e) => setPaymentDate(e.target.value)}
        />

        <select
          className="border p-2 w-full mb-2"
          value={accountId}
          onChange={(e) => setAccountId(e.target.value)}
          disabled={accountsLoading}
        >
          <option value="">{accountsLoading ? "กำลังโหลดบัญชี..." : "เลือกบัญชีการเงิน"}</option>
          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name} ({account.type})
            </option>
          ))}
        </select>

        <input
          type="number"
          placeholder="จำนวนเงิน"
          className="border p-2 w-full mb-2"
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
        />

        <div className="text-xs text-gray-500 mb-4">
          ใส่น้อยกว่า = จ่ายบางส่วน / ใส่เต็ม = ปิดยอด
        </div>

        <div className="flex justify-end gap-2">
          <button onClick={onClose}>ยกเลิก</button>

          <button
            onClick={handleSubmit}
            className="bg-green-600 text-white px-4 py-2 rounded"
          >
            ยืนยันชำระเงิน
          </button>
        </div>
      </div>
    </div>
  );
}