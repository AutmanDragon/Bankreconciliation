"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, TrendingUp, ArrowUpRight } from "lucide-react";

interface OverviewPageProps {
  businessId: string;
}

export default function ExpenseOverviewPage({ businessId }: OverviewPageProps) {
  const today = new Date();
  const [month, setMonth] = useState(today.getMonth()); // 0-11
  const [year, setYear] = useState(today.getFullYear());
  const [dailyExpense, setDailyExpense] = useState<Record<number, number>>({});
  const [totalMonthAmount, setTotalMonthAmount] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!businessId) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/expenses/overview?businessId=${businessId}&month=${month + 1}&year=${year}`
      );
      if (!res.ok) throw new Error("fetch failed");
      const data = await res.json();
      setDailyExpense(data.dailyTotals || {});
      setTotalMonthAmount(data.paidMonthlyTotal || 0);
    } catch (e) {
      console.error("Overview fetch error:", e);
    } finally {
      setLoading(false);
    }
  }, [businessId, month, year]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const daysInMonth = useMemo(() => new Date(year, month + 1, 0).getDate(), [month, year]);
  const firstDayOfWeek = new Date(year, month, 1).getDay();

  // ปรับสีให้ดูทันสมัยขึ้น (Blue/Slate แทน Red ดิบๆ)
  const getHeatColor = (amount: number) => {
    if (amount > 4000) return "bg-blue-600 text-white shadow-blue-200 ring-2 ring-blue-600 ring-offset-2";
    if (amount > 2000) return "bg-blue-100 text-blue-700 border-blue-200";
    if (amount > 0) return "bg-slate-50 text-slate-700 border-slate-200";
    return "bg-white text-slate-400 border-transparent opacity-50";
  };

  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear(year + 1); }
    else setMonth(month + 1);
  };

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear(year - 1); }
    else setMonth(month - 1);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-4 md:p-8 font-sans">
      <div className="max-w-6xl mx-auto">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 bg-[#19A7CE] rounded-lg text-white">
                <CalendarIcon size={20} />
              </div>
              <h1 className="text-2xl font-bold text-slate-800 tracking-tight">ภาพรวมรายจ่าย</h1>
            </div>
          </div>

          {/* สรุปยอดชำระแล้ว (ออกเลข PV แล้ว) */}
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-4 min-w-[260px]">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <TrendingUp size={24} />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">ยอดชำระแล้ว (ออกเลข PV)</p>
              {loading ? (
                <div className="h-7 w-28 bg-slate-200 animate-pulse rounded mt-1" />
              ) : (
                <p className="text-xl font-bold text-slate-800">฿{totalMonthAmount.toLocaleString()}</p>
              )}
            </div>
          </div>
        </div>

        {/* Calendar Control */}
        <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-4">
              <h2 className="text-xl font-bold text-slate-700 min-w-[150px]">
                {new Date(year, month).toLocaleString("th-TH", { month: "long", year: "numeric" })}
              </h2>
              <div className="flex bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                <button onClick={prevMonth} className="p-2 hover:bg-slate-50 text-slate-600 transition-colors border-r border-slate-100">
                  <ChevronLeft size={20} />
                </button>
                <button onClick={nextMonth} className="p-2 hover:bg-slate-50 text-slate-600 transition-colors">
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>

            <div className="hidden md:flex gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 bg-white px-3 py-1.5 rounded-lg border border-slate-200">
                <span className="w-2 h-2 rounded-full bg-[#46c6c6]"></span> จ่ายหนัก ({">"}4k)
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 bg-white px-3 py-1.5 rounded-lg border border-slate-200">
                <span className="w-2 h-2 rounded-full bg-gray-100 border border-gray-200"></span> จ่ายปานกลาง
              </div>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="p-4 md:p-6 relative">
            {loading && (
              <div className="absolute inset-0 bg-white/70 backdrop-blur-sm flex items-center justify-center z-10 rounded-b-3xl">
                <div className="flex items-center gap-2 text-slate-500 text-sm font-medium">
                  <svg className="animate-spin h-5 w-5 text-[#19A7CE]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  กำลังโหลด...
                </div>
              </div>
            )}
            <div className="grid grid-cols-7 mb-4">
              {["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัส", "ศุกร์", "เสาร์"].map((d, i) => (
                <div key={i} className="text-center text-xs font-bold text-slate-400 uppercase tracking-widest pb-2">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-3">
              {/* Empty spaces for first week */}
              {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                <div key={`empty-${i}`} className="h-24 md:h-32 rounded-2xl bg-slate-50/30 border border-dashed border-slate-100" />
              ))}

              {/* Day cells */}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const day = i + 1;
                const amount = dailyExpense[day] || 0;
                const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear();

                return (
                  <div 
                    key={day} 
                    className={`h-24 md:h-32 p-3 rounded-2xl border transition-all duration-300 group cursor-pointer flex flex-col justify-between relative
                      ${getHeatColor(amount)}
                      ${isToday ? 'ring-2 ring-[#19A7CE]  ring-offset-1' : ''}
                      hover:scale-[1.02] hover:shadow-lg
                    `}
                  >
                    <div className="flex justify-between items-start">
                      <span className={`text-sm md:text-base font-bold ${amount > 4000 ? 'text-white' : 'text-slate-600'}`}>
                        {day}
                      </span>
                      {amount > 0 && <ArrowUpRight size={14} className={amount > 4000 ? 'text-white/70' : 'text-indigo-400'} />}
                    </div>

                    {amount > 0 ? (
                      <div className="flex flex-col">
                        <span className="text-[10px] md:text-xs opacity-70 font-medium uppercase">รายจ่าย</span>
                        <span className="text-xs md:text-sm font-black tracking-tight">
                          ฿{amount.toLocaleString()}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[10px] text-slate-300 font-medium italic opacity-0 group-hover:opacity-100 transition-opacity">No Record</span>
                    )}

                    {isToday && (
                      <span className="absolute -top-1 -right-1 flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#46c6c6] opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-[#46c6c6]"></span>
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}