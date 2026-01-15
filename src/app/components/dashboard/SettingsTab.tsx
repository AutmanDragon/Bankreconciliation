'use client';

import { useState } from 'react';
import { UserPlus, ShieldPlus, Trash2, Search } from 'lucide-react';

// 1. สร้าง Type สำหรับสมาชิก (User/Admin)
interface Member {
  id: string;
  email: string;
  username: string;
  role: 'ADMIN' | 'USER';
}

// 2. สร้างข้อมูลจำลอง (Mock Data)
// (ในอนาคต เราจะดึงข้อมูลนี้มาจาก API)
const MOCK_MEMBERS: Member[] = [
  { id: '1', email: 'admin@example.com', username: 'สมชาย ใจดี (คุณ)', role: 'ADMIN' },
  { id: '2', email: 'user1@example.com', username: 'สมหญิง รักงาน', role: 'USER' },
  { id: '3', email: 'user2@example.com', username: 'วิชัย ขยันยิ่ง', role: 'USER' },
];

// --- คอมโพเนนต์หลักของ Tab ตั้งค่า ---
export default function SettingsTab() {
  const [members, setMembers] = useState(MOCK_MEMBERS);
  const [searchTerm, setSearchTerm] = useState('');

  const handleAddUser = () => {
    // TODO: เพิ่ม Logic สำหรับเปิด Modal เพิ่มผู้ใช้งาน
    alert('เปิด Modal เพิ่มผู้ใช้งาน...');
  };

  const handleAddAdmin = () => {
    // TODO: เพิ่ม Logic สำหรับเปิด Modal เพิ่ม Admin
    alert('เปิด Modal เพิ่ม Admin...');
  };

  const handleRemoveUser = (id: string) => {
    // TODO: เพิ่ม Logic สำหรับเรียก API ลบผู้ใช้งาน
    if (confirm('คุณแน่ใจหรือไม่ว่าต้องการลบผู้ใช้งานนี้?')) {
      setMembers(members.filter(m => m.id !== id));
    }
  };

  // 3. กรองข้อมูลตามการค้นหา (เผื่อไว้)
  const filteredMembers = members.filter(m => 
    m.email.toLowerCase().includes(searchTerm.toLowerCase()) || 
    m.username.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* 4. ส่วนหัว (ปุ่ม "เพิ่ม Admin" และ "เพิ่มผู้ใช้งาน") */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        {/* (หัวข้อ "ตั้งค่า" ถูกแสดงโดยหน้าแม่แล้ว) */}
        <p className="text-sm text-gray-500">
          ผู้ใช้งานในกิจการ {filteredMembers.length} คน (จำลอง)
        </p>
        <div className="flex items-center gap-2">
          <button 
            onClick={handleAddAdmin}
            className="flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm ring-1 ring-gray-200 hover:bg-gray-50 transition-colors"
          >
            <ShieldPlus className="w-4 h-4 text-gray-500" />
            เพิ่ม Admin
          </button>
          <button 
            onClick={handleAddUser}
            className="flex items-center gap-2 rounded-xl bg-blue-500 text-white font-semibold px-4 py-2 text-sm shadow-sm hover:bg-blue-600 transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            เพิ่มผู้ใช้งาน
          </button>
        </div>
      </div>
      
      {/* 5. (ทางเลือก) เพิ่มช่องค้นหา */}
      <div className="relative w-full md:w-1/3">
        <input 
          type="text"
          placeholder="ค้นหาด้วยอีเมล หรือ ชื่อผู้ใช้งาน..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
      </div>

      {/* 6. ตารางแสดงรายชื่อผู้ใช้งาน */}
      <div className="overflow-hidden rounded-xl bg-white ring-1 ring-gray-200">
        <table className="w-full text-sm divide-y divide-gray-100">
          <thead className="bg-gray-100"> {/* Header สีเทา */}
            <tr className="text-left text-gray-600">
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">ชื่อผู้ใช้งาน</th>
              <th className="px-4 py-3 font-medium">สิทธิ์การใช้งาน</th>
              <th className="px-4 py-3 font-medium text-center">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredMembers.length > 0 ? (
              filteredMembers.map(member => (
                <tr key={member.id} className="hover:bg-gray-50 transition-colors duration-150">
                  <td className="px-4 py-3 text-gray-800 font-medium">{member.email}</td>
                  <td className="px-4 py-3 text-gray-600">{member.username}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      member.role === 'ADMIN' 
                        ? 'bg-indigo-100 text-indigo-800' 
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {member.role === 'ADMIN' ? 'Admin' : 'User'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => handleRemoveUser(member.id)}
                      className="text-gray-400 hover:text-red-600 p-1 rounded-full hover:bg-red-100 transition-colors"
                      title="ลบผู้ใช้งาน"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="text-center py-10 text-gray-500">
                  {searchTerm ? 'ไม่พบผู้ใช้งานที่ค้นหา' : 'ยังไม่มีผู้ใช้งาน'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
