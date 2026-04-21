'use client';

import { useState } from 'react';
import OverviewPage from './OverviewPage';
import InvoicePage from './InvoicePage';
import RecieptPage from './RecieptPage';
import ChequePage from './ChequePage';

type IncomeSubTab = 'overview' | 'invoice' | 'receipt' | 'cheque';

const subTabs: { key: IncomeSubTab; label: string }[] = [
  { key: 'overview', label: 'ภาพรวมรายรับ' },
  { key: 'invoice', label: 'ใบแจ้งหนี้' },
  { key: 'receipt', label: 'ใบเสร็จรับเงิน' },
  { key: 'cheque', label: 'เช็ครับ' },
];

export default function IncomeTab({ businessId }: { businessId: string }) {
  const [activeSubTab, setActiveSubTab] = useState<IncomeSubTab>('overview');

  return (
    <div className="space-y-4">
      {/* Sub-tab navigation */}
      <div className="flex gap-2 border-b border-gray-200 pb-0">
        {subTabs.map((tab) => {
          const isActive = activeSubTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveSubTab(tab.key)}
              className={`relative px-5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'text-teal-700 font-bold'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              {tab.label}
              {isActive && (
                <div className="absolute left-0 right-0 bottom-0 h-[2px] bg-teal-600 rounded-t-full" />
              )}
            </button>
          );
        })}
      </div>

      {/* Sub-tab content */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm min-h-[400px]">
        {activeSubTab === 'overview' && <OverviewPage businessId={businessId} />}
        {activeSubTab === 'invoice' && <InvoicePage businessId={businessId} />}
        {activeSubTab === 'receipt' && <RecieptPage businessId={businessId} />}
        {activeSubTab === 'cheque' && <ChequePage businessId={businessId} />}
      </div>
    </div>
  );
}
