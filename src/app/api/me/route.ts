import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';

const prisma = new PrismaClient();

// (คัดลอกฟังก์ชัน getKey, COOKIE_NAME, JwtPayload Interface มาจาก API อื่นๆ)
const JWT_SECRET_STRING = process.env.JWT_SECRET;
const COOKIE_NAME = 'authToken';

async function getKey() {
  if (!JWT_SECRET_STRING) {
    throw new Error('JWT_SECRET environment variable is not set');
  }
  return new TextEncoder().encode(JWT_SECRET_STRING);
}

interface JwtPayload {
    userId: string;
    role: string;
    [key: string]: unknown;
}
// ----------------------------------------------------

export async function GET() { 
  try {
    // 1. ตรวจสอบ Token (เหมือน API อื่นๆ)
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
      if (!payload.userId) {
         throw new Error('Invalid token payload');
      }
    } catch  {
      return NextResponse.json({ message: 'Unauthorized - Invalid token' }, { status: 401 });
    }
    
    // 2. ดึง userId จาก Token
    const userId = payload.userId;

    // 3. ค้นหาผู้ใช้ในฐานข้อมูล
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: { // 4. เลือกเฉพาะข้อมูลที่ปลอดภัยที่จะส่งกลับไป
        id: true,
        email: true,
        username: true, // <-- นี่คือชื่อจริงที่เราต้องการ
        role: true,
      }
    });

    if (!user) {
      return NextResponse.json({ message: 'User not found' }, { status: 404 });
    }

    // 5. ส่งข้อมูลผู้ใช้กลับไป
    return NextResponse.json(user, { status: 200 });

  } catch (error) {
    console.error('Get User (Me) Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}
