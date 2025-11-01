import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
// 1. นำ jwtVerify กลับมา
import { jwtVerify } from 'jose'; 

const JWT_SECRET_STRING = process.env.JWT_SECRET;
const COOKIE_NAME = 'authToken';

// 2. นำฟังก์ชัน getKey กลับมา
async function getKey() {
  if (!JWT_SECRET_STRING) {
    throw new Error('JWT_SECRET environment variable is not set');
  }
  return new TextEncoder().encode(JWT_SECRET_STRING);
}

// 3. อัปเดต Interface ให้รู้จัก role
interface JwtPayload {
    userId: string;
    role: string; // <-- เพิ่มบรรทัดนี้
    [key: string]: unknown;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(COOKIE_NAME)?.value;

  const publicPaths = ['/login', '/register', '/forgot-password'];
  const isPublicPath = publicPaths.includes(pathname) || pathname.startsWith('/reset-password');

  // --- กรณีที่ "ไม่มี Token" (เหมือนเดิม) ---
  if (!token) {
    if (isPublicPath) {
      return NextResponse.next();
    }
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('from', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // --- กรณีที่ "มี Token" (อัปเกรดใหม่) ---
  // เราจะ Verify Token ที่นี่เลย เพื่ออ่าน Role
  try {
    const secretKey = await getKey();
    // 4. ตรวจสอบ Token และอ่านข้อมูลข้างใน
    const { payload } = await jwtVerify<JwtPayload>(token, secretKey);

    // 5. ดึง Role ออกมา
    const userRole = payload.role;

    // --- 6. สร้าง Logic การป้องกันตาม Role ---
    // ตัวอย่าง: ถ้าพยายามเข้าหน้า /admin แต่ Role ไม่ใช่ 'ADMIN'
    if (pathname.startsWith('/admin') && userRole !== 'ADMIN') {
        // ส่งกลับไปหน้า Dashboard ปกติ
        return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    // ------------------------------------

    // ถ้ามี Token ถูกต้อง แล้วพยายามเข้าหน้า Public (เช่น Login)
    if (isPublicPath) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    // ถ้าทุกอย่างผ่าน (มี Token, Role ถูกต้อง, เข้าหน้า Protected) -> อนุญาตให้ผ่าน
    return NextResponse.next();

  } catch (error) { // --- กรณี Token "ไม่ถูกต้อง" (หมดอายุ, ปลอม) ---
    console.error('[Middleware] JWT Verification Error:', error);

    // ถ้า Token ไม่ถูกต้อง ให้ลบทิ้ง และส่งกลับไปหน้า Login เสมอ
    const loginUrl = new URL('/login', request.url);
    const response = NextResponse.redirect(loginUrl);
    response.cookies.set(COOKIE_NAME, '', { maxAge: -1, path: '/' });
    return response;
  }
}

// 7. Config: (เพิ่ม /admin เข้าไปใน list ที่ป้องกัน)
export const config = {
  matcher: [
    '/((?!api/login|api/register|api/forgot-password|api/reset-password|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    '/dashboard/:path*',
    '/select/:path*',
    '/create/:path*',
    '/profile/:path*',
    '/settings/:path*',
    '/admin/:path*', // <-- เพิ่ม Path ที่ป้องกันใหม่
  ],
};

