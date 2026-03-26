import { NextResponse } from 'next/server';
// 1. นำเข้า prisma จากไฟล์กลาง ป้องกัน Database ค้าง
import { PrismaClient } from '@prisma/client';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';


const prisma = new PrismaClient(); // <-- เพิ่มบรรทัดนี้เพื่อสร้าง Instance ของ Prisma
const JWT_SECRET_STRING = process.env.JWT_SECRET;
const COOKIE_NAME = 'authToken';

async function getKey() {
  if (!JWT_SECRET_STRING) throw new Error('JWT_SECRET is not set');
  return new TextEncoder().encode(JWT_SECRET_STRING);
}

// --- ฟังก์ชัน GET: ดึงรายชื่อพนักงานทั้งหมด (เจ้าของ + พนักงาน) ---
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

    // ค้นหากิจการ พร้อมดึง "เจ้าของ" และ "พนักงาน (members)"
    const business = await prisma.business.findUnique({
        where: { id: businessId },
        include: {
            owner: true,
            members: {
                include: { user: true } // ดึงข้อมูล user ของแต่ละพนักงานมาด้วย
            }
        }
    });

    if (!business) return NextResponse.json({ message: 'Business not found' }, { status: 404 });

    // ตรวจสอบสิทธิ์ (ต้องเป็นเจ้าของ หรือเป็นพนักงานในร้านนี้ถึงจะดูรายชื่อได้)
    const isOwner = business.ownerId === userId;
    const isMember = business.members.some(m => m.userId === userId);
    if (!isOwner && !isMember) return NextResponse.json({ message: 'Forbidden' }, { status: 403 });

    // รวมรายชื่อ (เจ้าของกิจการ + พนักงานคนอื่นๆ)
    const membersList = [];
    
    // 1. ใส่เจ้าของกิจการเป็นคนแรกเสมอ
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ownerData = business.owner as any;
    membersList.push({
        id: ownerData.id,
        email: ownerData.email || '-',
        username: `${ownerData.username || 'เจ้าของกิจการ'} (เจ้าของ)`,
        role: 'ADMIN',
        status: 'Active'
    });

    // 2. ใส่พนักงานคนอื่นๆ ตามไป
    for (const member of business.members) {
        // 👇 เพิ่มเงื่อนไขดักไว้ เพื่อไม่ให้ชื่อเจ้าของแสดงซ้ำ 2 รอบในตาราง
        if (member.user.id !== business.ownerId) {
            membersList.push({
                id: member.user.id,
                email: member.user.email,
                username: member.user.username,
                role: member.role,
                status: member.status
            });
        }
    }

    return NextResponse.json(membersList, { status: 200 });

  } catch (error) {
    console.error('Fetch Users Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}

// --- ฟังก์ชัน POST: เพิ่มพนักงานใหม่เข้าร้าน ---
export async function POST(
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

    const body = await request.json();
    const { email, role } = body;

    if (!email) return NextResponse.json({ message: 'กรุณาระบุอีเมลพนักงาน' }, { status: 400 });

    // 1. เช็คว่าคนที่จะแอดมีสิทธิ์ไหม (ต้องเป็นเจ้าของ หรือพนักงานที่เป็น ADMIN)
    const business = await prisma.business.findUnique({
        where: { id: businessId },
        include: { members: true }
    });

    if (!business) return NextResponse.json({ message: 'Business not found' }, { status: 404 });

    const isOwner = business.ownerId === userId;
    const isAdminMember = business.members.some(m => m.userId === userId && m.role === 'ADMIN');
    
    if (!isOwner && !isAdminMember) {
        return NextResponse.json({ message: 'คุณไม่มีสิทธิ์เพิ่มพนักงานในกิจการนี้' }, { status: 403 });
    }

    // 2. ค้นหา User จาก Email ที่กรอกมา
    const targetUser = await prisma.user.findUnique({ where: { email } });
    if (!targetUser) {
        return NextResponse.json({ message: 'ไม่พบบัญชีผู้ใช้นี้ในระบบ BReco กรุณาให้พนักงานสมัครสมาชิกก่อน' }, { status: 404 });
    }

    // 3. ป้องกันไม่ให้แอดตัวเอง (เจ้าของ) หรือแอดคนที่อยู่ในร้านอยู่แล้ว
    if (targetUser.id === business.ownerId) {
        return NextResponse.json({ message: 'บัญชีนี้เป็นเจ้าของกิจการอยู่แล้ว' }, { status: 400 });
    }
    
    const alreadyMember = business.members.some(m => m.userId === targetUser.id);
    if (alreadyMember) {
        return NextResponse.json({ message: 'พนักงานคนนี้อยู่ในกิจการอยู่แล้ว' }, { status: 400 });
    }

    // 4. บันทึกพนักงานลงฐานข้อมูล
    const newMember = await prisma.businessMember.create({
        data: {
            businessId: businessId,
            userId: targetUser.id,
            role: role || 'USER',
            status: 'Active'
        }
    });

    return NextResponse.json({ message: 'Added successfully', member: newMember }, { status: 201 });

  } catch (error) {
    console.error('Add User Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}

// --- ฟังก์ชัน DELETE: ลบพนักงานออกจากร้าน ---
export async function DELETE(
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
    const currentUserId = verified.payload.userId as string;

    // รับ targetUserId จาก URL
    const { searchParams } = new URL(request.url);
    const targetUserId = searchParams.get('targetUserId');

    if (!targetUserId) {
        return NextResponse.json({ message: 'Target User ID is missing' }, { status: 400 });
    }

    // 1. ค้นหาข้อมูลกิจการเพื่อเช็คสิทธิ์
    const business = await prisma.business.findUnique({
        where: { id: businessId },
        include: { members: true }
    });

    if (!business) return NextResponse.json({ message: 'Business not found' }, { status: 404 });

    // 2. เช็คว่าคนสั่งลบ มีสิทธิ์ไหม (ต้องเป็นเจ้าของ หรือ ADMIN)
    const isOwner = business.ownerId === currentUserId;
    const isAdminMember = business.members.some(m => m.userId === currentUserId && m.role === 'ADMIN');

    if (!isOwner && !isAdminMember) {
        return NextResponse.json({ message: 'คุณไม่มีสิทธิ์ลบพนักงาน' }, { status: 403 });
    }

    // 3. ป้องกันการลบ "เจ้าของกิจการ"
    if (targetUserId === business.ownerId) {
        return NextResponse.json({ message: 'ไม่สามารถลบเจ้าของกิจการได้' }, { status: 400 });
    }

    // 4. ลบข้อมูลจาก Database
    const deleteResult = await prisma.businessMember.deleteMany({
        where: {
            businessId: businessId,
            userId: targetUserId
        }
    });

    if (deleteResult.count === 0) {
        return NextResponse.json({ message: 'ไม่พบพนักงานคนนี้ในกิจการ' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Deleted successfully' }, { status: 200 });

  } catch (error) {
    console.error('Delete User Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}

// --- ฟังก์ชัน PATCH: เปลี่ยนระดับสิทธิ์ผู้ใช้งาน (สลับ Role) ---
export async function PATCH(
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
    const currentUserId = verified.payload.userId as string;

    // รับข้อมูลจากหน้าเว็บว่า จะเปลี่ยนสิทธิ์ใคร และเปลี่ยนเป็นอะไร
    const body = await request.json();
    const { targetUserId, newRole } = body;

    if (!targetUserId || !newRole) {
        return NextResponse.json({ message: 'ข้อมูลไม่ครบถ้วน' }, { status: 400 });
    }

    // 1. ค้นหาข้อมูลกิจการเพื่อเช็คสิทธิ์
    const business = await prisma.business.findUnique({
        where: { id: businessId },
        include: { members: true }
    });

    if (!business) return NextResponse.json({ message: 'Business not found' }, { status: 404 });

    // 2. เช็คว่าคนสั่งเปลี่ยน มีสิทธิ์ไหม (ต้องเป็นเจ้าของ หรือ ADMIN)
    const isOwner = business.ownerId === currentUserId;
    const isAdminMember = business.members.some(m => m.userId === currentUserId && m.role === 'ADMIN');

    if (!isOwner && !isAdminMember) {
        return NextResponse.json({ message: 'คุณไม่มีสิทธิ์เปลี่ยนสิทธิ์พนักงาน' }, { status: 403 });
    }

    // 3. ป้องกันการเปลี่ยนสิทธิ์ "เจ้าของกิจการ"
    if (targetUserId === business.ownerId) {
        return NextResponse.json({ message: 'ไม่สามารถเปลี่ยนระดับสิทธิ์ของเจ้าของกิจการได้' }, { status: 400 });
    }

    // 4. อัปเดตข้อมูลใน Database
    const updateResult = await prisma.businessMember.updateMany({
        where: {
            businessId: businessId,
            userId: targetUserId
        },
        data: {
            role: newRole
        }
    });

    if (updateResult.count === 0) {
        return NextResponse.json({ message: 'ไม่พบพนักงานคนนี้ในกิจการ' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Role updated successfully' }, { status: 200 });

  } catch (error) {
    console.error('Update Role Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}