import { NextResponse } from "next/server";
import prisma from "@/app/lib/prisma";
import { writeAuditLog } from "@/app/lib/auditLog";

type ChequeRouteClient = {
  cheque: {
    findFirst: (args: unknown) => Promise<{ receiptNumber: string | null } | null>;
    findMany: (args: unknown) => Promise<unknown[]>;
    create: (args: unknown) => Promise<unknown>;
  };
};

const prismaCheque = (prisma as unknown as ChequeRouteClient).cheque;

function toDate(value?: string | null) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

async function nextReceiptNumber(businessId: string) {
  const year = new Date().getFullYear();
  const prefix = `RC-${year}-`;

  const latest = await prismaCheque.findFirst({
    where: {
      businessId,
      receiptNumber: { startsWith: prefix },
    },
    orderBy: { receiptNumber: "desc" },
  });

  let next = 1;
  if (latest?.receiptNumber) {
    const parts = latest.receiptNumber.split("-");
    const parsed = parseInt(parts[parts.length - 1], 10);
    if (!Number.isNaN(parsed)) next = parsed + 1;
  }

  return `${prefix}${String(next).padStart(4, "0")}`;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const businessId = searchParams.get("businessId");

  if (!businessId) {
    return NextResponse.json({ error: "businessId is required" }, { status: 400 });
  }

  try {
    const cheques = await prismaCheque.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(cheques);
  } catch (error) {
    console.error("Fetch cheques error:", error);
    return NextResponse.json({ error: "Failed to fetch cheques" }, { status: 500 });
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
      bankName,
      chequeNumber,
      branchNumber,
      accountNumber,
      status,
      receivedDate,
      receiveAccountId,
    } = body;

    if (!businessId || !payDate || !payee || !amount || !bankName || !chequeNumber) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const normalizedStatus = status === "cleared" ? "cleared" : "pending";
    const shouldReceive = normalizedStatus === "cleared";

    const created = await prismaCheque.create({
      data: {
        businessId,
        payDate: new Date(payDate),
        payee,
        amount: parseFloat(amount),
        bankName,
        chequeNumber,
        branchNumber: branchNumber || "",
        accountNumber: accountNumber || "",
        status: normalizedStatus,
        receivedDate: shouldReceive ? toDate(receivedDate) : null,
        receiveAccountId: shouldReceive ? receiveAccountId || null : null,
        receiptNumber: shouldReceive ? await nextReceiptNumber(businessId) : null,
      },
    });

    await writeAuditLog({
      businessId,
      action: 'CREATE',
      entity: 'Cheque',
      entityId: created.id as string,
      detail: `สร้างเช็ครับ ${chequeNumber} (${payee}) จำนวน ${parseFloat(amount).toLocaleString('th-TH')} บาท`,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error("Create cheque error:", error);
    return NextResponse.json({ error: "Failed to create cheque" }, { status: 500 });
  }
}
