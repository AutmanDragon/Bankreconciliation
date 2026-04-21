import { NextResponse } from "next/server";
import prisma from "@/app/lib/prisma";
import { writeAuditLog } from "@/app/lib/auditLog";

type ExpenseChequeByIdClient = {
  expenseCheque: {
    findFirst: (args: unknown) => Promise<{ paymentVoucherNumber: string | null } | null>;
    findUnique: (args: unknown) => Promise<{
      id: string;
      businessId: string;
      payDate: Date;
      payee: string;
      amount: number;
      cutChannelId: string;
      chequeNumber: string;
      branchNumber: string;
      accountNumber: string;
      status: string;
      paymentDate: Date | null;
      paymentVoucherNumber: string | null;
    } | null>;
    update: (args: unknown) => Promise<unknown>;
    delete: (args: unknown) => Promise<unknown>;
  };
};

const db = (prisma as unknown as ExpenseChequeByIdClient).expenseCheque;

async function nextVoucherNumber() {
  const latest = await db.findFirst({
    where: { paymentVoucherNumber: { not: null } },
    orderBy: { paymentVoucherNumber: "desc" },
  });

  const last = latest?.paymentVoucherNumber ?? "PV000000";
  const parsed = Number(last.replace(/[^0-9]/g, "")) || 0;
  return `PV${String(parsed + 1).padStart(6, "0")}`;
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  try {
    const { id } = params;
    const body = await req.json();

    const existing = await db.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Expense cheque not found" }, { status: 404 });
    }

    const nextStatus = body.status === "paid" ? "paid" : body.status === "pending" ? "pending" : existing.status;

    const data: Record<string, unknown> = {
      payDate: body.payDate ? new Date(body.payDate) : existing.payDate,
      payee: body.payee ?? existing.payee,
      amount: body.amount !== undefined ? Number(body.amount) : existing.amount,
      cutChannelId: body.cutChannelId ?? existing.cutChannelId,
      chequeNumber: body.chequeNumber ?? existing.chequeNumber,
      branchNumber: body.branchNumber ?? existing.branchNumber,
      accountNumber: body.accountNumber ?? existing.accountNumber,
      status: nextStatus,
    };

    if (nextStatus === "pending") {
      data.paymentDate = null;
      data.paymentVoucherNumber = null;
    } else {
      data.paymentDate = body.paymentDate ? new Date(body.paymentDate) : existing.paymentDate;
      data.paymentVoucherNumber =
        body.paymentVoucherNumber || existing.paymentVoucherNumber || (await nextVoucherNumber());
    }

    const updated = await db.update({
      where: { id },
      data,
    });

    await writeAuditLog({
      businessId: existing.businessId,
      action: 'UPDATE',
      entity: 'ExpenseCheque',
      entityId: existing.id,
      detail: `แก้ไขเช็คจ่าย ${existing.chequeNumber} (${existing.payee})`,
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PUT expense cheque error:", error);
    return NextResponse.json({ error: "Failed to update expense cheque" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const { id } = params;

    const existing = await db.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Expense cheque not found" }, { status: 404 });
    }

    await db.delete({ where: { id } });

    await writeAuditLog({
      businessId: existing.businessId,
      action: 'DELETE',
      entity: 'ExpenseCheque',
      entityId: existing.id,
      detail: `ลบเช็คจ่าย ${existing.chequeNumber} (${existing.payee})`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE expense cheque error:", error);
    return NextResponse.json({ error: "Failed to delete expense cheque" }, { status: 500 });
  }
}
