'use client'; // บอกว่าเป็น Client Component เพราะจะใช้ Hooks

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        // ถ้า Login สำเร็จ พาไปหน้า Dashboard (สมมติ)
        router.push('/select'); 
      } else {
        const data = await res.json();
        setError(data.message || 'Login failed. Please check your credentials.');
      }
    } catch {
      setError('An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#E0F2F7] to-[#C8E6C9] p-4">
      <div className="flex bg-white rounded-lg shadow-lg max-w-4xl w-full overflow-hidden">
        {/* Left side: Illustration */}
        <div className="w-1/2 p-8 bg-[#E0F2F7] relative hidden md:flex md:items-center md:justify-center">
          <div className="relative z-10 text-center">
            <Image
              src="/login-illustration.png"
              alt="Person working on computer"
              width={400}
              height={400}
              style={{ objectFit: 'contain' }}
              priority={true} // เพิ่ม priority เพื่อประสิทธิภาพ
            />
          </div>
        </div>

        {/* Right side: Login Form */}
        <div className="w-full md:w-1/2 p-8 flex flex-col justify-center relative">
          <div className="absolute top-8 right-8">
            <Image
              src="/breco-logo.png"
              alt="BReco Logo"
              width={100}
              height={30}
              style={{ objectFit: 'contain' }}
            />
          </div>

          <h2 className="text-2xl font-bold text-gray-800 mb-2 text-center md:text-left">
            Welcome to BReco
          </h2>
          <p className="text-gray-600 mb-6 text-center md:text-left">
            Sign in by entering the information below
          </p>

          {/* ***** FORM STARTS HERE ***** */}
          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label htmlFor="email" className="sr-only">Email</label>
              <input
                type="email"
                id="email"
                name="email" // <-- เพิ่ม name
                value={formData.email} // <-- เพิ่ม value
                onChange={handleChange} // <-- เพิ่ม onChange
                placeholder="Email"
                className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-gray-500 text-gray-900"
                required
              />
            </div>
            <div className="mb-2">
              <label htmlFor="password" className="sr-only">Password</label>
              <input
                type="password"
                id="password"
                name="password" // <-- เพิ่ม name
                value={formData.password} // <-- เพิ่ม value
                onChange={handleChange} // <-- เพิ่ม onChange
                placeholder="Password"
                className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-gray-500 text-gray-900"
                required
              />
            </div>
            <div className="text-right mb-6 text-sm">
              <Link href="/forgot-password" className="text-blue-600 hover:underline">
                Forgot password?
              </Link>
            </div>

            {/* แสดงข้อความ Error ถ้ามี */}
            {error && <p className="text-red-500 text-center mb-4">{error}</p>}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#5A9C9C] text-white py-3 rounded-full font-semibold uppercase font-serif hover:bg-[#4A8C8C] transition duration-200 disabled:bg-gray-400"
            >
              {isLoading ? 'SIGNING IN...' : 'SIGN IN'}
            </button>
          </form>
          {/* ***** FORM ENDS HERE ***** */}

          <div className="text-center mt-6 text-gray-600">
            Do not have an account?{' '}
            <Link href="/register" className="text-blue-600 hover:underline font-semibold">
              Create account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
