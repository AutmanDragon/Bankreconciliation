import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';


const prisma = new PrismaClient();



export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = body;

    // 1. ตรวจสอบว่ามีข้อมูลครบหรือไม่
    if (!email || !password) {
      return NextResponse.json({ message: 'Email and password are required' }, { status: 400 });
    }

    // 2. ค้นหาผู้ใช้ด้วย email
    const user = await prisma.user.findUnique({
      where: { email: email },
    });

    // 3. ถ้าไม่พบผู้ใช้ ให้ส่ง Error กลับไป
    if (!user) {
      return NextResponse.json({ message: 'Invalid email or password' }, { status: 401 }); // 401 Unauthorized
    }

    // 4. เปรียบเทียบรหัสผ่านที่ส่งมากับรหัสผ่านที่เข้ารหัสไว้ใน DB
    const isPasswordValid = await bcrypt.compare(password, user.password);

    // 5. ถ้ารหัสผ่านไม่ถูกต้อง ให้ส่ง Error กลับไป
    if (!isPasswordValid) {
      return NextResponse.json({ message: 'Invalid email or password' }, { status: 401 });
    }

    // 6. ถ้ารหัสผ่านถูกต้อง (Login สำเร็จ)
    // *** ในระบบจริง: ส่วนนี้คือการสร้าง Session หรือ JWT Token ***
    const { password: _userPassword, ...userWithoutPassword } = user;

    return NextResponse.json({ message: 'Login successful', user: userWithoutPassword }, { status: 200 });

  } catch (error) {
    console.error('Login Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}

