"use client";

import { ArrowLeft, Upload, CheckCircle, CornerDownRight } from "lucide-react";
import { Account } from "./FinancialTab";
import { useState } from "react";

// ข้อมูลโอนเข้า-ออก จำลอง
const mockStatements = [
  { id: 1, date: "2024-03-25", description: "รับชำระค่าสินค้า", amount: 5000, status: "รอกระทบยอด" },
  { id: 2, date: "2024-03-24", description: "จ่ายค่าไฟ", amount: -1500, status: "กระทบยอดแล้ว" },
  { id: 3, date: "2024-03-23", description: "โอนจากธนาคาร A", amount: 10000, status: "รอกระทบยอด" },
];

export default function AccountStatement({
  account,
  onBack,
  isAdmin
}: {
  account: Account;
  onBack: () => void;
  isAdmin: boolean;
}) {
  const [statements, setStatements] = useState(mockStatements);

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
        <div>
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                {account.icon} Statement: {account.name}
            </h2>
            <p className="text-sm text-gray-500 font-mono mt-0.5">
                {account.accountNumber ? `เลขบัญชี: ${account.accountNumber}` : `รหัสบัญชี: ${account.code}`}
            </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-3">
          <button className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-colors active:scale-95">
              <Upload className="w-4 h-4" /> นำเข้าไฟล์ธนาคาร
          </button>
          <button className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-colors active:scale-95">
              <CheckCircle className="w-4 h-4" /> นำไปกระทบยอด
          </button>
      </div>

      {/* ตาราง Statement */}
      <div className="overflow-hidden rounded-2xl bg-white border border-gray-200 shadow-sm">
        <table className="w-full text-left text-sm text-gray-700">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-4 font-bold text-gray-600">วันที่</th>
              <th className="px-6 py-4 font-bold text-gray-600">รายการ</th>
              <th className="px-6 py-4 font-bold text-gray-600 text-right">เงินเข้า-ออก</th>
              <th className="px-6 py-4 font-bold text-gray-600 text-center">สถานะ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            
            {/* 🌟 บรรทัดพิเศษ: แสดง "ยอดยกมา" (เงินเริ่มต้นที่ตั้งไว้ตอนสร้างบัญชี) */}
            <tr className="bg-teal-50/30">
                <td className="px-6 py-4 whitespace-nowrap text-teal-700 font-medium">
                    (วันที่เริ่มใช้งาน)
                </td>
                <td className="px-6 py-4 flex items-center gap-2">
                    <CornerDownRight className="w-4 h-4 text-teal-500" />
                    <span className="font-bold text-teal-800">ยอดยกมา (Initial Balance)</span>
                </td>
                <td className="px-6 py-4 text-right font-bold whitespace-nowrap text-gray-900">
                    {account.amount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                </td>
                <td className="px-6 py-4 text-center whitespace-nowrap">
                    <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-gray-100 text-gray-500">
                        ยอดตั้งต้น
                    </span>
                </td>
            </tr>

            {/* รายการโอนเข้าโอนออกปกติ */}
            {statements.map((st) => (
                <tr key={st.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                        {new Date(st.date).toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric'})}
                    </td>
                    <td className="px-6 py-4">{st.description}</td>
                    <td className={`px-6 py-4 text-right font-bold whitespace-nowrap ${st.amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {st.amount > 0 ? '+' : ''}{st.amount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4 text-center whitespace-nowrap">
                        <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${
                            st.status === 'กระทบยอดแล้ว' 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-amber-100 text-amber-700'
                        }`}>
                            {st.status}
                        </span>
                    </td>
                </tr>
            ))}
          </tbody>
        </table>
      </div>

    </div>
  );
}