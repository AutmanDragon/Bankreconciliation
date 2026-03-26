import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react'; // เป็นไลบรารีไอคอนที่สวยงาม แนะนำให้ติดตั้งครับ


export default function HomePage() {
  return (
    // เปลี่ยน layout หลักเป็น flex-col
    <div className="min-h-screen w-full flex flex-col bg-gradient-to-br from-[#E0F2F7] to-[#C8E6C9] font-sans">
      
      {/* Header (Navbar) ที่ปรับปรุงใหม่ */}
      <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2">
            <Image
              src="/breco-logo.png"
              alt="BReco Logo"
              width={120}
              height={40}
              style={{ objectFit: 'contain' }}
              priority
            />
          </Link>
          
          {/* Navigation Links */}
          <nav className="flex items-center space-x-4">
            <Link href="/login" className="text-gray-600 hover:text-gray-900 transition-colors font-medium">
              Sign In
            </Link>
            {/* ซ่อนปุ่ม Create Account บนจอมือถือเพื่อความเรียบง่าย */}
            <Link href="/register" className="hidden sm:inline-block bg-blue-500 text-white font-semibold py-2 px-4 rounded-full hover:bg-blue-600 transition-all duration-300 shadow-md">
              Create Account
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      {/* ใช้ flex-grow เพื่อให้ส่วนนี้ขยายเต็มพื้นที่ที่เหลือ */}
      <main className="flex-grow flex items-center justify-center">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          
          {/* Left Side: Text Content */}
          <div className="text-center md:text-left">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-800 leading-tight mb-4">
              Simplify Your Bank Reconciliation
            </h1>
            <p className="text-lg text-gray-600 mb-8">
              BReco is the smart, automated solution to manage and reconcile your bank statements with ease, saving you time and reducing errors.
            </p>
            <div className="flex justify-center md:justify-start space-x-4">
              <Link href="/register" className="inline-flex items-center bg-blue-500 text-white font-semibold py-3 px-8 rounded-full hover:bg-blue-600 transition-all duration-300 shadow-lg transform hover:-translate-y-1">
                Get Started Free
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </div>
          </div>

          {/* Right Side: Illustration */}
          <div className="hidden md:block">
            <Image 
              src="/homepage-illustration.png"
              alt="Bank Reconciliation Illustration"
              width={600}
              height={600}
              style={{ objectFit: 'contain' }}
              priority
            />
          </div>

        </div>
      </main>
    </div>
  );
}

