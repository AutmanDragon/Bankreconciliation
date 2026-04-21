import { NextResponse } from "next/server";
import prisma from "@/app/lib/prisma";
import { writeAuditLog } from "@/app/lib/auditLog";

type ChequeByIdClient = {
  cheque: {
    findFirst: (args: unknown) => Promise<{ receiptNumber: string | null } | null>;
    findUnique: (args: unknown) => Promise<{ id: string; businessId: string; chequeNumber: string; payee: string; receiptNumber: string | null; status: string } | null>;
    update: (args: unknown) => Promise<unknown>;
    delete: (args: unknown) => Promise<unknown>;
  };
};

const prismaCheque = (prisma as unknown as ChequeByIdClient).cheque;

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

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  try {
    const { id } = params;
    const body = await req.json();

    const existing = await prismaCheque.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Cheque not found" }, { status: 404 });
    }

    const updateData: Record<string, unknown> = { ...body };

    if (updateData.payDate) updateData.payDate = new Date(String(updateData.payDate));
    if (Object.prototype.hasOwnProperty.call(updateData, "receivedDate")) {
      updateData.receivedDate = toDate(String(updateData.receivedDate ?? ""));
    }
    if (updateData.amount) updateData.amount = parseFloat(String(updateData.amount));

    const nextStatus = updateData.status === "cleared" ? "cleared" : updateData.status === "pending" ? "pending" : existing.status;

    if (nextStatus === "pending") {
      updateData.receivedDate = null;
      updateData.receiveAccountId = null;
      updateData.receiptNumber = null;
    }

    if (
      nextStatus === "cleared" &&
      !existing.receiptNumber &&
      !updateData.receiptNumber
    ) {
      updateData.receiptNumber = await nextReceiptNumber(existing.businessId);
    }

    delete updateData.id;
    delete updateData.businessId;
    delete updateData.createdAt;
    delete updateData.updatedAt;

    const updated = await prismaCheque.update({
      where: { id },
      data: updateData,
    });

    await writeAuditLog({
      businessId: existing.businessId,
      action: 'UPDATE',
      entity: 'Cheque',
      entityId: existing.id,
      detail: `แก้ไขเช็ครับ ${existing.chequeNumber} (${existing.payee})`,
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Update cheque error:", error);
    return NextResponse.json({ error: "Failed to update cheque" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const { id } = params;

    const existing = await prismaCheque.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Cheque not found" }, { status: 404 });
    }

    await prismaCheque.delete({ where: { id } });

    await writeAuditLog({
      businessId: existing.businessId,
      action: 'DELETE',
      entity: 'Cheque',
      entityId: existing.id,
      detail: `ลบเช็ครับ ${existing.chequeNumber} (${existing.payee})`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete cheque error:", error);
    return NextResponse.json({ error: "Failed to delete cheque" }, { status: 500 });
  }
}
