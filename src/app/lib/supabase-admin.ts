import { createClient } from '@supabase/supabase-js';

// 1. ดึงค่า URL และ กุญแจลับ (Service Role) จาก .env
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
  throw new Error('Supabase URL or Service Role Key is not set in .env');
}

// 2. สร้าง Admin Client
// (เราใช้ Service Role Key ที่นี่เพื่อให้ Backend มีสิทธิ์อัปโหลดไฟล์
// โดยไม่ต้องสนใจ RLS (Row Level Security) ของ Storage)
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    persistSession: false, // ไม่ต้องเก็บ Session ฝั่ง Server
  },
});
