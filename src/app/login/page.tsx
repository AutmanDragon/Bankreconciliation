// src/app/login/page.tsx
import Image from 'next/image';
import Link from 'next/link';

export default function LoginPage() {
  return (
    // Outer container for the entire page with a gradient background
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#E0F2F7] to-[#C8E6C9] p-4">
      {/* Main content box with shadow and rounded corners */}
      <div className="flex bg-white rounded-lg shadow-lg max-w-4xl w-full overflow-hidden">
        {/* Left side: Illustration */}
        <div className="w-1/2 p-8 bg-[#E0F2F7] relative hidden md:flex md:items-center md:justify-center">
          {/* Background pattern if any */}
          <div className="absolute top-0 left-0 w-full h-full">
            {/* You can add SVG patterns or shapes here if needed */}
          </div>
          <div className="relative z-10 text-center">
            {/* The illustration image */}
            <Image
              src="/login-illustration.png" // ต้องวางไฟล์รูปภาพนี้ในโฟลเดอร์ public
              alt="Person working on computer"
              width={400} // Adjust width as needed
              height={400} // Adjust height as needed
              objectFit="contain"
            />
          </div>
        </div>

        {/* Right side: Login Form */}
        <div className="w-full md:w-1/2 p-8 flex flex-col justify-center relative">
          {/* Logo */}
          <div className="absolute top-8 right-8">
            <Image
              src="/breco-logo.png" // ต้องวางไฟล์รูปภาพนี้ในโฟลเดอร์ public
              alt="BReco Logo"
              width={100} // Adjust width as needed
              height={30} // Adjust height as needed
              objectFit="contain"          
            />
          </div>

          <h2 className="text-2xl font-bold text-gray-800 mb-2 text-center md:text-left">
            Welcome to BReco
          </h2>
          <p className="text-gray-600 mb-6 text-center md:text-left">
            Sign in by byentering the information below
          </p>

          {/* Email Input */}
          <div className="mb-4">
            <label htmlFor="email" className="sr-only">Email</label>
            <input
              type="email"
              id="email"
              placeholder="Email"
               className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-gray-500 text-gray-900"
            />
          </div>

          {/* Password Input */}
          <div className="mb-2">
            <label htmlFor="password" className="sr-only">Password</label>
            <input
              type="password"
              id="password"
              placeholder="Password"
              className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-gray-500 text-gray-900"
            />
          </div>

          {/* Forgot Password Link */}
          <div className="text-right mb-6 text-sm">
            <Link href="/forgot-password" className="text-blue-600 hover:underline">
              Forgot password?
            </Link>
          </div>

          {/* Sign In Button */}
          <button
            type="submit"
            className="w-full bg-[#5A9C9C] text-white py-3 rounded-full font-semibold uppercase font-serif hover:bg-[#4A8C8C] transition duration-200"
          >
            SIGN IN
          </button>

          {/* Don't have account? Create account */}
          <div className="text-center mt-6 text-gray-600">
            Do not have account?{' '}
            <Link href="/register" className="text-[#82e6e6] hover:underline font-semibold">
              Create account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}