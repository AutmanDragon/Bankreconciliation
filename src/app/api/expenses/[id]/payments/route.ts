import prisma from '@/app/lib/prisma';

const db = prisma as typeof prisma & {
  expense: any;
  expensePayment: any;
  financialAccount: any;
};

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const expenseId = params.id;
    const body = await request.json();
    const { amount, date, accountId, pvCode, note } = body;

    if (!amount || !date || !accountId || !pvCode) {
      return Response.json(
        { message: 'Missing required fields' },
        { status: 400 }
      );
    }

    const account = await db.financialAccount.findUnique({
      where: { id: accountId },
    });

    if (!account) {
      return Response.json(
        { message: 'Selected payment account not found' },
        { status: 400 }
      );
    }

    // Create payment
    const payment = await db.expensePayment.create({
      data: {
        expenseId,
        amount: Number(amount),
        date: new Date(date),
        account: account.name,
        pvCode,
        note: note || null,
      },
    });

    // Get current expense and update paid amount
    const expense = await db.expense.findUnique({
      where: { id: expenseId },
      include: { payments: true },
    });

    if (expense) {
      const totalPaid = expense.payments.reduce((sum: number, p: { amount: number }) => sum + p.amount, 0);
      let status = 'unpaid';
      if (totalPaid >= expense.total) {
        status = 'paid';
      } else if (totalPaid > 0) {
        status = 'partial';
      }

      await db.expense.update({
        where: { id: expenseId },
        data: {
          paid: Math.min(totalPaid, expense.total),
          status,
          updatedAt: new Date(),
        },
      });
    }

    return Response.json(payment, { status: 201 });
  } catch (error) {
    console.error('Error creating payment:', error);
    return Response.json(
      { message: 'Failed to create payment' },
      { status: 500 }
    );
  }
}
