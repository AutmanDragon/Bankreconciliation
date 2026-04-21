import { NextResponse } from "next/server";
import prisma from "@/app/lib/prisma";
import { writeAuditLog } from "@/app/lib/auditLog";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const businessId = searchParams.get("businessId");

  if (!businessId) {
    return NextResponse.json({ error: "businessId is required" }, { status: 400 });
  }

  try {
    const invoices = await prisma.invoice.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(invoices);
  } catch (error) {
    console.error("Fetch invoices error:", error);
    return NextResponse.json({ error: "Failed to fetch invoices" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const data = await req.json();
    const {
      businessId,
      customerName,
      description,
      amount,
      issueDate,
      dueDate,
      note,
    } = data;

    if (!businessId || !customerName || !amount || !issueDate) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Generate Invoice No: e.g. INV-2026-0001
    // invoiceNo is globally unique, so numbering must be global per year (not per businessId)
    const year = new Date(issueDate).getFullYear().toString();
    const prefix = `INV-${year}-`;

    const allYearInvoices = await prisma.invoice.findMany({
      where: {
        invoiceNo: {
          startsWith: prefix,
        },
      },
      select: { invoiceNo: true },
      orderBy: { createdAt: "desc" },
    });

    const usedNumbers = new Set(
      allYearInvoices
        .map((inv) => parseInt(inv.invoiceNo.split("-").pop() || "0", 10))
        .filter((n) => Number.isFinite(n) && n > 0)
    );

    let nextNumber = usedNumbers.size > 0 ? Math.max(...Array.from(usedNumbers)) + 1 : 1;
    let newInvoice = null;

    // Retry a few times in case another request inserts the same number concurrently
    for (let attempt = 0; attempt < 5; attempt++) {
      const invoiceNo = `${prefix}${String(nextNumber).padStart(4, "0")}`;
      try {
        newInvoice = await prisma.invoice.create({
          data: {
            invoiceNo,
            businessId,
            customerName,
            description,
            amount: parseFloat(amount),
            issueDate: new Date(issueDate),
            dueDate: dueDate ? new Date(dueDate) : null,
            note,
            status: "unpaid",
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

    if (!newInvoice) {
      return NextResponse.json({ error: "Failed to generate unique invoice number" }, { status: 409 });
    }

    await writeAuditLog({
      businessId,
      action: 'CREATE',
      entity: 'Invoice',
      entityId: newInvoice.id,
      detail: `สร้างใบแจ้งหนี้ ${newInvoice.invoiceNo} (${customerName}) จำนวน ${parseFloat(amount).toLocaleString('th-TH')} บาท`,
    });

    return NextResponse.json(newInvoice, { status: 201 });
  } catch (error) {
    console.error("Create invoice error:", error);
    return NextResponse.json({ error: "Failed to create invoice" }, { status: 500 });
  }
}
