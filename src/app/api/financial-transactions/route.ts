import { NextResponse } from 'next/server';
import prisma from '../../lib/prisma';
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

// --- GET: ดึงรายการโอนเงินของบัญชีนั้น ๆ ---
export async function GET(request: Request) {
  try {
    const payload = await verifyAuth();
    if (!payload) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const accountId = searchParams.get('accountId');
    if (!accountId) return NextResponse.json({ message: 'accountId required' }, { status: 400 });

    const transactions = await prisma.financialTransaction.findMany({
      where: { accountId },
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
    });

    return NextResponse.json(transactions);
  } catch (error) {
    console.error('GET Transactions Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}

// --- POST: เพิ่มรายการโอนเงิน ---
export async function POST(request: Request) {
  try {
    const payload = await verifyAuth();
    if (!payload) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { accountId, date, description, amount, type, ref } = body;

    if (!accountId || !date || !description || amount === undefined) {
      return NextResponse.json({ message: 'Missing required fields' }, { status: 400 });
    }

    const transaction = await prisma.financialTransaction.create({
      data: {
        accountId,
        date: new Date(date),
        description,
        amount: parseFloat(amount),
        type: type || (parseFloat(amount) >= 0 ? 'IN' : 'OUT'),
        ref: ref || null,
      },
    });

    return NextResponse.json(transaction, { status: 201 });
  } catch (error) {
    console.error('POST Transaction Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}

// --- DELETE: ลบรายการโอนเงิน ---
export async function DELETE(request: Request) {
  try {
    const payload = await verifyAuth();
    if (!payload) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ message: 'Transaction ID required' }, { status: 400 });

    await prisma.financialTransaction.delete({ where: { id } });
    return NextResponse.json({ message: 'Deleted successfully' });
  } catch (error) {
    console.error('DELETE Transaction Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}

// --- PATCH: อัพเดทสถานะรายการโอนเงิน (bulk) ---
export async function PATCH(request: Request) {
  try {
    const payload = await verifyAuth();
    if (!payload) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    const body = await request.json() as { ids: string[]; status: string };
    const { ids, status } = body;

    if (!Array.isArray(ids) || ids.length === 0 || !status) {
      return NextResponse.json({ message: 'ids[] and status are required' }, { status: 400 });
    }

    const result = await prisma.financialTransaction.updateMany({
      where: { id: { in: ids } },
      data: { status },
    });

    return NextResponse.json({ count: result.count });
  } catch (error) {
    console.error('PATCH Transaction Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}
