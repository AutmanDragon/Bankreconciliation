import { NextResponse } from "next/server";
import prisma from "@/app/lib/prisma";
import { writeAuditLog } from "@/app/lib/auditLog";

type ReceiptByIdClient = {
  receipt: {
    findUnique: (args: unknown) => Promise<ReceiptSnapshot | null>;
    update: (args: unknown) => Promise<{
      paymentDate: Date | null;
      rvNumber: string | null;
    }>;
    delete: (args: unknown) => Promise<unknown>;
  };
  invoice: {
    findFirst: (args: unknown) => Promise<{ id: string } | null>;
    update: (args: unknown) => Promise<unknown>;
  };
};

const db = prisma as unknown as ReceiptByIdClient;

type ReceiptSnapshot = {
  id: string;
  businessId: string;
  code: string;
  invoiceId: string | null;
  paymentDate: Date | null;
  rvNumber: string | null;
};

function parseMaybeDate(value: unknown): Date | null {
  if (!value || typeof value !== "string") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  try {
    const { id } = params;
    const body = (await req.json()) as Record<string, unknown>;

    const existing = await db.receipt.findUnique({
      where: { id },
      select: {
        id: true,
        businessId: true,
        code: true,
        invoiceId: true,
        paymentDate: true,
        rvNumber: true,
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Receipt not found" }, { status: 404 });
    }

    const updateData: Record<string, unknown> = { ...body };

    const parsedDate = parseMaybeDate(updateData.date);
    if (parsedDate) updateData.date = parsedDate;

    const parsedPaymentDate = parseMaybeDate(updateData.paymentDate);
    if (parsedPaymentDate) updateData.paymentDate = parsedPaymentDate;

    if (typeof updateData.totalAmount === "string" || typeof updateData.totalAmount === "number") {
      updateData.totalAmount = Number(updateData.totalAmount);
    }

    const nextStatus = typeof updateData.status === "string" ? updateData.status : undefined;
    const nextInvoiceId =
      updateData.invoiceId === undefined
        ? existing.invoiceId
        : (updateData.invoiceId as string | null);

    if (nextInvoiceId) {
      const invoice = await db.invoice.findFirst({
        where: {
          id: nextInvoiceId,
          businessId: existing.businessId,
        },
        select: { id: true },
      });

      if (!invoice) {
        return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
      }
    }

    if (nextStatus === "paid") {
      if (!updateData.rvNumber) {
        updateData.rvNumber = existing.rvNumber || `RV-${existing.code.replace("REC-", "")}`;
      }

      if (!updateData.paymentDate) {
        updateData.paymentDate = existing.paymentDate || new Date();
      }
    }

    if (nextStatus === "draft") {
      updateData.paymentDate = null;
      updateData.paymentAccountId = null;
      updateData.rvNumber = null;
    }

    delete updateData.id;
    delete updateData.code;
    delete updateData.businessId;
    delete updateData.createdAt;
    delete updateData.updatedAt;

    const updated = await db.receipt.update({
      where: { id },
      data: updateData,
      include: {
        invoice: {
          select: {
            id: true,
            invoiceNo: true,
          },
        },
      },
    });

    if (nextStatus === "paid" && nextInvoiceId) {
      await db.invoice.update({
        where: { id: nextInvoiceId },
        data: {
          status: "paid",
          paidDate: updated.paymentDate ?? new Date(),
          reference: updated.rvNumber,
        },
      });
    }

    await writeAuditLog({
      businessId: existing.businessId,
      action: "UPDATE",
      entity: "Receipt",
      entityId: existing.id,
      detail: `แก้ไขใบเสร็จ ${existing.code}`,
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Update receipt error:", error);
    return NextResponse.json({ error: "Failed to update receipt" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const { id } = params;

    const existing = await db.receipt.findUnique({
      where: { id },
      select: {
        id: true,
        businessId: true,
        code: true,
        invoiceId: true,
        paymentDate: true,
        rvNumber: true,
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Receipt not found" }, { status: 404 });
    }

    await db.receipt.delete({ where: { id } });

    await writeAuditLog({
      businessId: existing.businessId,
      action: "DELETE",
      entity: "Receipt",
      entityId: existing.id,
      detail: `ลบใบเสร็จ ${existing.code}`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete receipt error:", error);
    return NextResponse.json({ error: "Failed to delete receipt" }, { status: 500 });
  }
}
