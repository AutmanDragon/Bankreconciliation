import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
// หมายเหตุ: ในระบบจริง เราจะต้องมีวิธีหา user ปัจจุบัน เช่นจาก session หรือ token

export async function GET() {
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
    const businesses = await prisma.business.findMany({
      where: {
        ownerId: placeholderUserId, // ค้นหาเฉพาะธุรกิจที่เป็นของ User คนนี้
      },
      orderBy: {
        createdAt: 'desc', // เรียงลำดับจากธุรกิจที่สร้างล่าสุดก่อน
      },
    });

    return NextResponse.json(businesses, { status: 200 });

  } catch (error) {
    console.error('Fetch Businesses Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}
