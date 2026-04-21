"use client";

//ReconcileSummaryBar.tsx

export default function ReconcileSummaryBar({ 
  statementAmount, 
  vouchersTotal, 
  onConfirm 
}: { 
  statementAmount: number, 
  vouchersTotal: number, 
  onConfirm: () => void 
}) {
  const diff = statementAmount - vouchersTotal;
  const hasSelection = statementAmount !== 0 || vouchersTotal !== 0;
  const isMatch = diff === 0 && hasSelection;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-100 px-6 pb-6 pointer-events-none">
      <div className="max-w-7xl mx-auto pointer-events-auto">
        <div className="bg-slate-900/95 backdrop-blur-md border border-slate-700/50 text-white p-5 rounded-2xl shadow-2xl flex flex-wrap justify-between items-center gap-6">
          
          {/* ข้อมูลตัวเลข */}
          <div className="flex items-center gap-8 md:gap-12">
            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Bank Statement</p>
              <p className="text-xl font-mono font-bold text-blue-400">
                {statementAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>

            <div className="text-slate-600 font-light text-2xl">-</div>

            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">System Total</p>
              <p className="text-xl font-mono font-bold text-emerald-400">
                {vouchersTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>

            <div className="text-slate-600 font-light text-2xl">=</div>

            <div className="space-y-1 px-4 py-1 rounded-xl bg-slate-800/50 border border-slate-700">
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Difference</p>
              <div className="flex items-center gap-2">
                <p className={`text-xl font-mono font-black ${diff === 0 && hasSelection ? 'text-green-400' : 'text-rose-400'}`}>
                  {diff.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </p>
                {isMatch && (
                  <div className="bg-green-500/20 p-0.5 rounded-full">
                    <svg className="w-4 h-4 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ปุ่ม Action */}
          <div className="flex items-center gap-4">
            {!isMatch && hasSelection && diff !== 0 && (
              <p className="text-xs text-slate-400 italic hidden md:block">
                * ยอดเงินต้องตรงกันเพื่อยืนยัน
              </p>
            )}
            
            <button 
              disabled={!isMatch}
              onClick={onConfirm}
              className={`relative overflow-hidden group px-10 py-3.5 rounded-xl font-black text-sm uppercase tracking-widest transition-all duration-300 
                ${isMatch 
                  ? 'bg-linear-to-r from-emerald-500 to-teal-500 text-white shadow-[0_0_20px_rgba(16,185,129,0.4)] hover:scale-105 active:scale-95' 
                  : 'bg-slate-700 text-slate-500 cursor-not-allowed opacity-50'
                }`}
            >
              <span className="relative z-10 flex items-center gap-2">
                ยืนยันกระทบยอด
                {isMatch && (
                  <svg className="w-4 h-4 animate-bounce-x" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                )}
              </span>
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}