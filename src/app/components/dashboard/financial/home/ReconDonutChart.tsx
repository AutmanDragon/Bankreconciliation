//ReconDonutChart.tsx

"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { CheckCircle2, AlertCircle } from "lucide-react";

interface Props {
  reconciled: number;   // จำนวนรายการที่กระทบแล้ว
  unreconciled: number; // จำนวนรายการที่ยังค้าง
}

export default function ReconDonutChart({ reconciled, unreconciled }: Props) {
  const total = reconciled + unreconciled;
  const percentage = total > 0 ? Math.round((reconciled / total) * 100) : 0;

  const data = [
    { name: "กระทบยอดแล้ว", value: reconciled, color: "#19A7CE" },
    { name: "ยังไม่ได้กระทบ", value: unreconciled, color: "#E2E8F0" },
  ];

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800">สถานะการกระทบยอด</h2>
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Reconciliation Progress</p>
        </div>
        <div className={`p-2 rounded-lg ${percentage === 100 ? 'bg-green-50 text-green-600' : 'bg-blue-50 text-blue-600'}`}>
          {percentage === 100 ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
        </div>
      </div>

      <div className="flex flex-col md:flex-row items-center justify-center gap-4">
        {/* Donut Chart */}
        <div className="h-[200px] w-[200px] relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
              />
            </PieChart>
          </ResponsiveContainer>
          {/* Text ตรงกลางโดนัท */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-extrabold text-slate-800">{percentage}%</span>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Done</span>
          </div>
        </div>

        {/* Legend รายละเอียดข้างๆ */}
        <div className="flex flex-col gap-3 w-full md:w-auto">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
            <div className="w-3 h-3 rounded-full bg-[#19A7CE]" />
            <div>
              <p className="text-xs text-slate-500 font-medium">กระทบยอดแล้ว</p>
              <p className="text-sm font-bold text-slate-800">{reconciled.toLocaleString()} รายการ</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-xl bg-white border border-slate-100">
            <div className="w-3 h-3 rounded-full bg-slate-200" />
            <div>
              <p className="text-xs text-slate-500 font-medium">ยังไม่ได้กระทบ</p>
              <p className="text-sm font-bold text-slate-800">{unreconciled.toLocaleString()} รายการ</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}