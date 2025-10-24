// src/app/api/register/route.ts
import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, username, password } = body;

    // 1. ตรวจสอบว่ามีข้อมูลครบถ้วนหรือไม่
    if (!email || !username || !password) {
      return NextResponse.json({ message: 'Missing fields' }, { status: 400 });
    }

    // 2. [Database] ตรวจสอบว่ามีอีเมลนี้ในระบบแล้วหรือยัง
    const existingUser = await prisma.user.findUnique({ 
      where: { email: email } 
    });

    if (existingUser) {
      return NextResponse.json({ message: 'Email already exists' }, { status: 409 });
    }

    // 3. เข้ารหัสรหัสผ่าน (Hashing)
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4. [Database] สร้างผู้ใช้ใหม่ในฐานข้อมูล
    const newUser = await prisma.user.create({
      data: {
        email,
        username,
        password: hashedPassword,
      },
    });

    // 5. ส่งคำตอบว่าสำเร็จ (ไม่ควรส่งรหัสผ่านกลับไป)
    return NextResponse.json({ 
      user: { email: newUser.email, username: newUser.username } 
    }, { status: 201 });

  } catch (error) {
    console.error('Registration Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}