import { NextResponse } from "next/server";
import prisma from "@/app/lib/prisma";
import { writeAuditLog } from "@/app/lib/auditLog";

type ExpenseChequesClient = {
  expenseCheque: {
    findFirst: (args: unknown) => Promise<{ paymentVoucherNumber: string | null } | null>;
    findMany: (args: unknown) => Promise<unknown[]>;
    create: (args: unknown) => Promise<unknown>;
  };
};

const db = (prisma as unknown as ExpenseChequesClient).expenseCheque;

async function nextVoucherNumber() {
  const latest = await db.findFirst({
    where: { paymentVoucherNumber: { not: null } },
    orderBy: { paymentVoucherNumber: "desc" },
  });

  const last = latest?.paymentVoucherNumber ?? "PV000000";
  const parsed = Number(last.replace(/[^0-9]/g, "")) || 0;
  return `PV${String(parsed + 1).padStart(6, "0")}`;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const businessId = searchParams.get("businessId");

    if (!businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }

    const rows = await db.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(rows);
  } catch (error) {
    console.error("GET expense cheques error:", error);
    return NextResponse.json({ error: "Failed to fetch expense cheques" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      businessId,
      payDate,
      payee,
      amount,
      cutChannelId,
      chequeNumber,
      branchNumber,
      accountNumber,
      status,
      paymentDate,
      paymentVoucherNumber,
    } = body;

    if (!businessId || !payDate || !payee || !amount || !cutChannelId || !chequeNumber) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const normalizedStatus = status === "paid" ? "paid" : "pending";
    const voucher = normalizedStatus === "paid"
      ? (paymentVoucherNumber || (await nextVoucherNumber()))
      : null;

    const created = await db.create({
      data: {
        businessId,
        payDate: new Date(payDate),
        payee,
        amount: Number(amount),
        cutChannelId,
        chequeNumber,
        branchNumber: branchNumber || "",
        accountNumber: accountNumber || "",
        status: normalizedStatus,
        paymentDate: normalizedStatus === "paid" && paymentDate ? new Date(paymentDate) : null,
        paymentVoucherNumber: voucher,
      },
    });

    await writeAuditLog({
      businessId,
      action: 'CREATE',
      entity: 'ExpenseCheque',
      entityId: (created as { id: string }).id,
      detail: `สร้างเช็คจ่าย ${chequeNumber} (${payee}) จำนวน ${Number(amount).toLocaleString('th-TH')} บาท`,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error("POST expense cheque error:", error);
    return NextResponse.json({ error: "Failed to create expense cheque" }, { status: 500 });
  }
}
