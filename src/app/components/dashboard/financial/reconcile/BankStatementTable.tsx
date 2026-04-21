"use client";

//BankStatementTable.tsx

interface Statement {
  id: string;
  date: string;
  description: string;
  amount: number;
  type?: 'credit' | 'debit'; // เพิ่ม type เพื่อแยกสีได้แม่นยำขึ้น
  status?: string;
  ref?: string | null;
}

export default function BankStatementTable({ 
  data, 
  selectedId, 
  onSelect 
}: { 
  data: Statement[], 
  selectedId: string | null, 
  onSelect: (item: Statement) => void 
}) {
  return (
    <div className="flex flex-col h-full border border-slate-200 rounded-xl bg-white shadow-sm overflow-hidden">
      {/* Header Section */}
      <div className="bg-white p-4 border-b border-slate-100 flex justify-between items-center">
        <h3 className="text-slate-800 font-bold flex items-center gap-2">
          <span className="w-2 h-5 bg-blue-500 rounded-full"></span>
          รายการจากธนาคาร (Statement)
        </h3>
        <span className="text-xs font-medium px-2 py-1 bg-slate-100 text-slate-500 rounded-lg">
          {data.length} รายการ
        </span>
      </div>

      {/* Table Container */}
      <div className="flex-1 h-[500px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200">
        {data.length > 0 ? (
          <table className="w-full text-sm">
            <thead className="bg-slate-50/50 sticky top-0 backdrop-blur-sm z-10">
              <tr className="text-slate-500 uppercase text-[11px] tracking-wider">
                <th className="p-4 w-12"></th>
                <th className="p-4 font-semibold">วันที่</th>
                <th className="p-4 font-semibold">รายละเอียดรายการ</th>
                <th className="p-4 font-semibold text-right">จำนวนเงิน</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {data.map((item) => {
                const isSelected = selectedId === item.id;
                const isPositive = item.amount >= 0;

                return (
                  <tr 
                    key={item.id} 
                    className={`group transition-all duration-200 cursor-pointer 
                      ${isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'}`}
                    onClick={() => onSelect(item)}
                  >
                    <td className="p-4 text-center">
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors
                        ${isSelected ? 'border-blue-500 bg-blue-500' : 'border-slate-300 group-hover:border-blue-400'}`}>
                        {isSelected && <div className="w-2 h-2 bg-white rounded-full"></div>}
                      </div>
                    </td>
                    <td className="p-4">
                      <p className="font-medium text-slate-700">{item.date}</p>
                      <p className="text-[10px] text-slate-400 uppercase">{item.status || 'POSTED'}</p>
                    </td>
                    <td className="p-4">
                      <p className="text-slate-600 font-medium">{item.description}</p>
                      <p className="text-xs text-slate-400">Ref: {item.ref || item.id.slice(0, 8)}</p>
                    </td>
                    <td className="p-4 text-right">
                      <span className={`text-base font-bold ${isPositive ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {isPositive ? '+' : ''}{item.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 space-y-2">
            <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center">🏦</div>
            <p className="text-sm">ไม่พบข้อมูลรายการธนาคาร</p>
          </div>
        )}
      </div>
    </div>
  );
}