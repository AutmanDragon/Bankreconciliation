"use client";

type Props = {
	reconciled: number;
	pending: number;
};

export default function ReconDonutChart({ reconciled, pending }: Props) {
	const total = reconciled + pending;
	const progress = total > 0 ? Math.round((reconciled / total) * 100) : 0;

	return (
		<section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
			<h2 className="text-base font-bold text-slate-800">สถานะกระทบยอด</h2>

			<div className="mt-4 flex items-center justify-center">
				<div
					className="relative h-36 w-36 rounded-full"
					style={{
						background: `conic-gradient(#0d9488 ${progress}%, #e2e8f0 ${progress}% 100%)`,
					}}
				>
					<div className="absolute inset-3 grid place-items-center rounded-full bg-white text-center">
						<div className="text-2xl font-extrabold text-slate-800">{progress}%</div>
						<div className="text-[11px] text-slate-500">สำเร็จ</div>
					</div>
				</div>
			</div>

			<div className="mt-5 grid grid-cols-2 gap-2 text-sm">
				<div className="rounded-xl bg-teal-50 p-3 text-teal-800">
					<div className="text-xs">กระทบแล้ว</div>
					<div className="text-lg font-bold">{reconciled.toLocaleString("th-TH")}</div>
				</div>
				<div className="rounded-xl bg-slate-100 p-3 text-slate-700">
					<div className="text-xs">ค้างกระทบ</div>
					<div className="text-lg font-bold">{pending.toLocaleString("th-TH")}</div>
				</div>
			</div>
		</section>
	);
}
