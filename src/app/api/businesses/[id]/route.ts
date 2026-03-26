import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';

const JWT_SECRET_STRING = process.env.JWT_SECRET;
const COOKIE_NAME = 'authToken';
const prisma = new PrismaClient();


async function getKey() {
  if (!JWT_SECRET_STRING) throw new Error('JWT_SECRET is not set');
  return new TextEncoder().encode(JWT_SECRET_STRING);
}

// --- 1. ฟังก์ชัน GET: ดึงข้อมูลกิจการมาแสดง ---
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await params;
    const businessId = resolvedParams.id;
    if (!businessId) return NextResponse.json({ message: 'Business ID is missing' }, { status: 400 });

    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    const secretKey = await getKey();
    const verified = await jwtVerify(token, secretKey);
    const userId = verified.payload.userId as string;

    const business = await prisma.business.findUnique({
        where: { id: businessId },
        include: { members: true }
    });

    if (!business) return NextResponse.json({ message: 'Business not found' }, { status: 404 });

    const isOwner = business.ownerId === userId;
    const isMember = business.members.some(m => m.userId === userId);
    
    if (!isOwner && !isMember) {
        return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json(business, { status: 200 });
  } catch (error) {
    console.error('Get Business Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}

// --- 2. ฟังก์ชัน PUT: บันทึกข้อมูลและนโยบายบัญชี (ถ้าไม่มีตัวนี้จะขึ้น 405) ---
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await params;
    const businessId = resolvedParams.id;
    
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    const secretKey = await getKey();
    const verified = await jwtVerify(token, secretKey);
    const userId = verified.payload.userId as string;

    const body = await request.json();

    const business = await prisma.business.findUnique({
        where: { id: businessId },
        include: { members: true }
    });

    if (!business) return NextResponse.json({ message: 'Business not found' }, { status: 404 });

    // 🌟 เช็คสิทธิ์ ADMIN
    const isOwner = business.ownerId === userId;
    const isAdmin = business.members.some(m => m.userId === userId && m.role === 'ADMIN');
    
    if (!isOwner && !isAdmin) {
        return NextResponse.json({ message: 'Forbidden: คุณไม่มีสิทธิ์แก้ไขข้อมูล' }, { status: 403 });
    }

    // 🌟 อัปเดตข้อมูลรวมถึงช่อง data
    const updatedBusiness = await prisma.business.update({
      where: { id: businessId },
      data: {
        businessName: body.businessName,
        businessType: body.businessType,
        taxId: body.taxId,
        branchCode: body.branchCode,
        office: body.office,
        address: body.address,
        contact: body.contact,
        data: body.data, // เซฟนโยบายบัญชีตรงนี้
      }
    });

    return NextResponse.json(updatedBusiness, { status: 200 });
  } catch (error) {
    console.error('Update Business Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}