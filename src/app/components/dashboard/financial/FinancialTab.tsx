'use client';

import { useState, useEffect, useCallback, useMemo } from "react";
import { ShieldAlert, Loader2 } from "lucide-react";
import ExcelJS from "exceljs";
import AccountCard from "./AccountCard";
import AddAccountModal from "./AddAccountModal";
import AccountStatement from "./AccountStatement";
import BankStatementTable from "./reconcile/BankStatementTable";
import InternalVoucherTable from "./reconcile/InternalVoucherTable";
import ReconcileSummaryBar from "./reconcile/ReconcileSummaryBar";
import ReconciledHistoryTable from "./reconcile/ReconciledHistoryTable";
import Swal from "sweetalert2";

export type Account = {
  id: string; // เปลี่ยนจาก number → string (cuid จาก DB)
  type: "cash" | "bank" | "ewallet" | "advance";
  name: string;
  code: string;
  amount: number;          // initialBalance — ใช้ในการคำนวณ running balance
  currentBalance?: number; // ยอดคงเหลือจริง = initialBalance + Σ transactions
  icon: string;
  bankName?: string;
  accountNumber?: string;
  provider?: string;
};

type ApiFinancialAccount = {
  id: string;
  type: "cash" | "bank" | "ewallet" | "advance";
  name: string;
  code: string;
  initialBalance: number;
  currentBalance: number;
  icon: string;
  bankName?: string;
  accountNumber?: string;
  provider?: string;
};

type ApiFinancialTransaction = {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: "IN" | "OUT";
  status: string;
  ref?: string | null;
};

type ApiReceipt = {
  id: string;
  code: string;
  customerName?: string | null;
  paymentAccountId?: string | null;
  totalAmount: number;
  status: "draft" | "paid";
  date: string;
  paymentDate?: string | null;
  rvNumber?: string | null;
  invoice?: {
    id: string;
    invoiceNo: string;
  } | null;
};

type ApiCheque = {
  id: string;
  payDate: string;
  payee: string;
  amount: number;
  bankName: string;
  chequeNumber: string;
  status: "pending" | "cleared";
  receivedDate?: string | null;
  receiveAccountId?: string | null;
  receiptNumber?: string | null;
};

type ApiExpensePayment = {
  id: string;
  amount: number;
  date: string;
  account: string;
  pvCode: string;
  note?: string | null;
};

type ApiExpense = {
  id: string;
  code: string;
  vendor: string;
  total: number;
  paid: number;
  status: "unpaid" | "partial" | "paid";
  date: string;
  payments: ApiExpensePayment[];
};

type ApiExpenseCheque = {
  id: string;
  payDate: string;
  payee: string;
  amount: number;
  status: "pending" | "paid";
  paymentDate?: string | null;
  paymentVoucherNumber?: string | null;
  chequeNumber: string;
  cutChannelId: string;
};

type ApiReconcilePayload = {
  transactions: ApiFinancialTransaction[];
  receipts: ApiReceipt[];
  cheques: ApiCheque[];
  expenses: ApiExpense[];
  expenseCheques: ApiExpenseCheque[];
  reconciledVoucherIds: string[];
};

type SectionProps = {
  accounts: Account[];
  onDelete: (id: string) => void;
  onEdit: (account: Account) => void;
  onViewStatement: (account: Account) => void;
  isAdmin: boolean;
};

type CashSectionProps = SectionProps & {
  onAddAccount: () => void;
};

type ReconciledItem = {
  id: string;
  matchDate: string;
  statementDesc: string;
  voucherNo: string;
  amount: number;
  bankDate?: string;
  bankAmount?: number;
  refNo?: string;
  bookDate?: string;
  description?: string;
  bookAmount?: number;
  statementId?: string;
  voucherId?: string;
  type?: "auto" | "manual";
  accountId?: string;
};

type Statement = {
  id: string;
  date: string;
  description: string;
  amount: number;
  sortDate?: string;
  type?: "credit" | "debit";
  status?: string;
  ref?: string | null;
};

type Voucher = {
  id: string;
  no: string;
  date: string;
  amount: number;
  sortDate?: string;
  status?: string;
  description?: string;
  source?: string;
};

type TabKey = "cash" | "advance" | "reconcile" | "reconciled";

const tabs = [
  { key: "cash", label: "เงินสด / ธนาคาร / e-Wallet" },
  { key: "advance", label: "สำรองรับจ่าย" },
  { key: "reconcile", label: "กระทบยอด" },
  { key: "reconciled", label: "กระทบยอดแล้ว" },
] as const;

export default function FinancialTab({ businessId, userRole }: { businessId: string; userRole?: string }) {
  const isAdmin = ['ADMIN', 'USER'].includes((userRole || '').toUpperCase());

  const [activeTab, setActiveTab] = useState<TabKey>("cash");
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [reconciledHistory, setReconciledHistory] = useState<ReconciledItem[]>([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [viewingStatementFor, setViewingStatementFor] = useState<Account | null>(null);

  // ---- ดึงข้อมูลบัญชีจาก DB ----
  const fetchAccounts = useCallback(async () => {
    if (!businessId) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/financial-accounts?businessId=${businessId}`);
      if (!res.ok) throw new Error('โหลดข้อมูลไม่สำเร็จ');
      const data = (await res.json()) as ApiFinancialAccount[];
      // amount = initialBalance (ใช้คำนวณ running balance)
      // currentBalance = ยอดจริงรวม transactions ทั้งหมด
      setAccounts(data.map((a) => ({ ...a, amount: a.initialBalance, currentBalance: a.currentBalance ?? a.initialBalance })));
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  // ---- ดึงประวัติกระทบยอดจาก DB ----
  const fetchReconciledHistory = useCallback(async () => {
    if (!businessId) return;
    setIsHistoryLoading(true);
    try {
      const res = await fetch(`/api/reconcile-history?businessId=${businessId}`);
      if (!res.ok) return;
      const data = (await res.json()) as Array<{
        id: string;
        matchDate: string;
        statementDesc: string;
        voucherNo: string;
        amount: number;
        statementId: string;
        voucherId: string;
        type: string;
        accountId: string;
      }>;
      setReconciledHistory(
        data.map((item) => ({
          id: item.id,
          matchDate: new Date(item.matchDate).toLocaleDateString("th-TH", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }),
          statementDesc: item.statementDesc,
          voucherNo: item.voucherNo,
          amount: Number(item.amount),
          bankDate: new Date(item.matchDate).toLocaleDateString("th-TH", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }),
          bankAmount: Number(item.amount),
          refNo: item.voucherNo,
          bookDate: new Date(item.matchDate).toLocaleDateString("th-TH", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }),
          description: item.statementDesc,
          bookAmount: Number(item.amount),
          statementId: item.statementId,
          voucherId: item.voucherId,
          type: item.type as "auto" | "manual",
          accountId: item.accountId,
        }))
      );
    } catch (err) {
      console.error('fetchReconciledHistory:', err);
    } finally {
      setIsHistoryLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    fetchReconciledHistory();
  }, [fetchReconciledHistory]);

  // ---- เพิ่ม / แก้ไขบัญชี ----
  const handleAddAccount = async (account: Account) => {
    if (!isAdmin) return;
    try {
      if (editingAccount) {
        // UPDATE
        const res = await fetch('/api/financial-accounts', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...account, id: editingAccount.id, initialBalance: account.amount }),
        });
        if (!res.ok) throw new Error('แก้ไขไม่สำเร็จ');
      } else {
        // CREATE
        const res = await fetch('/api/financial-accounts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...account, businessId, initialBalance: account.amount }),
        });
        if (!res.ok) throw new Error('เพิ่มไม่สำเร็จ');
      }
      await fetchAccounts();
      setEditingAccount(null);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'เกิดข้อผิดพลาด';
      Swal.fire('เกิดข้อผิดพลาด', message, 'error');
    }
  };

  // ---- ลบบัญชี ----
  const handleDeleteAccount = async (id: string) => {
    if (!isAdmin) return;
    const result = await Swal.fire({
      title: 'ลบบัญชีนี้หรือไม่?',
      text: 'รายการโอนเงินทั้งหมดของบัญชีนี้จะถูกลบด้วย',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#9ca3af',
      confirmButtonText: 'ใช่, ลบทิ้ง',
      cancelButtonText: 'ยกเลิก',
    });
    if (!result.isConfirmed) return;

    try {
      const res = await fetch(`/api/financial-accounts?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('ลบไม่สำเร็จ');
      await fetchAccounts();
      Swal.fire({ title: 'ลบสำเร็จ', icon: 'success', timer: 1500, showConfirmButton: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'เกิดข้อผิดพลาด';
      Swal.fire('เกิดข้อผิดพลาด', message, 'error');
    }
  };

  const handleEditAccount = (account: Account) => {
    if (!isAdmin) return;
    setEditingAccount(account);
    setIsModalOpen(true);
  };

  // ---- แสดงหน้า Statement ----
  if (viewingStatementFor) {
    return (
      <div className="w-full bg-transparent min-h-screen animate-fade-in pt-2">
        <AccountStatement
          account={viewingStatementFor}
          isAdmin={isAdmin}
          onBack={() => setViewingStatementFor(null)}
          onAccountUpdated={fetchAccounts}
        />
      </div>
    );
  }

  return (
    <div className="w-full bg-transparent min-h-screen animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4 mb-6">
        <div>
          <h3 className="text-xl font-bold text-gray-900 tracking-tight">บัญชีการเงิน</h3>
          <p className="text-sm font-medium text-gray-500 mt-1">จัดการสมุดบัญชีธนาคารและเงินสดของกิจการ</p>
        </div>
      </div>

      {!isAdmin && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 mb-6">
          <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-amber-800">สิทธิ์ผู้ใช้งาน</h4>
            <p className="text-xs text-amber-700 mt-1">คุณสามารถดูข้อมูล และบันทึกรายการฝาก/ถอน ได้ตามปกติ แต่การเพิ่ม แก้ไข หรือลบบัญชีการเงิน สงวนสิทธิ์สำหรับผู้ดูแลระบบ (Admin)</p>
          </div>
        </div>
      )}

      <AddAccountModal
        open={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingAccount(null); }}
        onAddAccount={handleAddAccount}
        editingAccount={editingAccount}
        accounts={accounts}
      />

      <div className="border-b border-gray-200 bg-white rounded-t-xl px-2 pt-2">
        <div className="flex overflow-x-auto no-scrollbar">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className="relative px-6 py-3 text-sm font-medium text-center transition-colors whitespace-nowrap"
              >
                <span className={isActive ? "text-teal-700 font-bold" : "text-gray-500 hover:text-gray-800"}>
                  {tab.label}
                </span>
                {isActive && <div className="absolute left-0 right-0 bottom-0 h-0.5 bg-teal-600 rounded-t-full" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-6 bg-white rounded-b-xl border border-t-0 border-gray-200 shadow-sm min-h-[400px]">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-gray-400">
            <Loader2 className="w-8 h-8 animate-spin text-teal-500 mb-3" />
            <p className="text-sm font-medium">กำลังโหลดข้อมูลบัญชี...</p>
          </div>
        ) : (
          <>
            {activeTab === "cash" && (
              <CashSection
                accounts={accounts}
                onAddAccount={() => setIsModalOpen(true)}
                onDelete={handleDeleteAccount}
                onEdit={handleEditAccount}
                onViewStatement={(acc: Account) => setViewingStatementFor(acc)}
                isAdmin={isAdmin}
              />
            )}
            {activeTab === "advance" && (
              <AdvanceSection
                accounts={accounts}
                onDelete={handleDeleteAccount}
                onEdit={handleEditAccount}
                onViewStatement={(acc: Account) => setViewingStatementFor(acc)}
                isAdmin={isAdmin}
              />
            )}
            {activeTab === "reconcile" && (
              <ReconcileSection
                businessId={businessId}
                accounts={accounts}
                onAppendHistory={(rows) => setReconciledHistory((prev) => [...rows, ...prev])}
              />
            )}
            {activeTab === "reconciled" && (
              <ReconciledSection data={reconciledHistory} accounts={accounts} isLoading={isHistoryLoading} />
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ========================= Sections ========================= */

function CashSection({ accounts, onAddAccount, onDelete, onEdit, onViewStatement, isAdmin }: CashSectionProps) {
  const cashAccounts = accounts.filter((a: Account) => a.type === "cash");
  const bankAccounts = accounts.filter((a: Account) => a.type === "bank");
  const ewalletAccounts = accounts.filter((a: Account) => a.type === "ewallet");

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-2 border-b border-gray-100 pb-4">
        <h2 className="text-lg font-bold text-gray-800">เงินสด / ธนาคาร / E-Wallet</h2>
        {isAdmin && (
          <button onClick={onAddAccount} className="bg-teal-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm hover:bg-teal-700 transition-all active:scale-95">
            + เพิ่มช่องทางการเงิน
          </button>
        )}
      </div>

      <div>
        <h3 className="text-base font-bold text-gray-700 mb-4 flex items-center gap-2"><span className="w-1.5 h-5 bg-teal-500 rounded-full"></span>เงินสด</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cashAccounts.map((account: Account) => (
            <AccountCard key={account.id} account={account} onDelete={onDelete} onEdit={onEdit} onViewStatement={onViewStatement} isAdmin={isAdmin} />
          ))}
          {cashAccounts.length === 0 && <p className="text-sm text-gray-400 p-4 bg-gray-50 rounded-xl border border-dashed border-gray-200">ยังไม่มีบัญชีเงินสด</p>}
        </div>
      </div>

      <div>
        <h3 className="text-base font-bold text-gray-700 mb-4 flex items-center gap-2"><span className="w-1.5 h-5 bg-blue-500 rounded-full"></span>เงินฝากธนาคาร</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {bankAccounts.map((account: Account) => (
            <AccountCard key={account.id} account={account} onDelete={onDelete} onEdit={onEdit} onViewStatement={onViewStatement} isAdmin={isAdmin} />
          ))}
          {bankAccounts.length === 0 && <p className="text-sm text-gray-400 p-4 bg-gray-50 rounded-xl border border-dashed border-gray-200">ยังไม่มีบัญชีเงินฝากธนาคาร</p>}
        </div>
      </div>

      <div>
        <h3 className="text-base font-bold text-gray-700 mb-4 flex items-center gap-2"><span className="w-1.5 h-5 bg-purple-500 rounded-full"></span>E-Wallet</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ewalletAccounts.map((account: Account) => (
            <AccountCard key={account.id} account={account} onDelete={onDelete} onEdit={onEdit} onViewStatement={onViewStatement} isAdmin={isAdmin} />
          ))}
          {ewalletAccounts.length === 0 && <p className="text-sm text-gray-400 p-4 bg-gray-50 rounded-xl border border-dashed border-gray-200">ยังไม่มีบัญชี E-Wallet</p>}
        </div>
      </div>
    </div>
  );
}

function AdvanceSection({ accounts, onDelete, onEdit, onViewStatement, isAdmin }: SectionProps) {
  const advanceAccounts = accounts.filter((a: Account) => a.type === "advance");

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 border-b border-gray-100 pb-4">
        <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2"><span className="w-1.5 h-5 bg-amber-500 rounded-full"></span>สำรองรับจ่าย</h3>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {advanceAccounts.map((account: Account) => (
          <AccountCard key={account.id} account={account} onDelete={onDelete} onEdit={onEdit} onViewStatement={onViewStatement} isAdmin={isAdmin} />
        ))}
        {advanceAccounts.length === 0 && <p className="text-sm text-gray-400 p-4 bg-gray-50 rounded-xl border border-dashed border-gray-200">ยังไม่มีบัญชีสำรองรับจ่าย</p>}
      </div>
    </div>
  );
}

function ReconcileSection({
  businessId,
  accounts,
  onAppendHistory,
}: {
  businessId: string;
  accounts: Account[];
  onAppendHistory: (rows: ReconciledItem[]) => void;
}) {
  const [statementData, setStatementData] = useState<Statement[]>([]);
  const [voucherData, setVoucherData] = useState<Voucher[]>([]);
  const [selectedBank, setSelectedBank] = useState("");
  const [selectedStatementId, setSelectedStatementId] = useState<string | null>(null);
  const [selectedVoucherIds, setSelectedVoucherIds] = useState<string[]>([]);
  const [isReconLoading, setIsReconLoading] = useState(false);

  const availableAccounts = useMemo(
    () => accounts.filter((account) => ["cash", "bank", "ewallet", "advance"].includes(account.type)),
    [accounts]
  );
  const selectedAccount = useMemo(
    () => availableAccounts.find((account) => account.id === selectedBank) ?? null,
    [availableAccounts, selectedBank]
  );
  const selectedAccountName = selectedAccount?.name ?? "";
  const selectedAccountCode = selectedAccount?.code ?? "";

  const formatDate = (value?: string | Date | null) => {
    if (!value) return "-";

    return new Date(value).toLocaleDateString("th-TH", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  };

  const formatAccountLabel = (account: Account) => {
    const suffix = account.accountNumber ? ` - ${account.accountNumber}` : "";
    return `${account.name}${suffix}`;
  };

  const readErrorMessage = async (response: Response) => {
    try {
      const data = (await response.json()) as { message?: string; error?: string };
      return data.message || data.error || response.statusText;
    } catch {
      return response.statusText;
    }
  };

  useEffect(() => {
    if (!availableAccounts.length) {
      setSelectedBank("");
      return;
    }

    if (!selectedBank || !availableAccounts.some((account) => account.id === selectedBank)) {
      setSelectedBank(availableAccounts[0].id);
    }
  }, [availableAccounts, selectedBank]);

  useEffect(() => {
    if (!businessId || !selectedBank) {
      setStatementData([]);
      setVoucherData([]);
      return;
    }

    let ignore = false;

    const loadReconcileData = async () => {
      setIsReconLoading(true);

      try {
        const reconcileRes = await fetch(`/api/reconcile?businessId=${businessId}&accountId=${selectedBank}`);

        if (!reconcileRes.ok) {
          const message = await readErrorMessage(reconcileRes);
          throw new Error(`โหลดข้อมูลกระทบยอดไม่สำเร็จ (${reconcileRes.status}): ${message}`);
        }

        const { transactions, receipts, cheques, expenses, expenseCheques, reconciledVoucherIds } =
          (await reconcileRes.json()) as ApiReconcilePayload;

        if (ignore) {
          return;
        }

        const reconciledVoucherSet = new Set(reconciledVoucherIds);

        const nextStatements: Statement[] = transactions
          .filter((transaction) => transaction.status !== "INITIAL" && transaction.status !== "RECONCILED")
          .map((transaction) => ({
            id: transaction.id,
            date: formatDate(transaction.date),
            description: transaction.description,
            amount: Number(transaction.amount),
            sortDate: transaction.date,
            type: Number(transaction.amount) >= 0 ? "credit" : "debit",
            status: transaction.status,
            ref: transaction.ref ?? null,
          }));

        const receiptRecords: Voucher[] = receipts
          .filter((receipt) => receipt.status === "paid" && receipt.paymentAccountId === selectedBank && !reconciledVoucherSet.has(`receipt-${receipt.id}`))
          .map((receipt) => ({
            id: `receipt-${receipt.id}`,
            no: receipt.rvNumber || receipt.code,
            date: formatDate(receipt.paymentDate || receipt.date),
            amount: Number(receipt.totalAmount),
            sortDate: receipt.paymentDate || receipt.date,
            status: receipt.status,
            source: receipt.invoice?.invoiceNo ? "ใบแจ้งหนี้/ใบเสร็จรับเงิน" : "ใบเสร็จรับเงิน",
            description: [receipt.invoice?.invoiceNo, receipt.customerName].filter(Boolean).join(" • ") || "รับชำระเงิน",
          }));

        const receivedChequeRecords: Voucher[] = cheques
          .filter((cheque) => cheque.status === "cleared" && cheque.receiveAccountId === selectedBank && !reconciledVoucherSet.has(`cheque-${cheque.id}`))
          .map((cheque) => ({
            id: `cheque-${cheque.id}`,
            no: cheque.receiptNumber || cheque.chequeNumber,
            date: formatDate(cheque.receivedDate || cheque.payDate),
            amount: Number(cheque.amount),
            sortDate: cheque.receivedDate || cheque.payDate,
            status: cheque.status,
            source: "เช็ครับ",
            description: `${cheque.payee} • ${cheque.bankName}`,
          }));

        const expensePaymentRecords: Voucher[] = expenses.flatMap((expense) =>
          expense.payments
            .filter(
              (payment) =>
                (payment.account === selectedAccountName || payment.account === selectedAccountCode) &&
                !reconciledVoucherSet.has(`expense-payment-${payment.id}`)
            )
            .map((payment) => ({
              id: `expense-payment-${payment.id}`,
              no: payment.pvCode,
              date: formatDate(payment.date),
              amount: -Math.abs(Number(payment.amount)),
              sortDate: payment.date,
              status: expense.status,
              source: "ค่าใช้จ่าย",
              description: [expense.code, expense.vendor].filter(Boolean).join(" • "),
            }))
        );

        const expenseChequeRecords: Voucher[] = expenseCheques
          .filter((cheque) => cheque.status === "paid" && cheque.cutChannelId === selectedBank && !reconciledVoucherSet.has(`expense-cheque-${cheque.id}`))
          .map((cheque) => ({
            id: `expense-cheque-${cheque.id}`,
            no: cheque.paymentVoucherNumber || cheque.chequeNumber,
            date: formatDate(cheque.paymentDate || cheque.payDate),
            amount: -Math.abs(Number(cheque.amount)),
            sortDate: cheque.paymentDate || cheque.payDate,
            status: cheque.status,
            source: "เช็คจ่าย",
            description: cheque.payee,
          }));

        const nextVouchers = [
          ...receiptRecords,
          ...receivedChequeRecords,
          ...expensePaymentRecords,
          ...expenseChequeRecords,
        ].sort(
          (left, right) =>
            new Date(right.sortDate || 0).getTime() - new Date(left.sortDate || 0).getTime()
        );

        setStatementData(nextStatements);
        setVoucherData(nextVouchers);
        setSelectedStatementId(null);
        setSelectedVoucherIds([]);
      } catch (error) {
        console.error(error);
        setStatementData([]);
        setVoucherData([]);
      } finally {
        if (!ignore) {
          setIsReconLoading(false);
        }
      }
    };

    loadReconcileData();

    return () => {
      ignore = true;
    };
  }, [businessId, selectedAccountCode, selectedAccountName, selectedBank]);

  const selectedStatement = statementData.find((s) => s.id === selectedStatementId) || null;
  const selectedVouchers = voucherData.filter((v) => selectedVoucherIds.includes(v.id));

  const statementAmount = selectedStatement?.amount || 0;
  const vouchersTotal = selectedVouchers.reduce((sum, v) => sum + v.amount, 0);
  const AUTO_MATCH_EPSILON = 0.005;

  const findVoucherSubsetByAmount = (
    candidates: Voucher[],
    targetAmount: number,
    minItems: number
  ): Voucher[] | null => {
    const path: Voucher[] = [];

    const dfs = (startIndex: number, currentSum: number): Voucher[] | null => {
      if (Math.abs(currentSum - targetAmount) < AUTO_MATCH_EPSILON && path.length >= minItems) {
        return [...path];
      }

      if (startIndex >= candidates.length) {
        return null;
      }

      for (let i = startIndex; i < candidates.length; i += 1) {
        path.push(candidates[i]);
        const result = dfs(i + 1, currentSum + candidates[i].amount);
        if (result) {
          return result;
        }
        path.pop();
      }

      return null;
    };

    return dfs(0, 0);
  };

  const findAutoMatchVouchersForStatement = (
    statement: Statement,
    usedVoucherIds: Set<string>
  ): Voucher[] | null => {
    const sameDateVouchers = voucherData.filter(
      (voucher) => voucher.date === statement.date && !usedVoucherIds.has(voucher.id)
    );

    const exactMatch = sameDateVouchers.find(
      (voucher) => Math.abs(voucher.amount - statement.amount) < AUTO_MATCH_EPSILON
    );
    if (exactMatch) {
      return [exactMatch];
    }

    if (sameDateVouchers.length < 2) {
      return null;
    }

    return findVoucherSubsetByAmount(sameDateVouchers, statement.amount, 2);
  };

  const hasAutoMatch = statementData.some(
    (statement) => !!findAutoMatchVouchersForStatement(statement, new Set<string>())
  );

  const handleSelectStatement = (item: Statement) => {
    setSelectedStatementId(item.id);
    setSelectedVoucherIds([]);
  };

  const handleToggleVoucher = (item: Voucher) => {
    setSelectedVoucherIds((prev) =>
      prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id]
    );
  };

  // บันทึกประวัติกระทบยอดลง DB
  const persistReconcileHistory = async (rows: ReconciledItem[], type: "auto" | "manual") => {
    try {
      await fetch("/api/reconcile-history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId,
          accountId: selectedBank,
          type,
          items: rows.map((r) => ({
            statementId: r.statementId ?? r.id,
            voucherId: r.voucherId ?? r.id,
            statementDesc: r.statementDesc,
            voucherNo: r.voucherNo,
            amount: r.amount,
          })),
        }),
      });
    } catch (err) {
      console.error("persistReconcileHistory:", err);
    }
  };

  // อัพเดทสถานะ FinancialTransaction เป็น RECONCILED
  const markTransactionsReconciled = async (statementIds: string[]) => {
    try {
      await fetch("/api/financial-transactions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: statementIds, status: "RECONCILED" }),
      });
    } catch (err) {
      console.error("markTransactionsReconciled:", err);
    }
  };

  const handleAutoReconcile = async () => {
    const usedVoucherIds = new Set<string>();
    const matchedGroups: Array<{ statement: Statement; vouchers: Voucher[] }> = [];

    for (const statement of statementData) {
      const matchedVouchers = findAutoMatchVouchersForStatement(statement, usedVoucherIds);
      if (matchedVouchers) {
        for (const voucher of matchedVouchers) {
          usedVoucherIds.add(voucher.id);
        }
        matchedGroups.push({ statement, vouchers: matchedVouchers });
      }
    }

    if (matchedGroups.length === 0) {
      await Swal.fire("ไม่พบรายการที่ตรงกัน", "ยังไม่มีรายการที่ match แบบอัตโนมัติ", "info");
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const newRows: ReconciledItem[] = matchedGroups.flatMap(({ statement, vouchers }) =>
      vouchers.map((voucher) => ({
        id: `rc-auto-${statement.id}-${voucher.id}-${Date.now()}`,
        matchDate: today,
        statementDesc: statement.description,
        voucherNo: voucher.no,
        amount: voucher.amount,
        bankDate: statement.date,
        bankAmount: statement.amount,
        refNo: voucher.no,
        bookDate: voucher.date,
        description: voucher.description || statement.description,
        bookAmount: voucher.amount,
        statementId: statement.id,
        voucherId: voucher.id,
        type: "auto" as const,
        accountId: selectedBank,
      }))
    );

    await persistReconcileHistory(newRows, "auto");
    await markTransactionsReconciled(matchedGroups.map(({ statement }) => statement.id));
    onAppendHistory(newRows);

    const matchedStatementIds = new Set(matchedGroups.map(({ statement }) => statement.id));
    setStatementData((prev) => prev.filter((s) => !matchedStatementIds.has(s.id)));
    setVoucherData((prev) => prev.filter((v) => !usedVoucherIds.has(v.id)));
    setSelectedStatementId(null);
    setSelectedVoucherIds([]);

    const totalVouchers = newRows.length;
    const totalStatements = matchedGroups.length;
    await Swal.fire({
      icon: "success",
      title: "กระทบยอดอัตโนมัติสำเร็จ",
      text: totalStatements === totalVouchers
        ? `จับคู่แล้ว ${totalStatements} รายการ`
        : `จับคู่แล้ว ${totalStatements} รายการ Statement (${totalVouchers} ใบสำคัญ)`,
      timer: 1600,
      showConfirmButton: false,
    });
  };

  const handleConfirmReconcile = async () => {
    if (!selectedStatement || selectedVouchers.length === 0) {
      return;
    }

    if (statementAmount !== vouchersTotal) {
      await Swal.fire("ยอดเงินไม่ตรง", "ยอด Statement ต้องเท่ากับยอดรวมใบสำคัญ", "warning");
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const newRows: ReconciledItem[] = selectedVouchers.map((voucher) => ({
      id: `rc-${selectedStatement.id}-${voucher.id}-${Date.now()}`,
      matchDate: today,
      statementDesc: selectedStatement.description,
      voucherNo: voucher.no,
      amount: voucher.amount,
      bankDate: selectedStatement.date,
      bankAmount: selectedStatement.amount,
      refNo: voucher.no,
      bookDate: voucher.date,
      description: voucher.description || selectedStatement.description,
      bookAmount: voucher.amount,
      statementId: selectedStatement.id,
      voucherId: voucher.id,
      type: "manual",
      accountId: selectedBank,
    }));

    await persistReconcileHistory(newRows, "manual");
    await markTransactionsReconciled([selectedStatement.id]);
    onAppendHistory(newRows);
    setStatementData((prev) => prev.filter((s) => s.id !== selectedStatement.id));
    setVoucherData((prev) => prev.filter((v) => !selectedVoucherIds.includes(v.id)));
    setSelectedStatementId(null);
    setSelectedVoucherIds([]);

    await Swal.fire({
      icon: "success",
      title: "ยืนยันกระทบยอดสำเร็จ",
      text: `บันทึกรายการแล้ว ${newRows.length} รายการ`,
      timer: 1500,
      showConfirmButton: false,
    });
  };

  return (
    <div className="space-y-5 pb-32">
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-gray-700">บัญชีการเงิน:</span>
          <select
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-700 bg-white font-medium outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
            value={selectedBank}
            onChange={(e) => setSelectedBank(e.target.value)}
            disabled={!availableAccounts.length}
          >
            {availableAccounts.length === 0 && <option value="">ไม่พบบัญชีการเงิน</option>}
            {availableAccounts.map((account) => (
              <option key={account.id} value={account.id}>{formatAccountLabel(account)}</option>
            ))}
          </select>
        </div>

        <button
          disabled={!hasAutoMatch}
          onClick={handleAutoReconcile}
          className={`px-4 py-2 rounded-lg text-sm font-semibold border transition-colors ${
            hasAutoMatch
              ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
              : "bg-gray-50 text-gray-400 border-gray-200 cursor-not-allowed"
          }`}
        >
          กระทบยอดอัตโนมัติ
        </button>
      </div>

      {selectedAccount && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
          แสดงข้อมูลกระทบยอดของบัญชี <span className="font-semibold text-slate-800">{formatAccountLabel(selectedAccount)}</span>
        </div>
      )}

      {isReconLoading ? (
        <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-500">
          กำลังโหลดข้อมูลกระทบยอด...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <BankStatementTable
              data={statementData}
              selectedId={selectedStatementId}
              onSelect={handleSelectStatement}
            />

            <InternalVoucherTable
              data={voucherData}
              selectedIds={selectedVoucherIds}
              onToggle={handleToggleVoucher}
            />
          </div>
        </>
      )}

      <ReconcileSummaryBar
        statementAmount={statementAmount}
        vouchersTotal={vouchersTotal}
        onConfirm={handleConfirmReconcile}
      />
    </div>
  );
}

function ReconciledSection({
  data,
  accounts,
  isLoading,
}: {
  data: ReconciledItem[];
  accounts: Account[];
  isLoading?: boolean;
}) {
  const [isExporting, setIsExporting] = useState(false);

  const getAccountDisplay = (rows: ReconciledItem[]) => {
    const accountIds = Array.from(new Set(rows.map((row) => row.accountId).filter(Boolean))) as string[];
    if (accountIds.length !== 1) return "หลายบัญชี";
    const account = accounts.find((item) => item.id === accountIds[0]);
    if (!account) return "หลายบัญชี";
    return `${account.name}${account.accountNumber ? ` - ${account.accountNumber}` : ""}`;
  };

  const toDateValue = (value?: string) => {
    if (!value) return null;
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;

    const parts = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
    if (!parts) return null;
    const day = Number(parts[1]);
    const month = Number(parts[2]);
    let year = Number(parts[3]);
    if (year < 100) year += 2500;
    if (year > 2400) year -= 543;
    const date = new Date(year, month - 1, day);
    return Number.isNaN(date.getTime()) ? null : date;
  };

  const formatDateThai = (date: Date) =>
    date.toLocaleDateString("th-TH", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });

  const exportExcel = async () => {
    if (!data.length) {
      await Swal.fire("ไม่มีข้อมูล", "ยังไม่มีรายการกระทบยอดสำเร็จสำหรับการส่งออก", "info");
      return;
    }

    setIsExporting(true);
    try {
      let preparedBy = "ไม่ระบุ";
      try {
        const meRes = await fetch("/api/me");
        if (meRes.ok) {
          const me = (await meRes.json()) as { username?: string; email?: string };
          preparedBy = me.username || me.email || preparedBy;
        }
      } catch {
        // fallback เป็นไม่ระบุ
      }

      const accountDisplay = getAccountDisplay(data);
      const dateCandidates = data
        .map((item) => toDateValue(item.bankDate || item.matchDate))
        .filter((value): value is Date => value instanceof Date)
        .sort((a, b) => a.getTime() - b.getTime());

      const periodStart = dateCandidates.length ? formatDateThai(dateCandidates[0]) : "-";
      const periodEnd = dateCandidates.length ? formatDateThai(dateCandidates[dateCandidates.length - 1]) : "-";

      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Bank Reconciliation Report");

      worksheet.columns = [
        { key: "bankDate", width: 18 },
        { key: "bankAmount", width: 18 },
        { key: "refNo", width: 22 },
        { key: "bookDate", width: 18 },
        { key: "description", width: 38 },
        { key: "bookAmount", width: 18 },
      ];

      worksheet.mergeCells("A1:F1");
      worksheet.mergeCells("A2:F2");
      worksheet.mergeCells("A3:F3");
      worksheet.mergeCells("A4:F4");
      worksheet.mergeCells("A5:F5");

      worksheet.getCell("A1").value = "รายงานใบกระทบยอดธนาคาร (Bank Reconciliation Report)";
      worksheet.getCell("A2").value = `บัญชี: ${accountDisplay}`;
      worksheet.getCell("A3").value = `รอบระยะเวลา: ${periodStart} ถึง ${periodEnd}`;
      worksheet.getCell("A4").value = `วันเวลาที่ดาวน์โหลดเอกสาร: ${new Date().toLocaleString("th-TH")}`;
      worksheet.getCell("A5").value = `ผู้จัดทำเอกสาร: ${preparedBy}`;

      worksheet.getRow(1).font = { bold: true, size: 16 };
      worksheet.getRow(2).font = { bold: true, size: 12 };
      worksheet.getRow(3).font = { size: 11 };
      worksheet.getRow(4).font = { size: 11 };
      worksheet.getRow(5).font = { size: 11 };

      for (let i = 1; i <= 5; i += 1) {
        worksheet.getCell(`A${i}`).alignment = { vertical: "middle", horizontal: "left" };
      }

      const tableHeaderRow = 7;
      const headers = [
        "วันที่ธนาคาร (Bank Date)",
        "ยอดเงินธนาคาร (Bank Amount)",
        "เลขที่อ้างอิง (Ref No.)",
        "วันที่ในบัญชี (Book Date)",
        "รายการ (Description)",
        "ยอดเงินในบัญชี (Book Amount)",
      ];

      worksheet.getRow(tableHeaderRow).values = headers;
      worksheet.getRow(tableHeaderRow).font = { bold: true };
      worksheet.getRow(tableHeaderRow).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFE5E7EB" },
      };

      const dataStartRow = tableHeaderRow + 1;
      data.forEach((item, index) => {
        const rowIndex = dataStartRow + index;
        worksheet.getCell(`A${rowIndex}`).value = item.bankDate || item.matchDate || "-";
        worksheet.getCell(`B${rowIndex}`).value = Number(item.bankAmount ?? item.amount ?? 0);
        worksheet.getCell(`C${rowIndex}`).value = item.refNo || item.voucherNo || "-";
        worksheet.getCell(`D${rowIndex}`).value = item.bookDate || item.matchDate || "-";
        worksheet.getCell(`E${rowIndex}`).value = item.description || item.statementDesc || "-";
        worksheet.getCell(`F${rowIndex}`).value = Number(item.bookAmount ?? item.amount ?? 0);
      });

      const totalRow = dataStartRow + data.length;
      worksheet.getCell(`A${totalRow}`).value = "รวม";
      worksheet.getCell(`A${totalRow}`).font = { bold: true };
      worksheet.getCell(`B${totalRow}`).value = { formula: `SUM(B${dataStartRow}:B${totalRow - 1})` };
      worksheet.getCell(`F${totalRow}`).value = { formula: `SUM(F${dataStartRow}:F${totalRow - 1})` };
      worksheet.getCell(`B${totalRow}`).font = { bold: true };
      worksheet.getCell(`F${totalRow}`).font = { bold: true };

      const lastRow = totalRow;
      for (let r = tableHeaderRow; r <= lastRow; r += 1) {
        for (let c = 1; c <= 6; c += 1) {
          const cell = worksheet.getCell(r, c);
          cell.border = {
            top: { style: "thin", color: { argb: "FFD1D5DB" } },
            left: { style: "thin", color: { argb: "FFD1D5DB" } },
            bottom: { style: "thin", color: { argb: "FFD1D5DB" } },
            right: { style: "thin", color: { argb: "FFD1D5DB" } },
          };
          cell.alignment = { vertical: "middle", horizontal: c === 5 ? "left" : "center" };
        }
      }

      for (let r = dataStartRow; r <= totalRow; r += 1) {
        worksheet.getCell(`B${r}`).numFmt = "#,##0.00";
        worksheet.getCell(`F${r}`).numFmt = "#,##0.00";
      }

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `bank-reconciliation-report-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("export reconciliation excel error:", error);
      await Swal.fire("ส่งออกไม่สำเร็จ", "ไม่สามารถสร้างไฟล์รายงานได้", "error");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="animate-fade-in">
      {isLoading ? (
        <div className="flex items-center justify-center min-h-[200px] text-gray-400">
          <Loader2 className="w-6 h-6 animate-spin text-teal-500 mr-2" />
          <span className="text-sm font-medium">กำลังโหลดประวัติการกระทบยอด...</span>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={exportExcel}
              disabled={isExporting || data.length === 0}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                isExporting || data.length === 0
                  ? "cursor-not-allowed bg-gray-100 text-gray-400"
                  : "bg-emerald-600 text-white hover:bg-emerald-700"
              }`}
            >
              {isExporting ? "กำลังสร้างไฟล์..." : "ดาวน์โหลดรายงาน Excel"}
            </button>
          </div>
          <ReconciledHistoryTable data={data} />
        </div>
      )}
    </div>
  );
}
