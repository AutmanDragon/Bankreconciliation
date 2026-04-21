import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';
import { supabaseAdmin } from '../../lib/supabase-admin';

import { v4 as uuidv4 } from 'uuid'; // 2. Import UUID


const prisma = new PrismaClient();
// (ฟังก์ชัน getKey, COOKIE_NAME, JwtPayload Interface ... เหมือนเดิม)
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

// --- 1. ฟังก์ชัน GET (ดึงรายการเอกสาร) ---
// (อัปเดตให้ดึง "filePath" ที่เราเพิ่งเพิ่มใน schema)
export async function GET(request: Request) {
  try {
    // (ตรวจสอบ Token ... เหมือนเดิม)
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    let payload: JwtPayload;
    try {
      const secretKey = await getKey();
      const verified = await jwtVerify<JwtPayload>(token, secretKey);
      payload = verified.payload;
      if (!payload.userId || !payload.role) throw new Error('Invalid token payload');
    } catch {
      return NextResponse.json({ message: 'Unauthorized - Invalid token' }, { status: 401 });
    }
    
    const userId = payload.userId;
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get('businessId');

    if (!businessId) {
      return NextResponse.json({ message: 'Business ID is required' }, { status: 400 });
    }

    // 1.2 ดึงข้อมูลเอกสารจาก DB
    const documents = await prisma.document.findMany({
      where: { ownerId: userId, businessId: businessId },
      // --- 3. แก้ไข Select ---
      select: {
        id: true,
        fileName: true,
        fileSize: true,
        importType: true,
        status: true,
        uploadedAt: true,
        filePath: true, // <-- 3. ดึง "ที่อยู่ไฟล์" มาด้วย
        owner: {
          select: { username: true }
        }
      },
      // -----------------------
      orderBy: { uploadedAt: 'desc' }
    });

    return NextResponse.json(documents, { status: 200 });
  } catch (error) {
    console.error('Get Documents Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}

// --- 2. ฟังก์ชัน POST (อัปโหลดไฟล์จริง) ---
export async function POST(request: Request) {
  try {
    // 2.1 ตรวจสอบ Token (เหมือนเดิม)
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    let payload: JwtPayload;
    try {
      const secretKey = await getKey();
      const verified = await jwtVerify<JwtPayload>(token, secretKey);
      payload = verified.payload;
      if (!payload.userId || !payload.role) throw new Error('Invalid token payload');
    } catch  {
      return NextResponse.json({ message: 'Unauthorized - Invalid token' }, { status: 401 });
    }
    const userId = payload.userId;

    // --- 2.2 รับข้อมูลแบบ FormData (ไม่ใช่ JSON) ---
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const importType = formData.get('importType') as string | null;
    const businessId = formData.get('businessId') as string | null;

    if (!file || !importType || !businessId) {
      return NextResponse.json({ message: 'Missing required fields (file, importType, businessId)' }, { status: 400 });
    }
    // ----------------------------------------

    // 2.3 สร้าง "ที่อยู่" (Path) สำหรับไฟล์ใน Storage
    // (เช่น: 'public/user_123/business_456/abc-123-filename.pdf')
    const fileExtension = file.name.split('.').pop();
    const uniqueFileName = `${uuidv4()}.${fileExtension}`;
    // (เราจะเก็บไฟล์ใน 'documents' bucket โดยใช้ Path ที่มี userId/businessId)
    const filePath = `${userId}/${businessId}/${uniqueFileName}`; // <-- นี่คือ "ที่อยู่" ที่เราจะเก็บใน DB

    // 2.4 อัปโหลดไฟล์ไปที่ Supabase Storage
    const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
      .from('documents') // <-- ชื่อ "Bucket" ที่เราสร้างใน Supabase
      .upload(filePath, file);

    if (uploadError) {
      console.error('Supabase Upload Error:', uploadError);
      throw new Error('Failed to upload file to storage');
    }

    // 2.5 บันทึก "ข้อมูลอ้างอิง" (Metadata) ลงใน Prisma (PostgreSQL)
    const newDocument = await prisma.document.create({
      data: {
        fileName: file.name,
        fileSize: file.size,
        importType: importType,
        filePath: uploadData.path, // <-- 2.6 บันทึก "ที่อยู่" (ไม่ใช่ content)
        ownerId: userId,
        businessId: businessId,
        status: 'PENDING',
      }
    });
    
    // (ไม่ต้องลบ content เพราะเราไม่ได้สร้างมัน)
    return NextResponse.json(newDocument, { status: 201 });

  } catch (error) {
    console.error('Create Document Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}

// --- 3. ฟังก์ชัน DELETE (ลบไฟล์และข้อมูล) ---
export async function DELETE(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    let payload: JwtPayload;
    try {
      const secretKey = await getKey();
      const verified = await jwtVerify<JwtPayload>(token, secretKey);
      payload = verified.payload;
      if (!payload.userId || !payload.role) throw new Error('Invalid token payload');
    } catch {
      return NextResponse.json({ message: 'Unauthorized - Invalid token' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const docId = searchParams.get('docId');

    if (!docId) {
      return NextResponse.json({ message: 'Document ID is required' }, { status: 400 });
    }

    const document = await prisma.document.findUnique({
      where: { id: docId }
    });

    if (!document) {
      return NextResponse.json({ message: 'Document not found' }, { status: 404 });
    }

    // ลบไฟล์ออกจาก Supabase Storage (ถ้ามี)
    if (document.filePath) {
      const { error: removeError } = await supabaseAdmin.storage
        .from('documents')
        .remove([document.filePath]);
        
      if (removeError) {
        console.error('Supabase Delete Error:', removeError);
      }
    }

    // ลบข้อมูลจากฐานข้อมูล (Cascade จะลาก Report ที่เกี่ยวข้องไปด้วยถ้าเป็น Statement)
    await prisma.document.delete({
      where: { id: docId }
    });

    return NextResponse.json({ message: 'Document deleted successfully' }, { status: 200 });

  } catch (error) {
    console.error('Delete Document Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}
