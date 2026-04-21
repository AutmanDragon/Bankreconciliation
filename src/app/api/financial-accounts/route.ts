import { NextResponse } from 'next/server';
import prisma from '../../lib/prisma';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';
import { writeAuditLog } from '../../lib/auditLog';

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

// --- GET: ดึงรายการบัญชีการเงินทั้งหมดของกิจการ ---
export async function GET(request: Request) {
  try {
    const payload = await verifyAuth();
    if (!payload) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get('businessId');
    if (!businessId) return NextResponse.json({ message: 'businessId required' }, { status: 400 });

    const accounts = await prisma.financialAccount.findMany({
      where: { businessId },
      orderBy: { createdAt: 'asc' },
      include: { transactions: { select: { amount: true } } },
    });

    const result = accounts.map(({ transactions, ...acc }) => ({
      ...acc,
      currentBalance: acc.initialBalance + transactions.reduce((s, t) => s + t.amount, 0),
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error('GET FinancialAccounts Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}

// --- POST: สร้างบัญชีการเงินใหม่ ---
export async function POST(request: Request) {
  try {
    const payload = await verifyAuth();
    if (!payload) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { businessId, type, name, code, initialBalance, bankName, accountNumber, provider, icon } = body;

    if (!businessId || !type || !name || !code) {
      return NextResponse.json({ message: 'Missing required fields' }, { status: 400 });
    }

    const account = await prisma.financialAccount.create({
      data: {
        businessId,
        type,
        name,
        code,
        initialBalance: parseFloat(initialBalance) || 0,
        bankName: bankName || null,
        accountNumber: accountNumber || null,
        provider: provider || null,
        icon: icon || '💵',
      },
    });

    await writeAuditLog({
      businessId,
      action: 'CREATE',
      entity: 'FinancialAccount',
      entityId: account.id,
      detail: `สร้างบัญชีการเงิน ${name} (${code})`,
      userId: payload.userId,
      userEmail: payload.email as string,
    });

    return NextResponse.json(account, { status: 201 });
  } catch (error) {
    console.error('POST FinancialAccount Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}

// --- PUT: แก้ไขบัญชีการเงิน ---
export async function PUT(request: Request) {
  try {
    const payload = await verifyAuth();
    if (!payload) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { id, type, name, code, initialBalance, bankName, accountNumber, provider, icon } = body;

    if (!id) return NextResponse.json({ message: 'Account ID required' }, { status: 400 });

    const updated = await prisma.financialAccount.update({
      where: { id },
      data: {
        type,
        name,
        code,
        initialBalance: parseFloat(initialBalance) || 0,
        bankName: bankName || null,
        accountNumber: accountNumber || null,
        provider: provider || null,
        icon: icon || '💵',
      },
    });

    await writeAuditLog({
      businessId: updated.businessId,
      action: 'UPDATE',
      entity: 'FinancialAccount',
      entityId: updated.id,
      detail: `แก้ไขบัญชีการเงิน ${updated.name} (${updated.code})`,
      userId: payload.userId,
      userEmail: payload.email as string,
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT FinancialAccount Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}

// --- DELETE: ลบบัญชีการเงิน ---
export async function DELETE(request: Request) {
  try {
    const payload = await verifyAuth();
    if (!payload) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ message: 'Account ID required' }, { status: 400 });

    // ดึงข้อมูล account ก่อน เพื่อเอา businessId และ name สำหรับ audit log
    const existing = await prisma.financialAccount.findUnique({ where: { id }, select: { businessId: true, name: true, code: true } });

    await prisma.financialAccount.delete({ where: { id } });

    if (existing) {
      await writeAuditLog({
        businessId: existing.businessId,
        action: 'DELETE',
        entity: 'FinancialAccount',
        entityId: id,
        detail: `ลบบัญชีการเงิน ${existing.name} (${existing.code})`,
        userId: payload.userId,
        userEmail: payload.email as string,
      });
    }

    return NextResponse.json({ message: 'Deleted successfully' });
  } catch (error) {
    console.error('DELETE FinancialAccount Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}
