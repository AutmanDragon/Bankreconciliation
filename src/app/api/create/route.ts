import { NextResponse } from 'next/server';
// --- 1. แก้ไข Import ให้ใช้ Shared Prisma Client ---
import { PrismaClient } from '@prisma/client';
// ---------------------------------------------
import { cookies } from 'next/headers'; // 2. Import cookies
import { jwtVerify } from 'jose'; // 3. Import jose

const prisma = new PrismaClient();
// --- 4. คัดลอกฟังก์ชัน getKey และค่าคงที่มา ---
const JWT_SECRET_STRING = process.env.JWT_SECRET;
const COOKIE_NAME = 'authToken';

async function getKey() {
  if (!JWT_SECRET_STRING) {
    throw new Error('JWT_SECRET environment variable is not set');
  }
  return new TextEncoder().encode(JWT_SECRET_STRING);
}

// --- 5. อัปเดต Interface ให้รู้จัก role ---
interface JwtPayload {
    userId: string;
    role: string; // <-- เพิ่มบรรทัดนี้
    [key: string]: unknown;
}
// ----------------------------------------------------

export async function POST(request: Request) {
  try {
    // --- 6. ตรวจสอบ Token และดึง userId + role ---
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
      if (!payload.userId || !payload.role) { // เช็ค role ด้วย
         throw new Error('Invalid token payload');
      }
    } catch (err) {
      console.error('[/api/create] ERROR: Invalid token', err);
      return NextResponse.json({ message: 'Unauthorized - Invalid token' }, { status: 401 });
    }
    
    const userId = payload.userId; // ID ของผู้ใช้
    const userRole = payload.role; // Role ของผู้ใช้ (เช่น "USER" หรือ "ADMIN")
    // -------------------------------------------------------

    // --- 7. (ตัวอย่าง) การตรวจสอบสิทธิ์ (Authorization) ---
    // ถ้าคุณต้องการให้เฉพาะ ADMIN สร้างได้ ให้เปิดใช้ส่วนนี้
    /*
    if (userRole !== 'ADMIN') {
        return NextResponse.json({ message: 'Forbidden: You do not have permission to create a business' }, { status: 403 });
    }
    */
    // ----------------------------------------------------

    // 8. ดึงข้อมูลฟอร์มจาก body
    const body = await request.json();
    const { 
      businessType, 
      office, 
      branchCode, 
      businessName, 
      taxId, 
      address, 
      contact 
    } = body;

    // 9. ตรวจสอบความถูกต้องของข้อมูล (Server-side validation)
    if (!businessType || !office || !businessName || !taxId || !address) {
      return NextResponse.json({ message: 'กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน' }, { status: 400 });
    }
    if (taxId.length !== 13) {
      return NextResponse.json({ message: 'เลขประจำตัวผู้เสียภาษีต้องมี 13 หลัก' }, { status: 400 });
    }
    if (branchCode && branchCode.length > 0 && branchCode.length !== 5) {
      return NextResponse.json({ message: 'รหัสสาขาต้องมี 5 หลัก' }, { status: 400 });
    }

    // 10. สร้างธุรกิจใหม่ โดยใช้ userId จริง
    const newBusiness = await prisma.business.create({
      data: {
        businessType,
        office,
        branchCode: branchCode || null,
        businessName,
        taxId,
        address,
        contact: contact || null,
        ownerId: userId, // <-- ใช้ userId จริง
      },
    });

    return NextResponse.json(newBusiness, { status: 201 }); // 201 Created

  } catch (error) {
    console.error('Create Business Error:', error);
    return NextResponse.json({ message: 'Internal Server Error creating business' }, { status: 500 });
  }
}

