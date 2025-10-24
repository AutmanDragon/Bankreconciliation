    'use client';
    
    import { useState } from 'react';
    import { useRouter } from 'next/navigation';
    import Link from 'next/link';
    
    // params จะถูกส่งมาจาก URL โดยอัตโนมัติ
    export default function ResetPasswordPage({ params }: { params: { token: string } }) {
      const router = useRouter();
      const { token } = params; // ดึง token จาก URL
      const [password, setPassword] = useState('');
      const [confirmPassword, setConfirmPassword] = useState('');
      const [error, setError] = useState('');
      const [message, setMessage] = useState('');
      const [isLoading, setIsLoading] = useState(false);
    
      const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (password !== confirmPassword) {
          setError('รหัสผ่านไม่ตรงกัน');
          return;
        }
        setIsLoading(true);
        setError('');
        setMessage('');
    
        try {
          const response = await fetch('/api/reset-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token, password }), // ส่ง token และ password ใหม่ไป
          });
    
          if (response.ok) {
            setMessage('รีเซ็ตรหัสผ่านสำเร็จ! คุณสามารถเข้าสู่ระบบได้แล้ว');
            setTimeout(() => {
              router.push('/login');
            }, 3000); // รอ 3 วินาทีแล้วไปหน้า login
          } else {
            const data = await response.json();
            setError(data.message || 'เกิดข้อผิดพลาดในการรีเซ็ตรหัสผ่าน');
          }
        } catch (err) { // แก้ไข: เพิ่ม parameter err เพื่อ log error ได้
            console.error("Reset password error:", err); // Log error จริงๆ ลง console
            setError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
        } finally {
          setIsLoading(false);
        }
      };
    
      return (
        // ปรับปรุง Background และ Padding เล็กน้อย
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 to-green-100 p-4 font-sans">
          <div className="max-w-md w-full bg-white p-8 rounded-xl shadow-xl"> {/* เพิ่มความโค้งมนและเงา */}
            <h1 className="text-3xl font-semibold text-gray-800 text-center mb-8"> {/* ปรับขนาดและระยะห่าง */}
              ตั้งรหัสผ่านใหม่
            </h1>
            {!message ? (
              <form onSubmit={handleSubmit}>
                <div className="mb-5"> {/* เพิ่มระยะห่าง */}
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">รหัสผ่านใหม่</label>
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    // --- เพิ่มคลาสสีและปรับปรุงสไตล์ ---
                    className="w-full mt-1 p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-gray-800 placeholder-gray-400" 
                    placeholder="กรอกรหัสผ่านใหม่อย่างน้อย 6 ตัว" // เพิ่ม placeholder
                  />
                </div>
                <div className="mb-8"> {/* เพิ่มระยะห่าง */}
                  <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">ยืนยันรหัสผ่านใหม่</label>
                  <input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    // --- เพิ่มคลาสสีและปรับปรุงสไตล์ ---
                    className="w-full mt-1 p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-gray-800 placeholder-gray-400"
                    placeholder="กรอกรหัสผ่านใหม่อีกครั้ง" // เพิ่ม placeholder
                  />
                </div>
                {error && <p className="text-red-500 text-center mb-4">{error}</p>}
                <button
                  type="submit"
                  disabled={isLoading}
                   // --- ปรับปรุงสไตล์ปุ่ม ---
                  className="w-full bg-blue-500 text-white font-semibold py-3 px-6 rounded-full hover:bg-blue-600 transition-all duration-300 shadow-lg transform hover:-translate-y-1 disabled:bg-gray-400 disabled:shadow-none disabled:transform-none"
                >
                  {isLoading ? 'กำลังบันทึก...' : 'บันทึกรหัสผ่านใหม่'}
                </button>
              </form>
            ) : (
              // --- ปรับปรุง UI ตอนสำเร็จ ---
              <div className="text-center">
                <svg className="mx-auto h-12 w-12 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                <p className="text-green-600 text-lg font-medium mt-4">{message}</p>
                <div className="mt-6">
                   <Link href="/login" className="text-blue-600 hover:underline font-semibold">
                     ไปที่หน้าเข้าสู่ระบบ
                   </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      );
    }
    


    