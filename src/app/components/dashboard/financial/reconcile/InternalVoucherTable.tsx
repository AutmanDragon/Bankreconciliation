"use client";

interface Voucher {
  id: string;
  no: string;
  date: string;
  amount: number;
  status?: string;
  description?: string;
  source?: string;
}

export default function InternalVoucherTable({ 
  data, 
  selectedIds, 
  onToggle 
}: { 
  data: Voucher[], 
  selectedIds: string[], 
  onToggle: (item: Voucher) => void 
}) {
  return (
    <div className="flex flex-col h-full border border-slate-200 rounded-xl bg-white shadow-sm overflow-hidden">
      {/* Header Section */}
      <div className="bg-white p-4 border-b border-slate-100 flex justify-between items-center">
        <h3 className="text-slate-800 font-bold flex items-center gap-2">
          <span className="w-2 h-5 bg-emerald-500 rounded-full"></span>
          ใบสำคัญรับ/จ่าย (System Records)
        </h3>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md uppercase">
            {selectedIds.length} Selected
          </span>
        </div>
      </div>

      {/* Table Container */}
      <div className="flex-1 h-[500px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200">
        {data.length > 0 ? (
          <table className="w-full text-sm">
            <thead className="bg-slate-50/50 sticky top-0 backdrop-blur-sm z-10">
              <tr className="text-slate-500 uppercase text-[11px] tracking-wider">
                <th className="p-4 w-12 text-center">
                   <div className="w-4 h-4 mx-auto border-2 border-slate-300 rounded"></div>
                </th>
                <th className="p-4 font-semibold text-center">เลขที่เอกสาร</th>
                <th className="p-4 font-semibold">วันที่บันทึก</th>
                <th className="p-4 font-semibold text-right">จำนวนเงิน</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-slate-600">
              {data.map((item) => {
                const isSelected = selectedIds.includes(item.id);
                
                return (
                  <tr 
                    key={item.id} 
                    className={`group transition-all duration-150 cursor-pointer 
                      ${isSelected ? 'bg-emerald-50/60' : 'hover:bg-slate-50'}`}
                    onClick={() => onToggle(item)}
                  >
                    <td className="p-4">
                      <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all
                        ${isSelected 
                          ? 'border-emerald-500 bg-emerald-500 shadow-sm shadow-emerald-200' 
                          : 'border-slate-300 group-hover:border-emerald-400 bg-white'}`}>
                        {isSelected && (
                          <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={4}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full font-bold text-[12px] border border-blue-100 shadow-sm">
                        {item.no}
                      </span>
                    </td>
                    <td className="p-4">
                      <p className="font-medium">{item.date}</p>
                      <p className="text-[10px] text-slate-400">{item.source || 'Recorded'}</p>
                    </td>
                    <td className="p-4 text-right">
                      <p className="mb-1 text-left text-xs text-slate-400">{item.description || '-'}</p>
                      <span className={`text-base font-black ${item.amount >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {item.amount > 0 ? '+' : ''}{item.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 space-y-3">
            <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center border border-slate-100">📄</div>
            <div className="text-center">
              <p className="text-sm font-medium">ไม่พบใบสำคัญในระบบ</p>
              <p className="text-xs">กรุณาเลือกช่วงเวลาหรือสร้างรายการใหม่</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}