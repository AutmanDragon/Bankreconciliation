import prisma from '@/app/lib/prisma';
import { writeAuditLog } from '@/app/lib/auditLog';

const db = prisma as typeof prisma & {
  expense: any;
};

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();
    const { vendor, total, description, note, date } = body;

    const existingExpense = await db.expense.findUnique({
      where: { id },
      include: { payments: true },
    });

    if (!existingExpense) {
      return Response.json({ message: 'Expense not found' }, { status: 404 });
    }

    const resolvedTotal = total !== undefined ? Number(total) : existingExpense.total;
    const paidAmount = existingExpense.payments.reduce((sum: number, p: { amount: number }) => sum + p.amount, 0);
    const status = paidAmount <= 0
      ? 'unpaid'
      : paidAmount >= resolvedTotal
        ? 'paid'
        : 'partial';

    const expense = await db.expense.update({
      where: { id },
      data: {
        vendor: vendor || existingExpense.vendor,
        total: resolvedTotal,
        paid: Math.min(paidAmount, resolvedTotal),
        status,
        description: description ?? existingExpense.description,
        note: note ?? existingExpense.note,
        date: date ? new Date(date) : existingExpense.date,
        updatedAt: new Date(),
      },
      include: {
        payments: {
          orderBy: { date: 'desc' },
        },
      },
    });

    await writeAuditLog({
      businessId: existingExpense.businessId,
      action: 'UPDATE',
      entity: 'Expense',
      entityId: existingExpense.id,
      detail: `แก้ไขรายจ่าย ${existingExpense.code} (${expense.vendor})`,
    });

    return Response.json(expense);
  } catch (error) {
    console.error('Error updating expense:', error);
    return Response.json(
      { message: 'Failed to update expense' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    const existingExpense = await db.expense.findUnique({
      where: { id },
    });

    if (!existingExpense) {
      return Response.json({ message: 'Expense not found' }, { status: 404 });
    }

    await db.expense.delete({
      where: { id },
    });

    await writeAuditLog({
      businessId: existingExpense.businessId,
      action: 'DELETE',
      entity: 'Expense',
      entityId: existingExpense.id,
      detail: `ลบรายจ่าย ${existingExpense.code} (${existingExpense.vendor})`,
    });

    return Response.json({ message: 'Expense deleted successfully' });
  } catch (error) {
    console.error('Error deleting expense:', error);
    return Response.json(
      { message: 'Failed to delete expense' },
      { status: 500 }
    );
  }
}
