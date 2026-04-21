"use client";

import {
	Bar,
	BarChart,
	CartesianGrid,
	Legend,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";

type DataPoint = {
	label: string;
	income: number;
	expense: number;
};

type Props = {
	data: DataPoint[];
	mode: "monthly" | "yearly";
	year: number;
	month: number;
};

const monthNames = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

export default function IncomeExpenseChart({ data, mode, year, month }: Props) {
	const title = mode === "monthly" ? `รายรับเทียบรายจ่ายรายวัน - ${monthNames[month - 1]} ${year}` : `รายรับเทียบรายจ่ายรายเดือน - ปี ${year}`;

	const hasData = data.some((row) => row.income > 0 || row.expense > 0);

	return (
		<section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
			<div className="mb-4 flex items-start justify-between gap-3">
				<div>
					<h2 className="text-base font-bold text-slate-800">สรุปรายรับรายจ่าย</h2>
					<p className="text-xs text-slate-500">{title}</p>
				</div>
				<div className="rounded-lg bg-slate-50 px-3 py-1.5 text-xs text-slate-600">ข้อมูลจริง</div>
			</div>

			<div className="h-80 w-full">
				<ResponsiveContainer width="100%" height="100%">
					<BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 6 }}>
						<CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
						<XAxis dataKey="label" tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} />
						<YAxis
							tick={{ fill: "#64748b", fontSize: 12 }}
							axisLine={false}
							tickLine={false}
							tickFormatter={(value) => `${Math.round(value / 1000)}k`}
						/>
						<Tooltip
							cursor={{ fill: "#f8fafc" }}
							contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0" }}
							formatter={(value) => `${Number(value ?? 0).toLocaleString("th-TH")} บาท`}
						/>
						<Legend wrapperStyle={{ fontSize: 12 }} />
						<Bar dataKey="income" name="รายรับ" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={26} />
						<Bar dataKey="expense" name="รายจ่าย" fill="#f43f5e" radius={[6, 6, 0, 0]} maxBarSize={26} />
					</BarChart>
				</ResponsiveContainer>
			</div>

			{!hasData && <p className="mt-2 text-center text-xs text-slate-500">ไม่มีข้อมูลในช่วงเวลาที่เลือก</p>}
		</section>
	);
}
