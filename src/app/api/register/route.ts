// src/app/api/register/route.ts
import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
// import { prisma } from '@/lib/prisma'; // ตัวอย่าง: Import Prisma Client สำหรับเชื่อมต่อ Database

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, username, password } = body;

    // 1. ตรวจสอบว่ามีข้อมูลครบถ้วนหรือไม่
    if (!email || !username || !password) {
      return NextResponse.json({ message: 'Missing fields' }, { status: 400 });
    }

    // 2. [Database] ตรวจสอบว่ามีอีเมลนี้ในระบบแล้วหรือยัง
    // const existingUser = await prisma.user.findUnique({ where: { email } });
    // if (existingUser) {
    //   return NextResponse.json({ message: 'Email already exists' }, { status: 409 });
    // }

    // 3. เข้ารหัสรหัสผ่าน (Hashing)
    const hashedPassword = await bcrypt.hash(password, 10); // 10 คือ "salt rounds"

    // 4. [Database] สร้างผู้ใช้ใหม่ในฐานข้อมูล
    // const newUser = await prisma.user.create({
    //   data: {
    //     email,
    //     username,
    //     password: hashedPassword,
    //   },
    // });
    
    // **ส่วนนี้เป็นแค่ตัวอย่างจำลอง เนื่องจากยังไม่มี Database**
    console.log('New User Registered (Simulated):', { email, username, password: hashedPassword });

    // 5. ส่งคำตอบว่าสำเร็จ
    return NextResponse.json({ message: 'User registered successfully' }, { status: 201 });

  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}