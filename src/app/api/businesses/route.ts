import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { cookies } from 'next/headers'; 
import { jwtVerify } from 'jose'; 


const prisma = new PrismaClient(); // <-- เพิ่มบรรทัดนี้เพื่อสร้าง Instance ของ Prisma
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
      if (!payload.userId || !payload.role) {
         throw new Error('Invalid token payload');
      }
    } catch (err) {
      console.error('[/api/businesses] ERROR: Invalid token', err);
      return NextResponse.json({ message: 'Unauthorized - Invalid token' }, { status: 401 });
    }
    
    const userId = payload.userId;

    // 👇 1. ค้นหากิจการที่ "เป็นเจ้าของ" หรือ "ถูกเชิญเป็นพนักงาน"
    const businesses = await prisma.business.findMany({
      where: {
        OR: [
            { ownerId: userId },
            { members: { some: { userId: userId, status: 'Active' } } }
        ]
      },
      // 👇 2. ดึงข้อมูลพนักงานมาด้วย เพื่อเอามาคำนวณสิทธิ์
      include: {
          members: true 
      },
      orderBy: { createdAt: 'desc' }
    });

    // 👇 3. จัดรูปแบบข้อมูลที่จะส่งกลับไป และคำนวณ Role
    const result = businesses.map(biz => {
        const isOwner = biz.ownerId === userId;
        const memberData = biz.members.find(m => m.userId === userId);
        
        // ถ้าเป็นเจ้าของ ให้เป็น ADMIN เสมอ, ถ้าไม่ใช่ ให้ดึง Role จากตารางพนักงาน
        const myRoleInThisBusiness = isOwner ? 'ADMIN' : (memberData?.role || 'USER');

        return {
            id: biz.id,
            businessName: biz.businessName,
            businessType: biz.businessType,
            office: biz.office,
            branchCode: biz.branchCode,
            taxId: biz.taxId,
            address: biz.address,
            contact: biz.contact,
            logo: biz.logo,
            role: myRoleInThisBusiness // 🌟 นี่คือหัวใจสำคัญ! ส่งสิทธิ์ของร้านนี้ไปให้หน้าเว็บ
        };
    });

    return NextResponse.json(result, { status: 200 });

  } catch (error) {
    console.error('Get Businesses Error:', error);
    return NextResponse.json({ message: 'Internal Server Error fetching businesses' }, { status: 500 });
  }
}