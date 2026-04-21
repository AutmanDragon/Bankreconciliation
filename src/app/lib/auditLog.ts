import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';
import prisma from './prisma';

interface JwtPayload {
  userId: string;
  email: string;
  [key: string]: unknown;
}

interface WriteAuditLogOptions {
  businessId: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'RECONCILE';
  entity: string;
  entityId?: string;
  detail?: string;
  /** ถ้าไม่ส่งมา จะพยายามดึงจาก JWT cookie อัตโนมัติ */
  userId?: string | null;
  userEmail?: string | null;
}

/**
 * บันทึก Audit Log — fire-and-forget (ไม่ throw ถ้าเขียนไม่สำเร็จ)
 */
export async function writeAuditLog(options: WriteAuditLogOptions): Promise<void> {
  try {
    let userId = options.userId ?? null;
    let userEmail = options.userEmail ?? null;

    // ถ้าไม่ได้ส่ง userId มา → พยายามอ่านจาก JWT cookie
    if (!userId) {
      try {
        const JWT_SECRET = process.env.JWT_SECRET;
        if (JWT_SECRET) {
          const cookieStore = await cookies();
          const token = cookieStore.get('authToken')?.value;
          if (token) {
            const secretKey = new TextEncoder().encode(JWT_SECRET);
            const { payload } = await jwtVerify<JwtPayload>(token, secretKey);
            userId = payload.userId ?? null;
            userEmail = payload.email ?? null;
          }
        }
      } catch {
        // ไม่มี token หรืออ่านไม่ออก — ใช้ null แทน
      }
    }

    await prisma.auditLog.create({
      data: {
        businessId: options.businessId,
        userId,
        userEmail,
        action: options.action,
        entity: options.entity,
        entityId: options.entityId ?? null,
        detail: options.detail ?? null,
      },
    });
  } catch (err) {
    // ไม่ควร throw ออกไปกระทบ operation หลัก
    console.error('[AuditLog] Failed to write log:', err);
  }
}
