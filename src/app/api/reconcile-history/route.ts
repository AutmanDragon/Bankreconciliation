import { NextResponse } from 'next/server';
import prisma from '@/app/lib/prisma';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';
import { writeAuditLog } from '@/app/lib/auditLog';

const JWT_SECRET_STRING = process.env.JWT_SECRET;
const COOKIE_NAME = 'authToken';

interface JwtPayload {
  userId: string;
  email?: string;
  role: string;
  [key: string]: unknown;
}

async function verifyAuth(): Promise<JwtPayload | null> {
  try {
    if (!JWT_SECRET_STRING) return null;
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;
    const secretKey = new TextEncoder().encode(JWT_SECRET_STRING);
    const { payload } = await jwtVerify<JwtPayload>(token, secretKey);
    return payload;
  } catch {
    return null;
  }
}

interface ReconcileHistoryItem {
  statementId: string;
  voucherId: string;
  statementDesc: string;
  voucherNo: string;
  amount: number;
}

interface PostBody {
  businessId: string;
  accountId: string;
  type: 'auto' | 'manual';
  items: ReconcileHistoryItem[];
}

// GET /api/reconcile-history?businessId=&accountId=
export async function GET(request: Request) {
  try {
    const payload = await verifyAuth();
    if (!payload) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get('businessId');
    const accountId = searchParams.get('accountId');

    if (!businessId) {
      return NextResponse.json({ message: 'businessId is required' }, { status: 400 });
    }

    const where = accountId ? { businessId, accountId } : { businessId };

    const history = await prisma.reconcileHistory.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(history);
  } catch (error) {
    console.error('[reconcile-history GET]', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/reconcile-history
export async function POST(request: Request) {
  try {
    const payload = await verifyAuth();
    if (!payload) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    const body = (await request.json()) as PostBody;
    const { businessId, accountId, type, items } = body;

    if (!businessId || !accountId || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ message: 'businessId, accountId, and items[] are required' }, { status: 400 });
    }

    const matchDate = new Date();

    const created = await prisma.reconcileHistory.createMany({
      data: items.map((item) => ({
        businessId,
        accountId,
        statementId: item.statementId,
        voucherId: item.voucherId,
        type: type ?? 'manual',
        matchDate,
        statementDesc: item.statementDesc,
        voucherNo: item.voucherNo,
        amount: item.amount,
      })),
    });

    await writeAuditLog({
      businessId,
      action: 'RECONCILE',
      entity: 'ReconcileHistory',
      detail: `ทำรายการกระทบยอด ${created.count} รายการ (${type ?? 'manual'})`,
      userId: payload.userId,
      userEmail: payload.email ?? null,
    });

    return NextResponse.json({ count: created.count });
  } catch (error) {
    console.error('[reconcile-history POST]', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
