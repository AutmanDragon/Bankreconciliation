import IncomeExpenseChart from "./IncomeExpenseChart";

// 🔥 mock ก่อน (หรือใช้ของจริง)
const receipts = [
  { date: "2026-01-10", amount: 10000 },
  { date: "2026-02-15", amount: 15000 },
];

const payments = [
  { date: "2026-01-12", amount: 5000 },
  { date: "2026-02-18", amount: 7000 },
];

<IncomeExpenseChart
  receipts={receipts}
  payments={payments}
/>;