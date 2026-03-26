import { NextResponse } from 'next/server';
// 1. นำเข้า prisma จากไฟล์กลาง ป้องกัน Database ค้าง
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

export async function POST(request: Request) {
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
      console.error('[/api/create] ERROR: Invalid token', err);
      return NextResponse.json({ message: 'Unauthorized - Invalid token' }, { status: 401 });
    }
    
    const userId = payload.userId;
    // ปิด Warning ของ ESLint เพราะเราเก็บ userRole ไว้เผื่อใช้เช็คสิทธิ์ในอนาคต
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const userRole = payload.role;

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

    // ตรวจสอบความถูกต้องของข้อมูล
    if (!businessType || !office || !businessName || !taxId || !address) {
      return NextResponse.json({ message: 'กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน' }, { status: 400 });
    }
    if (taxId.length !== 13) {
      return NextResponse.json({ message: 'เลขประจำตัวผู้เสียภาษีต้องมี 13 หลัก' }, { status: 400 });
    }
    if (branchCode && branchCode.length > 0 && branchCode.length !== 5) {
      return NextResponse.json({ message: 'รหัสสาขาต้องมี 5 หลัก' }, { status: 400 });
    }

    // 2. สร้างธุรกิจใหม่ และแอดผู้สร้างเป็น ADMIN ในตาราง BusinessMember ทันที
    const newBusiness = await prisma.business.create({
      data: {
        businessType,
        office,
        branchCode: branchCode || null,
        businessName,
        taxId,
        address,
        contact: contact || null,
        ownerId: userId,
        // 👇 เพิ่มส่วนนี้: ให้ผู้สร้างเป็น ADMIN อัตโนมัติในตารางพนักงาน
        members: {
          create: {
            userId: userId,
            role: 'ADMIN',
            status: 'Active'
          }
        }
      },
    });

    return NextResponse.json(newBusiness, { status: 201 });

  } catch (error) {
    console.error('Create Business Error:', error);
    return NextResponse.json({ message: 'Internal Server Error creating business' }, { status: 500 });
  }
}