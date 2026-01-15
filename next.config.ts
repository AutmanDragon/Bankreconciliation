import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // (โค้ด turbopack config เดิมของคุณ ถ้ามี ก็ปล่อยไว้)
  // turbopack: {
  //   root: process.cwd(),
  // },

  // --- 1. เราไม่จำเป็นต้องใช้ Webpack config ที่ซับซ้อนอีกต่อไป ---
  // (ลบส่วน webpack: (config, { isServer }) => { ... } ทิ้งไปได้เลย
  // หรือจะเก็บไว้เผื่ออนาคตก็ได้ แต่ให้ลบ .mjs rule และ externals 'canvas' ออก)
  
  // (เพื่อให้แน่ใจว่าสะอาดที่สุด ผมจะลบมันออกให้ครับ)
};

export default nextConfig;

