import { NextResponse } from 'next/server';
import prisma from '@/app/lib/prisma';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';

const JWT_SECRET_STRING = process.env.JWT_SECRET;
const COOKIE_NAME = 'authToken';

async function getKey() {
  if (!JWT_SECRET_STRING) throw new Error('JWT_SECRET is not set');
  return new TextEncoder().encode(JWT_SECRET_STRING);
}

interface JwtPayload {
  userId: string;
  role: string;
  [key: string]: unknown;
}

async function verifyAuth(): Promise<JwtPayload | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;
    const secretKey = await getKey();
    const { payload } = await jwtVerify<JwtPayload>(token, secretKey);
    return payload;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  try {
    const payload = await verifyAuth();
    if (!payload) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get('businessId');
    const accountId = searchParams.get('accountId');

    if (!businessId || !accountId) {
      return NextResponse.json({ message: 'businessId and accountId are required' }, { status: 400 });
    }

    const transactions = await prisma.financialTransaction.findMany({
      where: { accountId },
      orderBy: { date: 'desc' },
    });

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
      orderBy: { createdAt: 'desc' },
    });

    const cheques = await prisma.cheque.findMany({
      where: { businessId },
      orderBy: { createdAt: 'desc' },
    });

    const expenses = await prisma.expense.findMany({
      where: { businessId },
      include: {
        payments: {
          orderBy: { date: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const expenseCheques = await prisma.expenseCheque.findMany({
      where: { businessId },
      orderBy: { createdAt: 'desc' },
    });

    // ดึง voucherId ที่กระทบยอดแล้วสำหรับบัญชีนี้
    const reconciledHistory = await prisma.reconcileHistory.findMany({
      where: { businessId, accountId },
      select: { voucherId: true },
    });
    const reconciledVoucherIds = reconciledHistory.map((r) => r.voucherId);

    return NextResponse.json({
      transactions,
      receipts,
      cheques,
      expenses,
      expenseCheques,
      reconciledVoucherIds,
    });
  } catch (error) {
    console.error('GET Reconcile Data Error:', error);
    return NextResponse.json({ message: 'Failed to fetch reconcile data' }, { status: 500 });
  }
}