import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ไม่ต้องมี experimental แล้ว
  turbopack: {
    // บอก Turbopack ว่า root project ของเราคือโฟลเดอร์ปัจจุบัน
    root: process.cwd(),
  },
};

export default nextConfig;