import { NextResponse } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcrypt';

import { PrismaClient } from '@prisma/client';



const prisma = new PrismaClient();

export async function POST(request: Request) {
  try {
    const { token, password } = await request.json();

    if (!token || !password) {
      return NextResponse.json({ message: 'Token and password are required' }, { status: 400 });
    }

    // 1. เข้ารหัส Token ที่ได้รับมาจาก Client เพื่อนำไปเปรียบเทียบกับใน DB
    const hashedToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    // 2. ค้นหาผู้ใช้ด้วย Hashed Token และต้องยังไม่หมดอายุ
    const user = await prisma.user.findFirst({
      where: {
        passwordResetToken: hashedToken,
        passwordResetExpires: {
          gt: new Date(), // gt = greater than (มากกว่าเวลาปัจจุบัน)
        },
      },
    });

    if (!user) {
      return NextResponse.json({ message: 'Token ไม่ถูกต้องหรือหมดอายุแล้ว' }, { status: 400 });
    }

    // 3. เข้ารหัสรหัสผ่านใหม่
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4. อัปเดตรหัสผ่านใหม่ และล้างค่า Token ทิ้ง
    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        passwordResetToken: null,
        passwordResetExpires: null,
      },
    });

    return NextResponse.json({ message: 'Password has been reset successfully' }, { status: 200 });

  } catch (error) {
    console.error('Reset Password Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}
