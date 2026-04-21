import { NextResponse } from "next/server";
import prisma from "@/app/lib/prisma";
import { writeAuditLog } from "@/app/lib/auditLog";

function normalizeToDate(input: unknown): Date {
  if (!input || typeof input !== "string") return new Date();
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return new Date();
  return date;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const businessId = searchParams.get("businessId");

  if (!businessId) {
    return NextResponse.json({ error: "businessId is required" }, { status: 400 });
  }

  try {
    const receipts = await prisma.receipt.findMany({
      where: { businessId },
      include: {
        invoice: {
          select: {
            id: true,
            invoiceNo: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(receipts);
  } catch (error) {
    console.error("Fetch receipts error:", error);
    return NextResponse.json({ error: "Failed to fetch receipts" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const data = await req.json();
    const {
      businessId,
      invoiceId,
      customerName,
      totalAmount,
      date,
      paymentDate,
      paymentAccountId,
      isPaid,
      note,
    } = data;

    if (!businessId || !totalAmount || !date) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Generate Receipt Code: e.g. REC-2026-0001
    // Receipt.code is globally unique, so numbering must be global per year (not by businessId)
    const year = new Date(date).getFullYear().toString();
    const prefix = `REC-${year}-`;

    const allYearReceipts = await prisma.receipt.findMany({
      where: {
        code: {
          startsWith: prefix,
        },
      },
      select: { code: true },
      orderBy: { createdAt: "desc" },
    });

    const usedNumbers = new Set(
      allYearReceipts
        .map((r) => parseInt(r.code.split("-").pop() || "0", 10))
        .filter((n) => Number.isFinite(n) && n > 0)
    );

    let nextNumber = usedNumbers.size > 0 ? Math.max(...Array.from(usedNumbers)) + 1 : 1;

    const status = isPaid ? "paid" : "draft";
    const normalizedPaymentDate = isPaid ? normalizeToDate(paymentDate || date) : null;

    if (invoiceId) {
      const invoice = await prisma.invoice.findFirst({
        where: { id: invoiceId, businessId },
        select: { id: true },
      });

      if (!invoice) {
        return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
      }
    }

    let newReceipt = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = `${prefix}${String(nextNumber).padStart(4, "0")}`;
      try {
        newReceipt = await prisma.receipt.create({
          data: {
            code,
            businessId,
            invoiceId: invoiceId || null,
            customerName: customerName || null,
            totalAmount: parseFloat(totalAmount),
            status,
            date: new Date(date),
            paymentDate: normalizedPaymentDate,
            paymentAccountId: isPaid && paymentAccountId ? paymentAccountId : null,
            rvNumber: isPaid ? `RV-${code.replace("REC-", "")}` : null,
            note: note || null,
          },
          include: {
            invoice: {
              select: {
                id: true,
                invoiceNo: true,
              },
            },
          },
        });
        break;
      } catch (createError) {
        const err = createError as { code?: string };
        if (err.code === "P2002") {
          nextNumber += 1;
          continue;
        }
        throw createError;
      }
    }

    if (!newReceipt) {
      return NextResponse.json({ error: "Failed to generate unique receipt code" }, { status: 409 });
    }

    if (invoiceId && newReceipt.rvNumber) {
      await prisma.invoice.update({
        where: { id: invoiceId },
        data: {
          status: "paid",
          paidDate: normalizedPaymentDate,
          reference: newReceipt.rvNumber,
        },
      });
    }

    await writeAuditLog({
      businessId,
      action: 'CREATE',
      entity: 'Receipt',
      entityId: newReceipt.id,
      detail: `สร้างใบเสร็จ ${newReceipt.code}${customerName ? ` (${customerName})` : ''} จำนวน ${parseFloat(totalAmount).toLocaleString('th-TH')} บาท`,
    });

    return NextResponse.json(newReceipt, { status: 201 });
  } catch (error) {
    console.error("Create receipt error:", error);
    return NextResponse.json({ error: "Failed to create receipt" }, { status: 500 });
  }
}
