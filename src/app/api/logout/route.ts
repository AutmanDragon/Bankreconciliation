import { NextResponse } from 'next/server';
import { serialize } from 'cookie'; // Import 'serialize'

const COOKIE_NAME = 'authToken'; // ชื่อ Cookie ที่เราใช้

// เราสามารถใช้ GET method ได้ เพราะเป็นการร้องขอเพื่อเคลียร์ข้อมูล
export async function GET() { 
  try {
    // 1. สร้าง Cookie ที่ "หมดอายุทันที"
    // โดยการกำหนดค่า value เป็น '' และ maxAge เป็น -1
    const serializedCookie = serialize(COOKIE_NAME, '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: -1, // <-- สั่งให้หมดอายุทันที
      path: '/',
    });

    // 2. สร้างการตอบกลับ (Response)
    const response = NextResponse.json(
      { message: 'Logged out successfully' },
      { status: 200 }
    );

    // 3. แนบ Header 'Set-Cookie' เพื่อสั่งให้เบราว์เซอร์ลบ Cookie
    response.headers.set('Set-Cookie', serializedCookie);

    return response;

  } catch (error) {
    console.error('Logout Error:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}
