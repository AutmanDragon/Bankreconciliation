import { NextResponse } from 'next/server';
// 1. แก้ไข: เปลี่ยนมาดึง Prisma จากไฟล์กลาง ป้องกัน Database ค้าง
import { PrismaClient } from '@prisma/client';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';


const prisma = new PrismaClient(); // <-- สร้าง Instance ของ Prisma
const JWT_SECRET_STRING = process.env.JWT_SECRET;
const COOKIE_NAME = 'authToken';

async function getKey() {
  if (!JWT_SECRET_STRING) {
    throw new Error('JWT_SECRET environment variable is not set');
  }
  return new TextEncoder().encode(JWT_SECRET_STRING);
}

// 3. อัปเดต Interface ให้รู้จัก role
interface JwtPayload {
    userId: string;
    role: string;
    [key: string]: unknown;
}
// ----------------------------------------------------

export async function GET(request: Request) { 
  try {
    // --- 4. ตรวจสอบ Token และเอา userId + role ออกมา ---
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    let payload: JwtPayload;
    try {
      const secretKey = await getKey();
      const verified = await jwtVerify<JwtPayload>(token, secretKey);
      payload = verified.payload;
      // 5. อัปเดตการตรวจสอบ Payload ให้เช็ค role ด้วย
      if (!payload.userId || !payload.role) { 
         throw new Error('Invalid token payload');
      }
    } catch  {
      return NextResponse.json({ message: 'Unauthorized - Invalid token' }, { status: 401 });
    }
    const userId = payload.userId;
    // (เรายังไม่ได้ใช้ role ในนี้ แต่ดึงมาไว้ก่อน)
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const userRole = payload.role;
    // ---------------------------------

    // --- 6. ดึง businessId จาก URL Query ---
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get('businessId');

    if (!businessId) {
      return NextResponse.json({ message: 'Business ID is required' }, { status: 400 });
    }

    // --- 7. ตรวจสอบความเป็นเจ้าของ หรือ สิทธิ์พนักงาน (แก้ไขตรงนี้!) ---
    const business = await prisma.business.findFirst({
        where: {
            id: businessId,
            // 👇 ใช้ OR เพื่ออนุญาตให้ทั้ง "เจ้าของ" และ "พนักงาน" เข้าถึงได้
            OR: [
                { ownerId: userId }, 
                { members: { some: { userId: userId, status: 'Active' } } } 
            ]
        },
        select: {
            id: true
        }
    });

    if (!business) {
        return NextResponse.json({ message: 'Business not found or access denied' }, { status: 404 });
    }

    // --- 8. (จำลอง) การดึงข้อมูลสรุป (เหมือนเดิม) ---
    const summaryData = {
      monthIncome: Math.floor(Math.random() * 500000) + 100000, 
      monthExpense: Math.floor(Math.random() * 200000),
      pendingDocs: Math.floor(Math.random() * 10),
      latestTx: [
         { id: 1, date: new Date().toISOString(), type: 'INCOME', amount: 150000, note: 'ข้อมูลจริงจาก API (จำลอง)' },
         { id: 2, date: new Date().toISOString(), type: 'EXPENSE', amount: 4200, note: 'ค่าไฟ (จำลอง)' },
      ]
    };

    return NextResponse.json(summaryData, { status: 200 });

  } catch (error) {
    console.error('Get Dashboard Data Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}