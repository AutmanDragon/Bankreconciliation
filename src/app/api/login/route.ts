import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { serialize } from 'cookie';

const prisma = new PrismaClient();

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-key-should-be-in-env';
const COOKIE_NAME = 'authToken';

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ message: 'Email and password are required' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return NextResponse.json({ message: 'Invalid email or password' }, { status: 401 });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      return NextResponse.json({ message: 'Invalid email or password' }, { status: 401 });
    }

    // --- 1. แก้ไข Payload ตรงนี้ ---
    // เพิ่ม "role" เข้าไปในบัตรผ่าน (JWT)
    const payload = { 
      userId: user.id, 
      email: user.email,
      role: user.role // <-- เพิ่มบรรทัดนี้
    };
    // ---------------------------

    // 2. สร้าง Token ที่มี Role อยู่ข้างใน
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '1d' });

    const serializedCookie = serialize(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 1, // 1 วัน
      path: '/',
    });

    // ปิดการแจ้งเตือน ESLint สำหรับบรรทัดนี้ (ถูกต้องแล้ว)
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: _userPassword, ...userWithoutPassword } = user;

    return new NextResponse(
      JSON.stringify({
        message: 'Login successful',
        user: userWithoutPassword,
      }),
      {
        status: 200,
        headers: {
          'Set-Cookie': serializedCookie,
          'Content-Type': 'application/json',
        },
      }
    );

  } catch (error) {
    console.error('Login Error:', error);
    return NextResponse.json({ message: 'An internal error occurred' }, { status: 500 });
  }
}

