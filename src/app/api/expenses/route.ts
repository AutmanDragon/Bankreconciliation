import prisma from '@/app/lib/prisma';
import { writeAuditLog } from '@/app/lib/auditLog';

const db = prisma as typeof prisma & {
  expense: any;
  expensePayment: any;
  financialAccount: any;
};

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const businessId = url.searchParams.get('businessId');

    if (!businessId) {
      return Response.json(
        { message: 'businessId is required' },
        { status: 400 }
      );
    }

    const expenses = await db.expense.findMany({
      where: { businessId },
      include: {
        payments: {
          orderBy: { date: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return Response.json(expenses);
  } catch (error) {
    console.error('Error fetching expenses:', error);
    return Response.json(
      { message: 'Failed to fetch expenses' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      businessId,
      vendor,
      total,
      description,
      date,
      note,
      payNow,
      paid,
      paymentDate,
      paymentAccountId,
    } = body;

    if (!businessId || !vendor || !total) {
      return Response.json(
        { message: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Generate unique code (global)
    // Expense.code is globally unique, so sequence must not be scoped by businessId.
    const allExpenseCodes = await db.expense.findMany({
      where: {
        code: {
          startsWith: 'EXP-',
        },
      },
      select: { code: true },
      orderBy: { createdAt: 'desc' },
    });

    const usedNumbers = new Set(
      allExpenseCodes
        .map((item: { code: string }) => parseInt(item.code.split('-')[1] || '0', 10))
        .filter((n: number) => Number.isFinite(n) && n > 0)
    );

    let nextNumber = usedNumbers.size > 0 ? Math.max(...Array.from(usedNumbers)) + 1 : 1;

    const totalAmount = Number(total) || 0;
    const paidAmount = payNow ? Math.max(0, Number(paid) || 0) : 0;

    if (payNow && !paymentAccountId) {
      return Response.json(
        { message: 'paymentAccountId is required when payNow is true' },
        { status: 400 }
      );
    }

    const status = paidAmount <= 0
      ? 'unpaid'
      : paidAmount >= totalAmount
        ? 'paid'
        : 'partial';

    let expense = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const newCode = `EXP-${String(nextNumber).padStart(3, '0')}`;
      try {
        expense = await db.expense.create({
          data: {
            businessId,
            code: newCode,
            vendor,
            total: totalAmount,
            paid: Math.min(paidAmount, totalAmount),
            description: description || null,
            date: date ? new Date(date) : new Date(),
            note: note || null,
            status,
          },
          include: {
            payments: {
              orderBy: { date: 'desc' },
            },
          },
        });
        break;
      } catch (createError) {
        const err = createError as { code?: string };
        if (err.code === 'P2002') {
          nextNumber += 1;
          continue;
        }
        throw createError;
      }
    }

    if (!expense) {
      return Response.json(
        { message: 'Failed to generate unique expense code' },
        { status: 409 }
      );
    }

    if (payNow && paidAmount > 0 && paymentAccountId) {
      const account = await db.financialAccount.findUnique({
        where: { id: paymentAccountId },
      });

      if (!account) {
        return Response.json(
          { message: 'Selected payment account not found' },
          { status: 400 }
        );
      }

      const lastPayment = await db.expensePayment.findFirst({
        orderBy: { createdAt: 'desc' },
      });
      const lastPv = lastPayment?.pvCode ?? 'PV-000';
      const lastPvNo = Number(lastPv.split('-')[1]) || 0;
      const nextPvCode = `PV-${String(lastPvNo + 1).padStart(3, '0')}`;

      await db.expensePayment.create({
        data: {
          expenseId: expense.id,
          amount: Math.min(paidAmount, totalAmount),
          date: paymentDate ? new Date(paymentDate) : new Date(),
          account: account.name,
          pvCode: nextPvCode,
        },
      });
    }

    const createdExpense = await db.expense.findUnique({
      where: { id: expense.id },
      include: {
        payments: {
          orderBy: { date: 'desc' },
        },
      },
    });

    await writeAuditLog({
      businessId,
      action: 'CREATE',
      entity: 'Expense',
      entityId: expense.id,
      detail: `สร้างรายจ่าย ${expense.code} (${vendor}) จำนวน ${Number(total).toLocaleString('th-TH')} บาท`,
    });

    return Response.json(createdExpense, { status: 201 });
  } catch (error) {
    console.error('Error creating expense:', error);
    return Response.json(
      { message: 'Failed to create expense' },
      { status: 500 }
    );
  }
}
