import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
// หมายเหตุ: ในระบบจริง เราจะต้องมีวิธีหา user ปัจจุบัน เช่นจาก session หรือ token
// import { getServerSession } from "next-auth/next" 

export async function POST(request: Request) {
  // **ในระบบจริง**: ส่วนนี้จะต้องใช้เพื่อหาว่าใครคือผู้ใช้ที่ login อยู่
  // const session = await getServerSession(authOptions);
  // if (!session || !session.user) {
  //   return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  // }
  // const userId = session.user.id;
  
  // **สำหรับตอนนี้**: เราจะใช้ userId ที่มีอยู่แล้วใน DB เป็นตัวอย่างไปก่อน
  // ให้คุณไปที่ Prisma Studio แล้วคัดลอก id ของ user ที่คุณสมัครไว้มาใส่ตรงนี้
  const placeholderUserId = "cmgxvt4gt0000j4w0g36fgk9r"; // <--- **สำคัญ: แก้เป็น ID ของ User ที่มีอยู่จริง**

  try {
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

    // --- Server-side validation ---
    if (!businessType || !office || !businessName || !taxId || !address) {
      return NextResponse.json({ message: 'กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน' }, { status: 400 });
    }
    if (branchCode && branchCode.length !== 5) {
        return NextResponse.json({ message: 'รหัสสาขาต้องมี 5 หลัก' }, { status: 400 });
    }
    if (taxId.length !== 13) {
        return NextResponse.json({ message: 'เลขประจำตัวผู้เสียภาษีต้องมี 13 หลัก' }, { status: 400 });
    }
    // --------------------------------

    const newBusiness = await prisma.business.create({
      data: {
        businessType,
        office,
        branchCode,
        businessName,
        taxId,
        address,
        contact,
        ownerId: placeholderUserId, // เชื่อมต่อธุรกิจนี้กับ user เจ้าของ
      },
    });

    return NextResponse.json(newBusiness, { status: 201 });

  } catch (error) {
    console.error('Create Business Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}
