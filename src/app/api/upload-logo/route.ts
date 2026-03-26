import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { cookies } from 'next/headers'; 
import { jwtVerify } from 'jose'; 
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

const prisma = new PrismaClient();
const JWT_SECRET_STRING = process.env.JWT_SECRET;
const COOKIE_NAME = 'authToken';

async function getKey() {
  if (!JWT_SECRET_STRING) {
    throw new Error('JWT_SECRET environment variable is not set');
  }
  return new TextEncoder().encode(JWT_SECRET_STRING);
}

export async function POST(request: Request) {
  try {
    // 1. ตรวจสอบสิทธิ์ (Authentication)
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    const secretKey = await getKey();
    const verified = await jwtVerify(token, secretKey);
    const userId = verified.payload.userId as string;

    if (!userId) return NextResponse.json({ message: 'Invalid token' }, { status: 401 });

    // 2. รับข้อมูลไฟล์จาก Frontend
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const businessId = formData.get('businessId') as string;

    if (!file || !businessId) {
      return NextResponse.json({ message: 'File and businessId are required' }, { status: 400 });
    }

    // 3. ตรวจสอบว่าผู้ใช้คนนี้เป็นเจ้าของกิจการนี้จริงๆ (ป้องกันคนอื่นมาแอบเปลี่ยน)
    const business = await prisma.business.findFirst({
        where: { id: businessId, ownerId: userId },
        select: { id: true } // <-- เพิ่มบรรทัดนี้ เพื่อบอกว่าเอาแค่ ID พอ
    });
    if (!business) {
        return NextResponse.json({ message: 'Business not found or unauthorized' }, { status: 403 });
    }

    // 4. แปลงไฟล์เป็น Buffer เพื่อเตรียมเซฟลงเครื่อง
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // 5. กำหนดโฟลเดอร์ที่จะเซฟ (public/uploads/logos)
    const uploadDir = join(process.cwd(), 'public', 'uploads', 'logos');
    
    // สร้างโฟลเดอร์ถ้ายังไม่มี
    try {
        await mkdir(uploadDir, { recursive: true });
    } catch (e) {
        // ละเว้น error ถ้าโฟลเดอร์มีอยู่แล้ว
    }

    // 6. ตั้งชื่อไฟล์ใหม่ให้ไม่ซ้ำกัน (ID กิจการ + เวลาปัจจุบัน + ชื่อไฟล์เดิม)
    // แปลงชื่อไฟล์ให้รองรับภาษาไทยหรือเว้นวรรคด้วยการลบอักขระพิเศษออก
    const safeFilename = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '');
    const filename = `${businessId}-${Date.now()}-${safeFilename}`;
    const filepath = join(uploadDir, filename);

    // 7. เซฟไฟล์ลงโฟลเดอร์
    await writeFile(filepath, buffer);

    // 8. อัปเดต Path ของรูปลงใน Database
    const fileUrl = `/uploads/logos/${filename}`; // พาร์ทสำหรับให้หน้าเว็บเรียกดู
    await prisma.business.update({
        where: { id: businessId },
        data: { logo: fileUrl }
    });

    // 9. ส่งผลลัพธ์กลับไปให้ Frontend
    return NextResponse.json({ message: 'Upload success', logoUrl: fileUrl }, { status: 200 });

  } catch (error) {
    console.error('Upload Logo Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}