'use client'

import { useState } from "react";

type Props = {
    onSelect: (tab: string) => void;
};

export default function IncomeMenu({ onSelect }: Props) {

    const [open, setOpen] = useState(false);

    return (
        <div
            className="relative"
            onMouseEnter={() => setOpen(true)}
            onMouseLeave={() => setOpen(false)}
        >

            <button className="px-4 py-2 hover:bg-gray-200 rounded">
                รายรับ
            </button>

            {open && (
                <div className="absolute left-0 mt-2 w-48 bg-white border rounded shadow">

                    <button
                        onClick={() => onSelect("overview")}
                        className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                    >
                        ภาพรวมรายรับ
                    </button>

                    <button
                        onClick={() => onSelect("invoice")}
                        className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                    >
                        ใบแจ้งหนี้
                    </button>

                    <button
                        onClick={() => onSelect("receipt")}
                        className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                    >
                        ใบเสร็จรับเงิน
                    </button>

                    <button
                        onClick={() => onSelect("cheque")}
                        className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                    >
                        เช็ครับ
                    </button>

                </div>
            )}

        </div>
    );
}