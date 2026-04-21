"use client";

import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";

type Account = {
    id: string;
    name: string;
    icon: string;
};

type BulkPaymentModalProps = {
    open: boolean;
    onClose: () => void;
    selectedReceipts: string[];
    receipts: any[];
    accounts: Account[];
    onSave: (accountId: string, paymentDate: string) => void;
};

export default function BulkPaymentModal({
    open,
    onClose,
    selectedReceipts,
    receipts,
    accounts,
    onSave,
}: BulkPaymentModalProps) {
    const [bulkAccountId, setBulkAccountId] = useState<string | null>(null);
    const [bulkPaymentDate, setBulkPaymentDate] = useState("");

    useEffect(() => {
        if (!open) {
            setBulkAccountId(null);
            setBulkPaymentDate("");
        }
    }, [open]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
            <div className="bg-white p-6 w-[500px] rounded-xl shadow-lg space-y-4">
                <h2 className="text-lg font-semibold text-gray-600">
                    ชำระเงินหลายใบ ({selectedReceipts.length} ใบ)
                </h2>

                <select
                    value={bulkAccountId ?? ""}
                    onChange={(e) => setBulkAccountId(e.target.value || null)}
                    className="border p-2 w-full text-black rounded-lg"
                >
                    <option value="">-- เลือกบัญชีรับเงิน --</option>
                    {accounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                            {acc.icon} {acc.name}
                        </option>
                    ))}
                </select>

                <input
                    type="date"
                    value={bulkPaymentDate}
                    onChange={(e) => setBulkPaymentDate(e.target.value)}
                    className="border p-2 w-full text-black rounded-lg"
                />

                <div className="flex justify-end gap-2">
                    <button onClick={onClose} className="px-4 py-2 border rounded text-black">
                        ยกเลิก
                    </button>
                    <button
                        className="bg-green-500 text-white px-4 py-2 rounded"
                        onClick={async () => {
                            if (!bulkAccountId) {
                                await Swal.fire({
                                    icon: "warning",
                                    title: "กรุณาเลือกบัญชีรับเงิน",
                                    confirmButtonText: "ตกลง",
                                });
                                return;
                            }
                            if (!bulkPaymentDate) {
                                await Swal.fire({
                                    icon: "warning",
                                    title: "กรุณาเลือกวันที่รับเงิน",
                                    confirmButtonText: "ตกลง",
                                });
                                return;
                            }
                            onSave(bulkAccountId, bulkPaymentDate);
                            onClose();
                        }}
                    >
                        ชำระเงินทั้งหมด ({selectedReceipts.length} ใบ)
                    </button>
                </div>
            </div>
        </div>
    );
}