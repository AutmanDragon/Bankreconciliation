"use client";

import Link from "next/link";
import { useState } from "react";

export default function ExpensesMenu() {
  const [open, setOpen] = useState(false);

  return (
    <div
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      {/* ปุ่มหลัก /}
      <button className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200">
        รายจ่าย
      </button>

      {/ dropdown */}
      {open && (
        <div className="absolute mt-2 w-56 bg-white rounded-xl shadow-lg border z-50">
          <Link
            href="/dashboard/expenses/overview"
            className="block px-4 py-2 hover:bg-gray-100"
          >
            ภาพรวมรายจ่าย
          </Link>

          <Link
            href="/dashboard/expenses/expense"
            className="block px-4 py-2 hover:bg-gray-100"
          >
            ค่าใช้จ่าย
          </Link>

          <Link
            href="/dashboard/expenses/cheque"
            className="block px-4 py-2 hover:bg-gray-100"
          >
            เช็คจ่าย
          </Link>
        </div>
      )}
    </div>
  );
}