"use client";

interface ReconciledItem {
  id: string;
  matchDate: string;
  statementDesc: string;
  voucherNo: string;
  amount: number;
  type?: "auto" | "manual";
  accountId?: string;
}

export default function ReconciledHistoryTable({ data }: { data: ReconciledItem[] }) {
  return (
    <div className="flex flex-col h-full border border-slate-200 rounded-2xl bg-white shadow-sm overflow-hidden transition-all duration-300">
      {/* Header Section - ปรับให้ดู Modern ขึ้น */}
      <div className="bg-slate-50/50 p-5 border-b border-slate-100 flex justify-between items-center backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center shadow-sm">
            <svg className="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h3 className="text-slate-800 font-bold text-base leading-tight">ประวัติการกระทบยอดแล้ว</h3>
            <p className="text-[11px] text-slate-400 font-medium uppercase tracking-tighter">Reconciled History Log</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-black px-2.5 py-1 bg-purple-50 text-purple-600 rounded-full border border-purple-100">
            {data.length} รายการทั้งหมด
          </span>
        </div>
      </div>

      {/* Table Container - ปรับแต่ง Scrollbar และ Row */}
      <div className="flex-1 h-[520px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
        {data.length > 0 ? (
          <table className="w-full text-sm border-separate border-spacing-0">
            <thead className="bg-white sticky top-0 z-20">
              <tr className="text-slate-400 uppercase text-[10px] tracking-widest font-bold">
                <th className="p-4 border-b border-slate-100 text-left pl-6">วันที่ทำรายการ</th>
                <th className="p-4 border-b border-slate-100 text-left font-bold">รายละเอียดรายการ</th>
                <th className="p-4 border-b border-slate-100 text-left font-bold">เอกสารอ้างอิง</th>
                <th className="p-4 border-b border-slate-100 text-right font-bold">จำนวนเงิน</th>
                <th className="p-4 border-b border-slate-100 text-center pr-6">สถานะ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {data.map((item) => (
                <tr 
                  key={item.id} 
                  className="group hover:bg-slate-50/80 transition-all duration-200"
                >
                  <td className="p-4 pl-6">
                    <div className="flex flex-col">
                      <span className="font-bold text-slate-700">{item.matchDate}</span>
                      <span className="text-[10px] text-slate-400 font-mono">ID: {item.id.slice(0, 8)}</span>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-purple-100 group-hover:text-purple-500 transition-colors">
                        🏦
                      </div>
                      <div className="flex flex-col">
                        <p className="text-slate-600 font-semibold leading-tight">{item.statementDesc}</p>
                        <p className="text-[11px] text-slate-400 italic">Matched with system</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white text-blue-600 rounded-lg font-bold text-[12px] border border-slate-200 shadow-sm group-hover:border-blue-200 transition-all">
                      <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse"></span>
                      {item.voucherNo}
                    </div>
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex flex-col items-end">
                      <span className={`text-base font-black tracking-tight ${item.amount >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {item.amount > 0 ? '+' : ''}{item.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                      <span className="text-[10px] text-slate-400 font-bold uppercase">THB</span>
                    </div>
                  </td>
                  <td className="p-4 text-center pr-6">
                    <div className="flex flex-col items-center gap-1.5">
                      <div className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-black border border-emerald-100 shadow-sm">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        RECONCILED
                      </div>
                      {item.type && (
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${item.type === "auto" ? "bg-blue-50 text-blue-500 border border-blue-100" : "bg-amber-50 text-amber-600 border border-amber-100"}`}>
                          {item.type === "auto" ? "⚡ AUTO" : "✋ MANUAL"}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="flex flex-col items-center justify-center h-full py-20 bg-slate-50/30">
            <div className="relative mb-4">
              <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-xl border border-slate-100 animate-bounce-slow">
                <span className="text-4xl">🧾</span>
              </div>
              <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center border-4 border-white text-white font-bold text-xs">
                ?
              </div>
            </div>
            <h4 className="text-slate-700 font-bold text-lg">ยังไม่มีประวัติการบันทึก</h4>
            <p className="text-slate-400 text-sm max-w-60 text-center">รายการที่กระทบยอดเสร็จแล้วจะถูกย้ายมาเก็บไว้ที่นี่เพื่อความสะดวกในการตรวจสอบย้อนหลัง</p>
          </div>
        )}
      </div>
    </div>
  );
}