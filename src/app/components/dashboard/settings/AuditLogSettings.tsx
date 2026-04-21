'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  History,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Filter,
  Search,
  Clock3,
  User,
  Activity,
} from 'lucide-react';

type AuditLog = {
  id: string;
  userId: string | null;
  userEmail: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  detail: string | null;
  createdAt: string;
};

const ACTION_LABELS: Record<string, { label: string; color: string }> = {
  CREATE:    { label: 'สร้าง',     color: 'bg-emerald-100 text-emerald-700' },
  UPDATE:    { label: 'แก้ไข',    color: 'bg-blue-100 text-blue-700' },
  DELETE:    { label: 'ลบ',        color: 'bg-rose-100 text-rose-700' },
  RECONCILE: { label: 'กระทบยอด', color: 'bg-purple-100 text-purple-700' },
};

const ENTITY_LABELS: Record<string, string> = {
  Receipt:          'ใบเสร็จรับเงิน',
  Invoice:          'ใบแจ้งหนี้',
  Expense:          'รายจ่าย',
  Cheque:           'เช็ครับ',
  ExpenseCheque:    'เช็คจ่าย',
  FinancialAccount: 'บัญชีการเงิน',
  ReconcileHistory: 'กระทบยอด',
};

const PAGE_SIZE = 20;

export default function AuditLogSettings({
  businessId,
}: {
  businessId: string;
}) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [filterEntity, setFilterEntity] = useState('');
  const [filterAction, setFilterAction] = useState('');
  const [keyword, setKeyword] = useState('');

  const fetchLogs = useCallback(async () => {
    if (!businessId) return;
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        businessId,
        page: String(page),
        limit: String(PAGE_SIZE),
      });
      if (filterEntity) params.set('entity', filterEntity);
      if (filterAction) params.set('action', filterAction);

      const res = await fetch(`/api/audit-logs?${params.toString()}`);
      if (!res.ok) throw new Error('โหลดข้อมูลไม่สำเร็จ');
      const data = await res.json();
      setLogs(data.logs ?? []);
      setTotal(data.total ?? 0);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [businessId, page, filterEntity, filterAction]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // Reset to page 1 when filters change
  const handleFilterChange = (setter: (v: string) => void) => (e: React.ChangeEvent<HTMLSelectElement>) => {
    setter(e.target.value);
    setPage(1);
  };

  const filteredLogs = logs.filter((log) => {
    if (!keyword.trim()) return true;
    const q = keyword.trim().toLowerCase();
    return [
      log.userEmail ?? '',
      log.action,
      log.entity,
      log.entityId ?? '',
      log.detail ?? '',
    ].some((value) => value.toLowerCase().includes(q));
  });

  const counts = filteredLogs.reduce(
    (acc, log) => {
      acc.total += 1;
      if (log.action === 'CREATE') acc.created += 1;
      if (log.action === 'UPDATE') acc.updated += 1;
      if (log.action === 'DELETE') acc.deleted += 1;
      if (log.action === 'RECONCILE') acc.reconciled += 1;
      return acc;
    },
    { total: 0, created: 0, updated: 0, deleted: 0, reconciled: 0 }
  );

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const startRow = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endRow = Math.min(total, page * PAGE_SIZE);

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleString('th-TH', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-linear-to-r from-slate-900 via-slate-800 to-cyan-900 p-5 text-white shadow-lg sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white/10 p-2.5 ring-1 ring-white/15">
            <History className="text-white" size={20} />
          </div>
          <div>
            <h2 className="text-base font-bold">ประวัติการใช้งาน</h2>
            <p className="text-xs text-white/80">บันทึกทุกความเคลื่อนไหวในระบบ (Audit Log)</p>
          </div>
        </div>
        <button
          onClick={fetchLogs}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/10 px-3 py-1.5 text-sm text-white hover:bg-white/20 transition disabled:opacity-50"
        >
          <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
          รีเฟรช
        </button>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatChip icon={Activity} label="ในหน้านี้" value={counts.total} tone="slate" />
        <StatChip icon={Clock3} label="สร้าง" value={counts.created} tone="green" />
        <StatChip icon={Clock3} label="แก้ไข" value={counts.updated} tone="blue" />
        <StatChip icon={Clock3} label="ลบ" value={counts.deleted} tone="rose" />
        <StatChip icon={Clock3} label="กระทบยอด" value={counts.reconciled} tone="purple" />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
        <Filter size={16} className="text-slate-400" />
        <div className="relative min-w-[220px] grow sm:grow-0">
          <Search size={14} className="pointer-events-none absolute left-3 top-2.5 text-slate-400" />
          <input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="ค้นหาด้วยผู้ใช้, ประเภท, รายละเอียด..."
            className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <select
          value={filterEntity}
          onChange={handleFilterChange(setFilterEntity)}
          className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-700"
        >
          <option value="">ประเภทรายการทั้งหมด</option>
          {Object.entries(ENTITY_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
        <select
          value={filterAction}
          onChange={handleFilterChange(setFilterAction)}
          className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-700"
        >
          <option value="">การกระทำทั้งหมด</option>
          {Object.entries(ACTION_LABELS).map(([key, { label }]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
        {(filterEntity || filterAction) && (
          <button
            onClick={() => {
              setFilterEntity('');
              setFilterAction('');
              setKeyword('');
              setPage(1);
            }}
            className="text-xs text-rose-500 hover:underline"
          >
            ล้างตัวกรอง
          </button>
        )}
        <span className="ml-auto text-xs text-slate-500">
          ทั้งหมด {total.toLocaleString()} รายการ | แสดง {startRow.toLocaleString()}-{endRow.toLocaleString()}
        </span>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-slate-500 text-sm gap-2">
            <RefreshCw size={16} className="animate-spin" />
            กำลังโหลด...
          </div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400 gap-2">
            <History size={36} className="opacity-30" />
            <p className="text-sm">ยังไม่มีประวัติการใช้งาน</p>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400 gap-2">
            <Search size={32} className="opacity-35" />
            <p className="text-sm">ไม่พบรายการที่ตรงกับคำค้นหา</p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 whitespace-nowrap">วันเวลา</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 whitespace-nowrap">ผู้ใช้งาน</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 whitespace-nowrap">การกระทำ</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 whitespace-nowrap">ประเภท</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">รายละเอียด</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((log) => {
                  const actionMeta = ACTION_LABELS[log.action] ?? { label: log.action, color: 'bg-slate-100 text-slate-700' };
                  const entityLabel = ENTITY_LABELS[log.entity] ?? log.entity;
                  return (
                    <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap text-xs">
                        {formatDate(log.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                        {log.userEmail ?? (
                          <span className="text-slate-400 italic">ไม่ระบุ</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${actionMeta.color}`}>
                          {actionMeta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{entityLabel}</td>
                      <td className="px-4 py-3 text-slate-500">
                        <p className="max-w-md truncate">{log.detail ?? '—'}</p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-slate-100 md:hidden">
              {filteredLogs.map((log) => {
                const actionMeta = ACTION_LABELS[log.action] ?? { label: log.action, color: 'bg-slate-100 text-slate-700' };
                const entityLabel = ENTITY_LABELS[log.entity] ?? log.entity;
                return (
                  <article key={log.id} className="space-y-2 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Clock3 size={13} />
                        {formatDate(log.createdAt)}
                      </p>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${actionMeta.color}`}>
                        {actionMeta.label}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-800">{entityLabel}</p>
                    <p className="flex items-center gap-1.5 text-xs text-slate-500">
                      <User size={13} />
                      {log.userEmail || 'ไม่ระบุผู้ใช้งาน'}
                    </p>
                    <p className="text-sm text-slate-600">{log.detail || '—'}</p>
                  </article>
                );
              })}
            </div>
          </>
        )}

        {/* Pagination */}
        {!isLoading && totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="flex items-center gap-1 text-sm text-slate-600 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 transition"
            >
              <ChevronLeft size={14} /> ก่อนหน้า
            </button>
            <span className="text-xs text-slate-500">
              หน้า {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="flex items-center gap-1 text-sm text-slate-600 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 transition"
            >
              ถัดไป <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function StatChip({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  value: number;
  tone: 'slate' | 'green' | 'blue' | 'rose' | 'purple';
}) {
  const toneMap: Record<typeof tone, string> = {
    slate: 'border-slate-200 bg-slate-50 text-slate-700',
    green: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    blue: 'border-sky-200 bg-sky-50 text-sky-700',
    rose: 'border-rose-200 bg-rose-50 text-rose-700',
    purple: 'border-violet-200 bg-violet-50 text-violet-700',
  };

  return (
    <div className={`rounded-xl border p-3 ${toneMap[tone]}`}>
      <p className="mb-1 flex items-center gap-1.5 text-xs font-medium opacity-90">
        <Icon size={13} /> {label}
      </p>
      <p className="text-lg font-bold leading-none">{value.toLocaleString()}</p>
    </div>
  );
}
