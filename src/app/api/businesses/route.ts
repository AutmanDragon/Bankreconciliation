import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { cookies } from 'next/headers'; 
import { jwtVerify } from 'jose'; 


const prisma = new PrismaClient();
// --- 1. คัดลอกฟังก์ชัน getKey และค่าคงที่มา ---
const JWT_SECRET_STRING = process.env.JWT_SECRET;
const COOKIE_NAME = 'authToken';

async function getKey() {
  if (!JWT_SECRET_STRING) {
    throw new Error('JWT_SECRET environment variable is not set');
  }
  return new TextEncoder().encode(JWT_SECRET_STRING);
}

// --- 2. อัปเดต Interface ให้รู้จัก role ---
interface JwtPayload {
    userId: string;
    role: string; // <-- เพิ่มบรรทัดนี้
    [key: string]: unknown;
}
// ------------------------------------

export async function GET() { 
  try {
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
      // --- 3. อัปเดตการตรวจสอบ Payload ---
      if (!payload.userId || !payload.role) { // <-- เช็ค role ด้วย
         throw new Error('Invalid token payload');
      }
    } catch (err) {
      console.error('[/api/businesses] ERROR: Invalid token', err);
      return NextResponse.json({ message: 'Unauthorized - Invalid token' }, { status: 401 });
    }
    
    const userId = payload.userId;
    // (เรายังไม่ได้ใช้ role ในนี้ แต่ดึงมาไว้ก่อน)
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const userRole = payload.role; 

    const businesses = await prisma.business.findMany({
      where: {
        ownerId: userId, 
      },
      select: { 
        id: true,
        businessName: true,
        office: true,
      }
    });

    return NextResponse.json(businesses, { status: 200 });

  } catch (error) {
    console.error('Get Businesses Error:', error);
    return NextResponse.json({ message: 'Internal Server Error fetching businesses' }, { status: 500 });
  }
}

