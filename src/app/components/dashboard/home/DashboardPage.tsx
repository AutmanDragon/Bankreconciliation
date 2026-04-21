"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import IncomeExpenseChart from "./IncomeExpenseChart";
import ReconDonutChart from "./ReconDonutChart";

type Props = {
	businessName: string;
	businessId: string;
};

type DashboardTx = {
	id: number;
	date: string;
	type: "INCOME" | "EXPENSE";
	amount: number;
	note: string;
};

type ApiReceipt = {
	id: string;
	code?: string;
	customerName?: string | null;
	date: string;
	paymentDate?: string | null;
	totalAmount: number;
	status: "draft" | "paid";
	note?: string | null;
};

type ApiExpense = {
	id: string;
	code?: string;
	vendor?: string;
	date: string;
	total: number;
	note?: string | null;
};

type ApiCheque = {
	id: string;
	payDate: string;
	receivedDate?: string | null;
	payee: string;
	amount: number;
	status: "pending" | "cleared";
	receiptNumber?: string | null;
};

type ApiExpenseCheque = {
	id: string;
	payDate: string;
	paymentDate?: string | null;
	payee: string;
	amount: number;
	status: "pending" | "paid";
	paymentVoucherNumber?: string | null;
};

type ApiReconcileHistory = {
	id: string;
	matchDate: string;
};

const monthNames = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const years = [2024, 2025, 2026];

function formatMoney(value: number) {
	return value.toLocaleString("th-TH", {
		style: "currency",
		currency: "THB",
		minimumFractionDigits: 0,
		maximumFractionDigits: 0,
	});
}

function toDateString(value?: string | null) {
	if (!value) return "";
	const d = new Date(value);
	if (Number.isNaN(d.getTime())) return "";
	return d.toISOString().slice(0, 10);
}

export default function HomeDashboardPage({ businessName, businessId }: Props) {
	const [mode, setMode] = useState<"monthly" | "yearly">("monthly");
	const [selectedYear, setSelectedYear] = useState<number>(2026);
	const [selectedMonth, setSelectedMonth] = useState<number>(3);
	const [allTx, setAllTx] = useState<DashboardTx[]>([]);
	const [reconcileHistory, setReconcileHistory] = useState<ApiReconcileHistory[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [loadError, setLoadError] = useState<string | null>(null);

	useEffect(() => {
		if (!businessId) return;

		const fetchDashboardData = async () => {
			setIsLoading(true);
			setLoadError(null);

			try {
				const [receiptsRes, expensesRes, chequesRes, expenseChequesRes, historyRes] = await Promise.all([
					fetch(`/api/receipts?businessId=${businessId}`),
					fetch(`/api/expenses?businessId=${businessId}`),
					fetch(`/api/cheques?businessId=${businessId}`),
					fetch(`/api/expense-cheques?businessId=${businessId}`),
					fetch(`/api/reconcile-history?businessId=${businessId}`),
				]);

				if (!receiptsRes.ok || !expensesRes.ok || !chequesRes.ok || !expenseChequesRes.ok) {
					throw new Error("โหลดข้อมูลแดชบอร์ดไม่สำเร็จ");
				}

				const receipts = (await receiptsRes.json()) as ApiReceipt[];
				const expenses = (await expensesRes.json()) as ApiExpense[];
				const cheques = (await chequesRes.json()) as ApiCheque[];
				const expenseCheques = (await expenseChequesRes.json()) as ApiExpenseCheque[];

				const tx: DashboardTx[] = [];
				let seq = 1;

				for (const row of receipts) {
					if (row.status !== "paid") continue;
					const date = toDateString(row.paymentDate || row.date);
					if (!date) continue;
					tx.push({
						id: seq++,
						date,
						type: "INCOME",
						amount: Number(row.totalAmount || 0),
						note: row.note || row.customerName || row.code || "รับชำระเงิน",
					});
				}

				for (const row of cheques) {
					if (row.status !== "cleared") continue;
					const date = toDateString(row.receivedDate || row.payDate);
					if (!date) continue;
					tx.push({
						id: seq++,
						date,
						type: "INCOME",
						amount: Number(row.amount || 0),
						note: row.receiptNumber || `เช็ครับ ${row.payee}`,
					});
				}

				for (const row of expenses) {
					const date = toDateString(row.date);
					if (!date) continue;
					tx.push({
						id: seq++,
						date,
						type: "EXPENSE",
						amount: Number(row.total || 0),
						note: row.note || row.vendor || row.code || "รายจ่าย",
					});
				}

				for (const row of expenseCheques) {
					const date = toDateString(row.paymentDate || row.payDate);
					if (!date) continue;
					tx.push({
						id: seq++,
						date,
						type: "EXPENSE",
						amount: Number(row.amount || 0),
						note: row.paymentVoucherNumber || `เช็คจ่าย ${row.payee}`,
					});
				}

				setAllTx(tx);

				if (historyRes.ok) {
					const historyRows = (await historyRes.json()) as ApiReconcileHistory[];
					setReconcileHistory(historyRows);
				} else {
					setReconcileHistory([]);
				}
			} catch (error) {
				console.error(error);
				setLoadError("ไม่สามารถโหลดข้อมูลหน้าหลักได้");
				setAllTx([]);
				setReconcileHistory([]);
			} finally {
				setIsLoading(false);
			}
		};

		fetchDashboardData();
	}, [businessId]);

	const periodTx = useMemo(() => {
		return allTx
			.filter((item) => {
				const date = new Date(item.date);
				if (date.getFullYear() !== selectedYear) return false;
				if (mode === "monthly" && date.getMonth() + 1 !== selectedMonth) return false;
				return true;
			})
			.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
	}, [allTx, mode, selectedMonth, selectedYear]);

	const summary = useMemo(() => {
		const reconciledInPeriod = reconcileHistory.filter((item) => {
			const d = new Date(item.matchDate);
			if (Number.isNaN(d.getTime())) return false;
			if (d.getFullYear() !== selectedYear) return false;
			if (mode === "monthly" && d.getMonth() + 1 !== selectedMonth) return false;
			return true;
		}).length;

		const income = periodTx.filter((item) => item.type === "INCOME").reduce((sum, item) => sum + item.amount, 0);
		const expense = periodTx.filter((item) => item.type === "EXPENSE").reduce((sum, item) => sum + item.amount, 0);
		return {
			income,
			expense,
			balance: income - expense,
			reconciled: reconciledInPeriod,
			pendingDocs: Math.max(0, periodTx.length - reconciledInPeriod),
		};
	}, [mode, periodTx, reconcileHistory, selectedMonth, selectedYear]);

	const chartData = useMemo(() => {
		if (mode === "monthly") {
			const days = new Map<number, { income: number; expense: number }>();
			for (const item of periodTx) {
				const day = new Date(item.date).getDate();
				const row = days.get(day) ?? { income: 0, expense: 0 };
				if (item.type === "INCOME") row.income += item.amount;
				if (item.type === "EXPENSE") row.expense += item.amount;
				days.set(day, row);
			}

			return Array.from(days.entries())
				.sort((a, b) => a[0] - b[0])
				.map(([day, row]) => ({
					label: `${day}`,
					income: row.income,
					expense: row.expense,
				}));
		}

		const months = Array.from({ length: 12 }, (_, index) => ({
			label: monthNames[index],
			income: 0,
			expense: 0,
		}));

		for (const item of periodTx) {
			const monthIndex = new Date(item.date).getMonth();
			if (item.type === "INCOME") months[monthIndex].income += item.amount;
			if (item.type === "EXPENSE") months[monthIndex].expense += item.amount;
		}

		return months;
	}, [mode, periodTx]);

	const latestRows = periodTx.slice(0, 6);
	const periodLabel = mode === "monthly" ? `${monthNames[selectedMonth - 1]} ${selectedYear}` : `ทั้งปี ${selectedYear}`;

	if (isLoading) {
		return (
			<div className="flex items-center justify-center py-16 text-slate-500">
				<Loader2 className="mr-2 h-6 w-6 animate-spin" />
				กำลังโหลดข้อมูลหน้าหลัก...
			</div>
		);
	}

	return (
		<div className="space-y-6">
			{loadError && (
				<div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
					{loadError}
				</div>
			)}

			<section className="rounded-2xl border border-slate-200 bg-linear-to-r from-slate-900 via-cyan-900 to-teal-900 p-6 text-white shadow-lg">
				<div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
					<div>
						<p className="text-sm text-white/80">ภาพรวมธุรกิจ</p>
						<h2 className="mt-1 text-2xl font-bold tracking-tight">{businessName}</h2>
						<p className="mt-2 text-sm text-white/80">สรุปรายรับ-รายจ่ายจากข้อมูลจริง เลือกดูได้ทั้งรายเดือนและรายปี</p>
					</div>

					<div className="rounded-xl border border-white/20 bg-white/10 p-3 backdrop-blur-sm">
						<div className="flex flex-wrap items-center gap-2">
							<button
								onClick={() => setMode("monthly")}
								className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
									mode === "monthly" ? "bg-white text-slate-900" : "bg-white/10 text-white hover:bg-white/20"
								}`}
							>
								รายเดือน
							</button>
							<button
								onClick={() => setMode("yearly")}
								className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
									mode === "yearly" ? "bg-white text-slate-900" : "bg-white/10 text-white hover:bg-white/20"
								}`}
							>
								รายปี
							</button>

							<select
								value={selectedYear}
								onChange={(event) => setSelectedYear(Number(event.target.value))}
								className="rounded-lg border border-white/30 bg-white/10 px-3 py-1.5 text-sm text-white outline-none"
							>
								{years.map((year) => (
									<option key={year} value={year} className="text-slate-900">
										{year}
									</option>
								))}
							</select>

							{mode === "monthly" && (
								<select
									value={selectedMonth}
									onChange={(event) => setSelectedMonth(Number(event.target.value))}
									className="rounded-lg border border-white/30 bg-white/10 px-3 py-1.5 text-sm text-white outline-none"
								>
									{monthNames.map((month, index) => (
										<option key={month} value={index + 1} className="text-slate-900">
											{month}
										</option>
									))}
								</select>
							)}
						</div>
						<p className="mt-2 text-xs text-white/80">ช่วงเวลาที่เลือก: {periodLabel}</p>
					</div>
				</div>
			</section>

			<section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
				<StatCard title={mode === "monthly" ? "รายรับเดือนนี้" : "รายรับทั้งปี"} value={formatMoney(summary.income)} tone="green" />
				<StatCard title={mode === "monthly" ? "รายจ่ายเดือนนี้" : "รายจ่ายทั้งปี"} value={formatMoney(summary.expense)} tone="red" />
				<StatCard title="เอกสารค้างกระทบ" value={`${summary.pendingDocs} รายการ`} tone="amber" />
				<StatCard title="คงเหลือสุทธิ" value={formatMoney(summary.balance)} tone="blue" />
			</section>

			<section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
				<div className="xl:col-span-2">
					<IncomeExpenseChart data={chartData} mode={mode} year={selectedYear} month={selectedMonth} />
				</div>
				<div>
					<ReconDonutChart reconciled={summary.reconciled} pending={summary.pendingDocs} />
				</div>
			</section>

			<section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
				<div className="border-b border-slate-100 px-5 py-4">
					<h3 className="text-base font-bold text-slate-800">รายการล่าสุด ({periodLabel})</h3>
				</div>

				<div className="overflow-x-auto">
					<table className="w-full text-sm">
						<thead className="bg-slate-50 text-slate-600">
							<tr>
								<th className="px-5 py-3 text-left font-semibold">วันที่</th>
								<th className="px-5 py-3 text-left font-semibold">ประเภท</th>
								<th className="px-5 py-3 text-right font-semibold">จำนวนเงิน</th>
								<th className="px-5 py-3 text-left font-semibold">หมายเหตุ</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-slate-100">
							{latestRows.map((row) => (
								<tr key={row.id}>
									<td className="px-5 py-3 text-slate-700">
										{new Date(row.date).toLocaleDateString("th-TH", {
											day: "2-digit",
											month: "short",
											year: "numeric",
										})}
									</td>
									<td className="px-5 py-3">
										<span
											className={`rounded-full px-2 py-1 text-xs font-bold ${
												row.type === "INCOME" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
											}`}
										>
											{row.type === "INCOME" ? "รายรับ" : "รายจ่าย"}
										</span>
									</td>
									<td
										className={`px-5 py-3 text-right font-semibold ${
											row.type === "INCOME" ? "text-emerald-600" : "text-rose-600"
										}`}
									>
										{row.type === "INCOME" ? "+" : "-"}
										{formatMoney(row.amount)}
									</td>
									<td className="px-5 py-3 text-slate-600">{row.note}</td>
								</tr>
							))}
							{latestRows.length === 0 && (
								<tr>
									<td colSpan={4} className="px-5 py-8 text-center text-slate-500">
										ยังไม่มีรายการในช่วงเวลาที่เลือก
									</td>
								</tr>
							)}
						</tbody>
					</table>
				</div>
			</section>
		</div>
	);
}

function StatCard({
	title,
	value,
	tone,
}: {
	title: string;
	value: string;
	tone: "green" | "red" | "amber" | "blue";
}) {
	const toneMap: Record<typeof tone, string> = {
		green: "border-emerald-200 bg-emerald-50 text-emerald-800",
		red: "border-rose-200 bg-rose-50 text-rose-800",
		amber: "border-amber-200 bg-amber-50 text-amber-800",
		blue: "border-sky-200 bg-sky-50 text-sky-800",
	};

	return (
		<article className={`rounded-2xl border p-4 ${toneMap[tone]}`}>
			<p className="text-xs font-medium opacity-80">{title}</p>
			<p className="mt-1 text-xl font-extrabold tracking-tight">{value}</p>
		</article>
	);
}
