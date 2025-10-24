import { NextResponse } from 'next/server';

import crypto from 'crypto';
import { sendPasswordResetEmail } from '../../lib/email';

import { PrismaClient } from '@prisma/client';



const prisma = new PrismaClient();

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json({ message: 'Email is required' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (user) {
      const resetToken = crypto.randomBytes(32).toString('hex');
      const passwordResetToken = crypto
        .createHash('sha256')
        .update(resetToken)
        .digest('hex');

      const passwordResetExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 นาที

      // บันทึก Token ที่เข้ารหัสแล้วลง DB
      await prisma.user.update({
        where: { id: user.id },
        data: {
          passwordResetToken,
          passwordResetExpires,
        },
      });
      
      // ส่งอีเมลพร้อม Token ตัวจริง (ที่ยังไม่เข้ารหัส)
      try {
        await sendPasswordResetEmail(user.email, resetToken);
      } catch (emailError) {
        console.error('Email sending failed:', emailError);
        // ไม่ต้องส่ง error กลับไปหา user เพื่อความปลอดภัย
      }
    }

    return NextResponse.json({ message: 'If a user with that email exists, a password reset link has been sent.' }, { status: 200 });

  } catch (error) {
    console.error('Forgot Password Error:', error);
    return NextResponse.json({ message: 'An internal error occurred' }, { status: 500 });
  }
}

