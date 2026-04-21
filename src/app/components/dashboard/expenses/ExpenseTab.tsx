'use client';

import { useState } from 'react';
import OverviewPage from './OverviewPage';
import ExpenseListPage from './ExpenseListPage';
import ChequePage from './ChequePage';

interface ExpenseTabProps {
  businessId: string;
}

type ExpenseSubTab = 'overview' | 'expense' | 'cheque';

const subTabs: { key: ExpenseSubTab; label: string }[] = [
  { key: 'overview', label: 'ภาพรวมรายจ่าย' },
  { key: 'expense', label: 'ค่าใช้จ่าย' },
  { key: 'cheque', label: 'เช็คจ่าย' },
];

export default function ExpenseTab({ businessId }: ExpenseTabProps) {
  const [activeSubTab, setActiveSubTab] = useState<ExpenseSubTab>('overview');

  return (
    <div className="space-y-4">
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
                <div className="absolute left-0 right-0 bottom-0 h-0.5 bg-teal-600 rounded-t-full" />
              )}
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm min-h-[400px]">
        {activeSubTab === 'overview' && <OverviewPage businessId={businessId} />}
        {activeSubTab === 'expense' && <ExpenseListPage businessId={businessId} />}
        {activeSubTab === 'cheque' && <ChequePage businessId={businessId} />}
      </div>
    </div>
  );
}
