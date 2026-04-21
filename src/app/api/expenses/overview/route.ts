import { NextResponse } from "next/server";
import prisma from "@/app/lib/prisma";

type OverviewDB = {
  expense: {
    findMany: (args: unknown) => Promise<Array<{ id: string; date: Date; total: number }>>;
  };
  expensePayment: {
    findMany: (args: unknown) => Promise<Array<{ amount: number }>>;
  };
  expenseCheque: {
    findMany: (args: unknown) => Promise<Array<{ payDate: Date; amount: number }>>;
  };
};

const db = prisma as unknown as OverviewDB;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const businessId = searchParams.get("businessId");
    const monthParam = searchParams.get("month"); // 1-12
    const yearParam = searchParams.get("year");

    if (!businessId || !monthParam || !yearParam) {
      return NextResponse.json(
        { error: "businessId, month, and year are required" },
        { status: 400 }
      );
    }

    const month = parseInt(monthParam, 10); // 1–12
    const year = parseInt(yearParam, 10);

    const startDate = new Date(year, month - 1, 1, 0, 0, 0, 0);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999); // last day of month

    // ── 1. ยอดรายจ่าย (Expense) ตาม date ──────────────────────────────
    const expenses = await db.expense.findMany({
      where: {
        businessId,
        date: { gte: startDate, lte: endDate },
      },
    });

    // ── 2. เช็คจ่าย (ExpenseCheque) ตาม payDate ───────────────────────
    const cheques = (await db.expenseCheque.findMany({
      where: {
        businessId,
        payDate: { gte: startDate, lte: endDate },
      },
    })) as Array<{ payDate: Date; amount: number }>;

    // ── 3. ยอดชำระที่ออกเลข PV แล้ว (ExpensePayment) ──────────────────
    // Every ExpensePayment record has a pvCode (required field) → all payments = PV issued
    const expenseIds = expenses.map((e) => e.id);

    const paidPayments: Array<{ amount: number }> =
      expenseIds.length > 0
        ? await db.expensePayment.findMany({
            where: {
              expenseId: { in: expenseIds },
              date: { gte: startDate, lte: endDate },
            },
          })
        : [];

    // ── 4. เช็คจ่ายที่ออกเลข PV แล้ว (paymentDate ในเดือนนี้) ──────────
    type PaidCheque = { amount: number };
    const paidCheques = (await db.expenseCheque.findMany({
      where: {
        businessId,
        status: "paid",
        paymentVoucherNumber: { not: null },
        paymentDate: { gte: startDate, lte: endDate },
      },
    })) as PaidCheque[];

    // ── Build dailyTotals: จากทั้ง Expense.date และ ExpenseCheque.payDate ──
    const dailyTotals: Record<number, number> = {};

    for (const e of expenses) {
      const day = new Date(e.date).getDate();
      dailyTotals[day] = (dailyTotals[day] || 0) + e.total;
    }

    for (const c of cheques) {
      const day = new Date(c.payDate).getDate();
      dailyTotals[day] = (dailyTotals[day] || 0) + c.amount;
    }

    // ── Build paidMonthlyTotal ──────────────────────────────────────────
    const paidMonthlyTotal =
      paidPayments.reduce((sum, p) => sum + p.amount, 0) +
      paidCheques.reduce((sum, c) => sum + c.amount, 0);

    return NextResponse.json({ dailyTotals, paidMonthlyTotal });
  } catch (error) {
    console.error("Expenses overview error:", error);
    return NextResponse.json(
      { error: "Failed to fetch expense overview" },
      { status: 500 }
    );
  }
}
