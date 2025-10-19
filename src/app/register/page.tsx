'use client'; // <--- เพิ่มบรรทัดนี้เข้ามาเป็นบรรทัดแรกสุด

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation'; // สำคัญ: ตรวจสอบว่า import มาจาก 'next/navigation'

export default function RegisterPage() {
  const router = useRouter(); 
  const [formData, setFormData] = useState({
    email: '',
    username: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState(''); // State สำหรับเก็บข้อความ Error
  const [isLoading, setIsLoading] = useState(false); // State สำหรับ Loading

  // 2. ฟังก์ชันที่ทำงานเมื่อมีการพิมพ์ในช่อง input
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // 3. ฟังก์ชันที่ทำงานเมื่อกดปุ่ม Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); // ป้องกันหน้าเว็บรีโหลด
    setError(''); // เคลียร์ error เก่า
    setIsLoading(true);

    // ตรวจสอบรหัสผ่านเบื้องต้น
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match!');
      setIsLoading(false);
      return;
    }

    try {
      // 4. ส่งข้อมูลไปที่ Backend (API Route)
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email,
          username: formData.username,
          password: formData.password,
        }),
      });

      if (res.ok) {
        // ถ้าสำเร็จ พาไปหน้า Login
        router.push('/login');
      } else {
        // ถ้าล้มเหลว แสดงข้อความ Error จาก Backend
        const data = await res.json();
        setError(data.message || 'Registration failed.');
      }
    } catch  {
      setError('An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

    



  return (
    // Container หลักของหน้า ใช้ Gradient เดียวกับหน้า Login
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#E0F2F7] to-[#C8E6C9] p-4">
      
      {/* การ์ดสีขาวตรงกลาง */}
      <div className="flex bg-white rounded-lg shadow-xl max-w-5xl w-full overflow-hidden">

        {/* ส่วนด้านซ้าย: ข้อความและรูปภาพ (เหมือนเดิม) */}
        <div className="w-full md:w-1/2 p-8 flex flex-col justify-center items-center md:items-start text-center md:text-left">
          <h1 className="text-4xl font-bold text-gray-800 font-serif mb-4">
            Create Account
          </h1>
          <p className="text-gray-600 text-lg mb-8">
            “ Smart Bank reconciliation System ”
          </p>
          <div className="w-full">
            <Image
              src="/register-illustration.png"
              alt="Checklist illustration"
              width={450}
              height={450}
              objectFit="contain"
              className="mx-auto"
            />
          </div>
        </div>

        {/* ส่วนด้านขวา: ฟอร์มสมัครสมาชิก */}
        <div className="w-full md:w-1/2 p-8 flex flex-col justify-center relative">
          
          {/* Logo */}
          <div className="absolute top-8 right-8">
            <Image
              src="/breco-logo.png"
              alt="BReco Logo"
              width={100}
              height={30}
              objectFit="contain"
            />
          </div>
          
          <form onSubmit={handleSubmit} className="w-full">
            <div className="space-y-4">
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter your email"
                className="w-full p-4 bg-gray-100 rounded-lg border-none focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] text-center text-gray-800 placeholder-gray-400"
                required
              />
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                placeholder="Enter your username"
                className="w-full p-4 bg-gray-100 rounded-lg border-none focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] text-center text-gray-800 placeholder-gray-400"
                required
              />
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter your password"
                className="w-full p-4 bg-gray-100 rounded-lg border-none focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] text-center text-gray-800 placeholder-gray-400"
                required
              />
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm password"
                className="w-full p-4 bg-gray-100 rounded-lg border-none focus:outline-none focus:ring-2 focus:ring-[#5A9C9C] text-center text-gray-800 placeholder-gray-400"
                required
              />
            </div>
            
            {error && <p className="text-red-500 text-center mt-4">{error}</p>}
            
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#5A9C9C] text-white py-3 rounded-full font-semibold hover:bg-[#4A8C8C] transition duration-200 mt-8 disabled:bg-gray-400"
            >
              {isLoading ? 'Creating...' : 'Create'}
            </button>
          </form>

          <div className="text-center mt-6 text-gray-600">
            Already have an account?{' '}
            <Link href="/login" className="text-blue-600 hover:underline font-semibold">
              Sign in
            </Link>
          </div>
        </div>
        
      </div>
    </div>
  );
}