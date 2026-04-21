import { NextResponse } from "next/server";
import prisma from "@/app/lib/prisma";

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
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    // ── ยอดรับชำระแล้วรายเดือน: เฉพาะที่ "รับเงินจริง" ในเดือนที่เลือก ──
    // ใช้ paymentDate เท่านั้น เพื่อไม่ให้ข้ามเดือนไปตามวันที่เอกสาร
    const paidReceipts = await prisma.receipt.findMany({
      where: {
        businessId,
        status: "paid",
        paymentDate: { gte: startDate, lte: endDate },
      },
      select: {
        paymentDate: true,
        totalAmount: true,
      },
    });

    // ── รวมเช็ครับที่ขึ้นเงินแล้ว (cleared) เป็นรายรับ paid ด้วย ──
    // ใช้ receivedDate เท่านั้น เพื่อให้ตรงเดือนที่รับเงินจริง
    const clearedCheques = await prisma.cheque.findMany({
      where: {
        businessId,
        status: "cleared",
        receivedDate: { gte: startDate, lte: endDate },
      },
      select: {
        receivedDate: true,
        payDate: true,
        amount: true,
      },
    });

    // ── คำนวณยอดรายวันสำหรับ heatmap ──
    // นับเฉพาะรายการที่รับเงินจริงเท่านั้น เพื่อให้ตรงกับการ์ดยอดรับชำระแล้ว 100%
    const dailyTotals: Record<number, number> = {};
    let paidMonthlyTotal = 0;

    for (const receipt of paidReceipts) {
      const paidAt = receipt.paymentDate;
      if (!paidAt) continue;
      const day = new Date(paidAt).getDate();
      dailyTotals[day] = (dailyTotals[day] || 0) + receipt.totalAmount;
      paidMonthlyTotal += receipt.totalAmount;
    }

    for (const cheque of clearedCheques) {
      const chequeDate = cheque.receivedDate;
      if (!chequeDate) continue;
      const day = new Date(chequeDate).getDate();
      dailyTotals[day] = (dailyTotals[day] || 0) + cheque.amount;
      paidMonthlyTotal += cheque.amount;
    }

    return NextResponse.json({ dailyTotals, paidMonthlyTotal });
  } catch (error) {
    console.error("Receipts overview error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
