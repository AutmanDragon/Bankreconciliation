'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Building, LogOut, PlusCircle } from 'lucide-react';

// สร้าง Type/Interface สำหรับข้อมูล Business
interface Business {
  id: string;
  businessName: string;
  office: string;
}

export default function SelectBusinessPage() {
  const router = useRouter();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBusinesses = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        // --- ใช้ Relative Path ตรงๆ (ถูกต้องแล้ว) ---
        const response = await fetch('/api/businesses'); 
        // ------------------------------------

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to fetch businesses');
        }
        
        const data = await response.json();
        setBusinesses(data);

      } catch (err: unknown) { // Catch error
        let message = 'ไม่สามารถโหลดข้อมูลธุรกิจได้ กรุณาลองใหม่อีกครั้ง';
        if (err instanceof Error) {
          message = err.message; 
        } else if (typeof err === 'string') {
          message = err; 
        }
        setError(message);
        console.error(err); 
      } finally {
        setIsLoading(false);
      }
    };

    fetchBusinesses();
  }, []); // [] หมายถึงให้ทำงานแค่ครั้งเดียว

  const handleCreateBusiness = () => {
    // ตรวจสอบว่า Path ถูกต้องตามโครงสร้างไฟล์ของคุณ (เช่น /create)
    router.push('/create'); 
  };

  const handleLogout = async () => {
    try {
        // (ขั้นตอนต่อไป: เราจะสร้าง /api/logout)
        await fetch('/api/logout'); 
    } catch (error) {
        console.error("Failed to logout:", error);
    } finally {
        router.push('/login');
    }
  };
  
  // ฟังก์ชันสำหรับแสดงเนื้อหาหลักตามสถานะต่างๆ
  const renderContent = () => {
    if (isLoading) {
      return <div className="text-center text-gray-500">กำลังโหลดข้อมูล...</div>;
    }
    if (error) {
      return <div className="text-center text-red-500">{error}</div>;
    }
    if (businesses.length === 0) {
      return <div className="text-center text-gray-500">ไม่พบข้อมูลธุรกิจ<br/>สร้างธุรกิจแรกของคุณได้เลย!</div>;
    }
    return (
        <ul className="space-y-3">
            {businesses.map((business) => (
            <li key={business.id}>
                {/* --- แก้ไข onClick ตรงนี้ --- */}
                <button 
                  onClick={() => router.push(`/dashboard?businessId=${business.id}`)} 
                  className="w-full text-left p-4 bg-gray-50 rounded-lg border border-gray-200 hover:bg-blue-50 hover:border-blue-300 transition-all duration-200 cursor-pointer group"
                >
                {/* --------------------------- */}
                <div className="flex items-center">
                    <Building className="w-6 h-6 text-gray-400 mr-4 group-hover:text-blue-500" />
                    <div>
                    <p className="font-semibold text-gray-800">{business.businessName}</p>
                    <p className="text-sm text-gray-500">{business.office}</p>
                    </div>
                </div>
                </button>
            </li>
            ))}
        </ul>
    );
  };


  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 to-green-100 p-4 font-sans">
      <div className="bg-white rounded-2xl shadow-xl max-w-4xl w-full p-8 md:p-12 relative">
        
        <div className="absolute top-8 right-8">
          <Image
            src="/breco-logo.png" // ตรวจสอบว่า path logo ถูกต้อง
            alt="BReco Logo"
            width={120}
            height={40}
            style={{ objectFit: 'contain' }}
            className="h-auto" // เพิ่ม h-auto เพื่อแก้ Warning
          />
        </div>

        <div className="text-center mb-8">
            <h1 className="text-2xl font-semibold text-gray-800">
                Select the business you want to use.
            </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          
          {/* Left Side */}
          <div className="flex flex-col items-center text-center p-4">
            <Image
              src="/company-illustration.png"
              alt="Company Illustration"
              width={250}
              height={250}
              style={{ objectFit: 'contain' }}
              priority
            />
            <button
              onClick={handleCreateBusiness}
              className="mt-8 flex items-center justify-center bg-blue-500 text-white font-semibold py-3 px-8 rounded-full hover:bg-blue-600 transition-all duration-300 shadow-lg transform hover:-translate-y-1"
            >
              <PlusCircle className="mr-2 h-5 w-5" />
              สร้างธุรกิจใหม่
            </button>
          </div>

          {/* Right Side */}
          <div className="p-4 h-80 overflow-y-auto bg-white rounded-lg border border-gray-200">
            {renderContent()}
          </div>
        </div>

        <div className="absolute bottom-8 right-8">
          <button 
            onClick={handleLogout}
            className="flex items-center text-gray-500 hover:text-red-500 font-medium transition-colors"
          >
            <LogOut className="mr-2 h-5 w-5" />
            Sign out
          </button>
        </div>

      </div>
    </div>
  );
}

