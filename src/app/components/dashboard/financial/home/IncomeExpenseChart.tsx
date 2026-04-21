"use client";

import { useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  CartesianGrid,
} from "recharts";
import { CalendarDays, TrendingUp, ChevronDown } from "lucide-react";

type Transaction = {
  date: string;
  amount: number;
};

type Props = {
  receipts: Transaction[];
  payments: Transaction[];
};

type ChartPoint = {
  name: string;
  income: number;
  expense: number;
};

export default function IncomeExpenseChart({ receipts, payments }: Props) {
  const [mode, setMode] = useState<"monthly" | "yearly">("monthly");
  const [selectedMonth, setSelectedMonth] = useState("2026-03"); // เก็บค่า YYYY-MM
  const [selectedYear, setSelectedYear] = useState("2026");

  // --- 🔹 ส่วนที่เพิ่มใหม่: สร้างรายการตัวเลือก ม.ค. 69 ---
  const monthOptions = useMemo(() => {
    const months = [
      "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", 
      "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."
    ];
    const years = ["2024", "2025", "2026"];
    const options: { label: string; value: string }[] = [];

    years.forEach(y => {
      months.forEach((m, index) => {
        const monthNum = String(index + 1).padStart(2, "0");
        // แสดงผลเป็น พ.ศ. (บวก 543 และตัดเหลือ 2 หลักท้าย)
        const thaiYearShort = (Number(y) + 543).toString().slice(-2); 
        
        options.push({
          label: `${m} ${thaiYearShort}`, // เช่น "มี.ค. 69"
          value: `${y}-${monthNum}`      // ค่าหลังบ้านยังเป็น "2026-03" เพื่อใช้คำนวณ
        });
      });
    });
    return options;
  }, []);

  // --- Logic generateData (คงเดิม) ---
  function generateMonthlyData(receipts: Transaction[], payments: Transaction[], selectedMonth: string): ChartPoint[] {
    const year = Number(selectedMonth.slice(0, 4));
    const month = Number(selectedMonth.slice(5, 7));
    const daysInMonth = new Date(year, month, 0).getDate();
    const result: ChartPoint[] = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${selectedMonth}-${String(day).padStart(2, "0")}`;
      const income = receipts.filter((r) => r.date === dateStr).reduce((sum, r) => sum + r.amount, 0);
      const expense = payments.filter((p) => p.date === dateStr).reduce((sum, p) => sum + p.amount, 0);
      result.push({ name: String(day), income, expense });
    }
    return result;
  }

  function generateYearlyData(receipts: Transaction[], payments: Transaction[], selectedYear: string): ChartPoint[] {
    const result: ChartPoint[] = [];
    const monthNames = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
    for (let m = 1; m <= 12; m++) {
      const monthStr = `${selectedYear}-${String(m).padStart(2, "0")}`;
      const income = receipts.filter((r) => r.date.startsWith(monthStr)).reduce((sum, r) => sum + r.amount, 0);
      const expense = payments.filter((p) => p.date.startsWith(monthStr)).reduce((sum, p) => sum + p.amount, 0);
      result.push({ name: monthNames[m - 1], income, expense });
    }
    return result;
  }

  const data = useMemo(() => {
    return mode === "monthly" 
      ? generateMonthlyData(receipts, payments, selectedMonth) 
      : generateYearlyData(receipts, payments, selectedYear);
  }, [receipts, payments, mode, selectedMonth, selectedYear]);

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
      {/* 🔹 Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
            <TrendingUp size={20} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-800">สรุปรายรับ - รายจ่าย</h2>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Financial Overview</p>
          </div>
        </div>

        <div className="flex items-center bg-slate-100 p-1 rounded-xl gap-1">
          <button
            onClick={() => setMode("monthly")}
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${
              mode === "monthly" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
            }`}
          >
            รายเดือน
          </button>
          <button
            onClick={() => setMode("yearly")}
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${
              mode === "yearly" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
            }`}
          >
            รายปี
          </button>
        </div>

        {/* 🔹 ส่วนที่ปรับปรุง: Dropdown เดียวสำหรับเดือน และปี */}
        <div className="relative w-full sm:w-auto">
          {mode === "monthly" ? (
            <div className="relative">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full sm:w-48 appearance-none border border-slate-200 pl-10 pr-10 py-2 rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-500/20 outline-none bg-white cursor-pointer shadow-sm hover:border-blue-400 transition-all text-slate-700"
              >
                {monthOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <CalendarDays className="absolute left-3 top-2.5 text-blue-500" size={16} />
              <ChevronDown className="absolute right-3 top-2.5 text-slate-400 pointer-events-none" size={16} />
            </div>
          ) : (
            <div className="relative">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="w-full sm:w-32 appearance-none border border-slate-200 pl-10 pr-10 py-2 rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-500/20 outline-none bg-white cursor-pointer shadow-sm hover:border-blue-400 transition-all text-slate-700"
              >
                {["2024", "2025", "2026"].map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
              <CalendarDays className="absolute left-3 top-2.5 text-blue-500" size={16} />
              <ChevronDown className="absolute right-3 top-2.5 text-slate-400 pointer-events-none" size={16} />
            </div>
          )}
        </div>
      </div>

      {/* 🔹 Chart Section */}
<div className="h-[400px] w-full mt-4"> {/* เพิ่มความสูงนิดหน่อยเผื่อที่ให้ชื่อแกน */}
  <ResponsiveContainer width="100%" height="100%">
    <BarChart 
      data={data} 
      margin={{ top: 20, right: 30, left: 20, bottom: 50 }} // ปรับ Margin รอบด้าน
    >
      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
      
      {/* แกน X: แสดงชื่อ "วันที่" หรือ "เดือน" */}
      <XAxis 
        dataKey="name" 
        axisLine={false} 
        tickLine={false} 
        tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 500 }}
        dy={10}
        label={{ 
          value: mode === "monthly" ? "วันที่" : "เดือน", 
          position: 'insideBottom', 
          offset: -30, 
          fill: '#64748b', 
          fontSize: 12, 
          fontWeight: 600 
        }}
      />
      
      {/* แกน Y: แสดงชื่อ "จำนวนเงิน (บาท)" */}
      <YAxis 
        width={80}
        axisLine={false} 
        tickLine={false} 
        tick={{ fill: '#94a3b8', fontSize: 12 }}
        label={{ 
          value: "จำนวนเงิน (บาท)", 
          angle: -90, 
          position: 'insideLeft', 
          offset: 10, 
          fill: '#64748b', 
          fontSize: 12, 
          fontWeight: 600 
        }}
      />
      
      <Tooltip
        cursor={{ fill: '#f8fafc' }}
        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
        itemStyle={{ fontSize: '13px', fontWeight: 600 }}
        labelStyle={{ color: '#64748b', marginBottom: '6px', fontWeight: 700 }}
        formatter={(value) => [`${Number(value ?? 0).toLocaleString()} ฿`]}            
      />
      
      <Legend 
        verticalAlign="top" 
        align="right" 
        iconType="circle"
        wrapperStyle={{ paddingBottom: '30px', fontSize: '12px', fontWeight: 600 }}
      />
      
      <Bar 
        dataKey="income" 
        name="รายรับ" 
        fill="#10b981" 
        radius={[4, 4, 0, 0]} 
        barSize={mode === "monthly" ? 12 : 30} 
      />
      <Bar 
        dataKey="expense" 
        name="รายจ่าย" 
        fill="#f43f5e" 
        radius={[4, 4, 0, 0]} 
        barSize={mode === "monthly" ? 12 : 30} 
      />
    </BarChart>
  </ResponsiveContainer>
</div>
    </div>
  );
}