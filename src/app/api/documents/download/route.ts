import { NextResponse } from 'next/server';
import prisma from '../../../lib/prisma';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';
import { supabaseAdmin } from '../../../lib/supabase-admin'; // Import Supabase Admin

// (คัดลอกฟังก์ชัน getKey, COOKIE_NAME, JwtPayload Interface)
const JWT_SECRET_STRING = process.env.JWT_SECRET;
const COOKIE_NAME = 'authToken';
async function getKey() {
  if (!JWT_SECRET_STRING) throw new Error('JWT_SECRET environment variable is not set');
  return new TextEncoder().encode(JWT_SECRET_STRING);
}
interface JwtPayload {
    userId: string;
    role: string;
    [key: string]: unknown;
}
// ----------------------------------------------------

// ใช้ POST method เพื่อรับ 'filePath'
export async function POST(request: Request) {
  try {
    // --- 1. ตรวจสอบ Token (เหมือน API อื่นๆ) ---
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    let payload: JwtPayload;
    try {
      const secretKey = await getKey();
      const verified = await jwtVerify<JwtPayload>(token, secretKey);
      payload = verified.payload;
      if (!payload.userId) throw new Error('Invalid token payload');
    } catch  {
      return NextResponse.json({ message: 'Unauthorized - Invalid token' }, { status: 401 });
    }
    const userId = payload.userId;
    // ---------------------------------

    // --- 2. รับ 'filePath' ที่ Client ส่งมา ---
    const body: { filePath: string } = await request.json();
    const { filePath } = body;
    if (!filePath) {
      return NextResponse.json({ message: 'File path is required' }, { status: 400 });
    }

    // --- 3. ตรวจสอบความเป็นเจ้าของ (Security Check) ---
    // เช็คใน DB ว่า User คนนี้ เป็นเจ้าของไฟล์นี้จริงหรือไม่
    const document = await prisma.document.findFirst({
      where: {
        filePath: filePath,
        ownerId: userId, // <-- สำคัญมาก
      }
    });

    if (!document) {
      // ถ้าหาไม่เจอ (ไฟล์นี้ไม่มีอยู่ หรือ User นี้ไม่ใช่เจ้าของ)
      return NextResponse.json({ message: 'File not found or access denied' }, { status: 404 });
    }
    // ---------------------------------

    // --- 4. สร้าง "ลายเซ็น" (Presigned URL) ---
    // (บัตรอนุญาตดาวน์โหลดชั่วคราว 60 วินาที)
    const { data, error } = await supabaseAdmin.storage
      .from('documents') // <-- ชื่อ Bucket
      .createSignedUrl(filePath, 60); // 60 = 60 วินาที

    if (error) {
      throw error;
    }

    // 5. ส่ง URL ที่มีลายเซ็นกลับไปให้ Frontend
    return NextResponse.json({ url: data.signedUrl }, { status: 200 });

  } catch (error) {
    console.error('Download Document Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}

