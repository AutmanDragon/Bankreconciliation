'use client';

import { useState, useEffect } from 'react';
import { UserPlus, Search, UserCog, Trash2, ShieldCheck, User, Mail, Loader2, X, CheckCircle2, AlertCircle } from 'lucide-react';
import Swal from 'sweetalert2'; // <-- เพิ่ม Import SweetAlert2

interface Member {
  id: string;
  email: string;
  username: string;
  role: 'ADMIN' | 'USER';
  status: 'Active' | 'Inactive';
}

export default function UserSettings({ businessId }: { businessId: string }) {
  const [members, setMembers] = useState<Member[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- State สำหรับ Popup เพิ่มพนักงาน ---
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<'ADMIN' | 'USER'>('USER');
  const [isAdding, setIsAdding] = useState(false);
  const [addSuccess, setAddSuccess] = useState(false);
  const [addError, setAddError] = useState('');
  // -------------------------------------

  const fetchUsers = async () => {
    if (!businessId) return;
    setIsLoading(true);
    setError(null);

    try {
        const response = await fetch(`/api/businesses/${businessId}/users`);
        if (!response.ok) throw new Error('ไม่สามารถดึงข้อมูลผู้ใช้งานได้');
        
        const data = await response.json();
        setMembers(data);
    } catch (err: unknown) {
        console.error('Fetch users error:', err);
        if (err instanceof Error) {
            setError(err.message);
        } else {
            setError(String(err));
        }
    } finally {
        setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId]);

  // ฟังก์ชันเพิ่มผู้ใช้งานใหม่ (POST)
  const handleAddMember = async (e: React.FormEvent) => {
      e.preventDefault();
      setAddError('');
      setIsAdding(true);

      try {
          const response = await fetch(`/api/businesses/${businessId}/users`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email: newMemberEmail, role: newMemberRole })
          });

          const data = await response.json();

          if (!response.ok) {
              throw new Error(data.message || 'เกิดข้อผิดพลาดในการเพิ่มพนักงาน');
          }

          setAddSuccess(true);
          fetchUsers(); 
          
          setTimeout(() => {
              closeModal();
          }, 2000);

      } catch (err: unknown) {
          if (err instanceof Error) {
              setAddError(err.message);
          } else {
              setAddError(String(err));
          }
      } finally {
          setIsAdding(false);
      }
  };

  const closeModal = () => {
    setIsAddModalOpen(false);
    setTimeout(() => {
        setAddSuccess(false);
        setAddError('');
        setNewMemberEmail('');
        setNewMemberRole('USER');
    }, 300); // รอให้ animation ปิดเสร็จก่อนเคลียร์ค่า
  };

  // ฟังก์ชันลบผู้ใช้งาน (DELETE) แบบใช้ SweetAlert2
  const handleDelete = async (id: string) => {
    const result = await Swal.fire({
      title: 'ยืนยันการลบผู้ใช้งาน?',
      text: "คุณแน่ใจหรือไม่ว่าต้องการลบผู้ใช้งานนี้ออกจากกิจการ?",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444', // สีแดง (red-500)
      cancelButtonColor: '#9ca3af', // สีเทา (gray-400)
      confirmButtonText: 'ใช่, ลบเลย',
      cancelButtonText: 'ยกเลิก',
      reverseButtons: true // ให้ปุ่มยกเลิกอยู่ซ้ายมือ
    });

    if (!result.isConfirmed) return;

    try {
        const response = await fetch(`/api/businesses/${businessId}/users?targetUserId=${id}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            const data = await response.json();
            throw new Error(data.message || 'ไม่สามารถลบผู้ใช้งานได้');
        }

        setMembers(members.filter(m => m.id !== id));
        
        Swal.fire({
            title: 'ลบสำเร็จ!',
            text: 'ผู้ใช้งานถูกลบออกจากกิจการแล้ว',
            icon: 'success',
            timer: 2000,
            showConfirmButton: false
        });

    } catch (err: unknown) {
        if (err instanceof Error) {
            Swal.fire('ข้อผิดพลาด', err.message, 'error');
        } else {
            Swal.fire('ข้อผิดพลาด', 'เกิดข้อผิดพลาดในการลบผู้ใช้งาน', 'error');
        }
    }
  };

  // ฟังก์ชันเปลี่ยนระดับสิทธิ์ (PATCH) แบบใช้ SweetAlert2
  const handleRoleChange = async (id: string, currentRole: 'ADMIN' | 'USER') => {
      const newRole = currentRole === 'ADMIN' ? 'USER' : 'ADMIN';
      const roleNameThai = newRole === 'ADMIN' ? 'ผู้ดูแลระบบ (Admin)' : 'พนักงานทั่วไป (User)';
      
      const result = await Swal.fire({
          title: 'ยืนยันการเปลี่ยนสิทธิ์?',
          html: `ต้องการเปลี่ยนสิทธิ์ผู้ใช้นี้ให้เป็น <b>"${roleNameThai}"</b> ใช่หรือไม่?`,
          icon: 'question',
          showCancelButton: true,
          confirmButtonColor: '#0d9488', // สี Teal-600
          cancelButtonColor: '#9ca3af', // สีเทา
          confirmButtonText: 'ใช่, เปลี่ยนสิทธิ์',
          cancelButtonText: 'ยกเลิก',
          reverseButtons: true // ให้ปุ่มยกเลิกอยู่ซ้ายมือ
      });

      if (!result.isConfirmed) return;

      // อัปเดต UI ทันทีเพื่อให้ดูรวดเร็ว (Optimistic UI)
      const previousMembers = [...members];
      setMembers(members.map(m => m.id === id ? { ...m, role: newRole } : m));

      try {
          const response = await fetch(`/api/businesses/${businessId}/users`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ targetUserId: id, newRole: newRole })
          });

          if (!response.ok) {
              const data = await response.json();
              throw new Error(data.message || 'ไม่สามารถเปลี่ยนสิทธิ์ได้');
          }

          Swal.fire({
            title: 'สำเร็จ!',
            text: `เปลี่ยนสิทธิ์เป็น ${roleNameThai} แล้ว`,
            icon: 'success',
            timer: 1500,
            showConfirmButton: false
        });

      } catch (err: unknown) {
          // ถ้ายิง API พลาด ให้ย้อนกลับไปใช้ค่าเดิม
          setMembers(previousMembers);
          if (err instanceof Error) {
              Swal.fire('ข้อผิดพลาด', err.message, 'error');
          } else {
              Swal.fire('ข้อผิดพลาด', 'เกิดข้อผิดพลาดในการเปลี่ยนสิทธิ์', 'error');
          }
      }
  };

  const filteredMembers = members.filter(m => 
    m.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isLoading) {
    return (
        <div className="flex flex-col justify-center items-center h-64 space-y-4">
            <Loader2 className="w-8 h-8 text-teal-500 animate-spin" />
            <p className="text-sm text-gray-500 font-medium animate-pulse">กำลังโหลดข้อมูลผู้ใช้งาน...</p>
        </div>
    );
  }

  if (error) {
    return (
        <div className="p-6 bg-red-50 rounded-2xl border border-red-100 flex flex-col items-center justify-center text-center">
            <AlertCircle className="w-10 h-10 text-red-400 mb-3" />
            <h3 className="text-lg font-bold text-red-800">ไม่สามารถโหลดข้อมูลได้</h3>
            <p className="text-sm text-red-600 mt-1">{error}</p>
            <button onClick={fetchUsers} className="mt-4 px-4 py-2 bg-red-100 text-red-700 rounded-lg text-sm font-semibold hover:bg-red-200 transition">ลองใหม่อีกครั้ง</button>
        </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in relative">
       {/* --- Header Section --- */}
       <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
            <h3 className="text-xl font-bold text-gray-900 tracking-tight">ผู้ใช้งานในระบบ</h3>
            <p className="text-sm font-medium text-gray-500 mt-1">จัดการสิทธิ์การเข้าถึงและข้อมูลพนักงานในกิจการนี้</p>
        </div>
        <button 
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-teal-200 hover:bg-teal-700 hover:shadow-md hover:-translate-y-0.5 transition-all active:scale-95"
        >
            <UserPlus className="w-4 h-4" />
            เพิ่มผู้ใช้งาน
        </button>
      </div>

      {/* --- Toolbar: Search & Info --- */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-gray-50/50 p-2 rounded-2xl border border-gray-100">
        <div className="relative w-full sm:w-96">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="ค้นหาจากชื่อ หรืออีเมล..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border-transparent bg-white py-2.5 pl-10 pr-4 text-sm font-medium text-gray-900 shadow-sm placeholder-gray-400 focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/10 transition-all"
            />
        </div>
        <div className="text-sm font-medium text-gray-500 px-3 py-2 bg-white rounded-xl shadow-sm border border-gray-100 whitespace-nowrap">
            สมาชิกทั้งหมด <span className="font-bold text-teal-700 ml-1">{filteredMembers.length}</span> คน
        </div>
      </div>

      {/* --- Table Section --- */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        {/* นำ overflow-x-auto ออกเพื่อไม่ให้มี scrollbar ยื่นมาให้กวนใจถ้าไม่จำเป็นจริงๆ */}
        <div className="w-full">
            <table className="w-full text-left text-sm text-gray-700">
            <thead className="bg-gray-50/80 border-b border-gray-200">
                <tr>
                <th className="px-5 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">ชื่อพนักงาน</th>
                <th className="px-5 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider hidden md:table-cell">อีเมล</th>
                <th className="px-5 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">ระดับสิทธิ์</th>
                <th className="px-5 py-4 text-right"></th>
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
                {filteredMembers.length > 0 ? (
                filteredMembers.map((member) => (
                    <tr key={member.id} className="hover:bg-slate-50/50 transition-colors duration-200">
                    <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                        <div className={`h-10 w-10 shrink-0 rounded-full flex items-center justify-center text-sm font-bold ${
                            member.role === 'ADMIN' ? 'bg-indigo-100 text-indigo-700' : 'bg-teal-100 text-teal-700'
                        }`}>
                            {member.username.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex flex-col">
                            <span className="font-bold text-gray-900">
                                {member.username}
                                {member.username.includes('(เจ้าของ)') && <span className="ml-2 text-[10px] uppercase font-bold tracking-wider text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">Owner</span>}
                            </span>
                            <span className="flex items-center gap-1 mt-0.5 text-xs font-medium text-gray-500 md:hidden">
                                <Mail className="w-3 h-3" /> {member.email}
                            </span>
                        </div>
                        </div>
                    </td>
                    <td className="px-5 py-4 hidden md:table-cell">
                        <span className="text-gray-600">{member.email}</span>
                    </td>
                    <td className="px-5 py-4 text-center">
                        <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold ${
                        member.role === 'ADMIN' ? 'bg-indigo-50 text-indigo-700' : 'bg-gray-100 text-gray-600'
                        }`}>
                        {member.role === 'ADMIN' ? <ShieldCheck className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
                        {member.role === 'ADMIN' ? 'ผู้ดูแล (Admin)' : 'พนักงาน (User)'}
                        </span>
                    </td>
                    {/* ปรับแก้คอลัมน์การจัดการให้แสดงตลอด ไม่ต้อง hover ช่วยให้กดในมือถือง่ายขึ้น */}
                    <td className="px-5 py-4 text-right">
                        {!member.username.includes('(เจ้าของ)') && (
                            <div className="flex justify-end gap-2">
                                <button 
                                    onClick={() => handleRoleChange(member.id, member.role)}
                                    className="p-2 text-gray-400 bg-gray-50 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" 
                                    title="สลับสิทธิ์ (Admin / User)"
                                >
                                    <UserCog className="w-4 h-4" />
                                </button>
                                <button 
                                    onClick={() => handleDelete(member.id)} 
                                    className="p-2 text-gray-400 bg-gray-50 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" 
                                    title="ลบผู้ใช้งาน"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        )}
                    </td>
                    </tr>
                ))
                ) : (
                <tr>
                    <td colSpan={4} className="px-6 py-20 text-center">
                        <div className="flex flex-col items-center gap-4">
                            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center">
                                <Search className="w-8 h-8 text-gray-300" />
                            </div>
                            <div>
                                <h4 className="text-base font-bold text-gray-900">ไม่พบผู้ใช้งาน</h4>
                                <p className="text-sm text-gray-500 mt-1">ไม่มีข้อมูลผู้ใช้งานที่ตรงกับคำค้นหาของคุณ</p>
                            </div>
                        </div>
                    </td>
                </tr>
                )}
            </tbody>
            </table>
        </div>
      </div>

      {/* --- Add User Modal (Popup) --- */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0">
            <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm transition-opacity" onClick={closeModal} />
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden relative z-10 animate-slide-up">
                
                <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center">
                    <h3 className="text-xl font-bold text-gray-900 tracking-tight">เพิ่มพนักงานใหม่</h3>
                    <button onClick={closeModal} className="text-gray-400 hover:text-gray-700 bg-gray-50 hover:bg-gray-100 p-2 rounded-full transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleAddMember} className="p-6">
                    {addSuccess ? (
                        <div className="py-10 flex flex-col items-center justify-center text-center animate-fade-in">
                            <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-5 shadow-sm">
                                <CheckCircle2 className="w-10 h-10" />
                            </div>
                            <h4 className="text-xl font-bold text-gray-900 mb-2">เชิญพนักงานสำเร็จ!</h4>
                            <p className="text-sm text-gray-500">พนักงานสามารถเข้าสู่ระบบเพื่อจัดการกิจการนี้ได้แล้ว</p>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {addError && (
                                <div className="p-4 bg-red-50 flex items-start gap-3 rounded-xl border border-red-100 animate-fade-in">
                                    <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                                    <div>
                                        <h4 className="text-sm font-bold text-red-800">เกิดข้อผิดพลาด</h4>
                                        <p className="text-xs text-red-600 mt-1">{addError}</p>
                                    </div>
                                </div>
                            )}

                            <div className="space-y-2">
                                <label className="text-sm font-bold text-gray-700">อีเมลพนักงาน <span className="text-red-500">*</span></label>
                                <div className="relative">
                                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                    <input 
                                        type="email" 
                                        required
                                        value={newMemberEmail}
                                        onChange={(e) => setNewMemberEmail(e.target.value)}
                                        placeholder="employee@company.com"
                                        className="w-full pl-11 pr-4 py-3 rounded-xl border border-gray-200 bg-gray-50 hover:bg-white focus:bg-white focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 outline-none transition-all text-sm font-medium text-gray-900 placeholder-gray-400"
                                    />
                                </div>
                                <p className="text-xs font-medium text-gray-400">พนักงานต้องมีบัญชีในระบบ BReco แล้วเท่านั้น</p>
                            </div>

                            <div className="space-y-3">
                                <label className="text-sm font-bold text-gray-700">กำหนดระดับสิทธิ์</label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    
                                    {/* User Role Card */}
                                    <label className={`relative cursor-pointer flex flex-col p-4 rounded-xl border-2 transition-all duration-200 ${
                                        newMemberRole === 'USER' 
                                        ? 'border-teal-500 bg-teal-50/30 shadow-sm' 
                                        : 'border-gray-100 bg-white hover:border-gray-200'
                                    }`}>
                                        <input type="radio" name="role" value="USER" checked={newMemberRole === 'USER'} onChange={() => setNewMemberRole('USER')} className="sr-only" />
                                        <div className="flex items-center gap-2 mb-2">
                                            <div className={`p-1.5 rounded-md ${newMemberRole === 'USER' ? 'bg-teal-100 text-teal-600' : 'bg-gray-100 text-gray-500'}`}>
                                                <User className="w-4 h-4" />
                                            </div>
                                            <span className={`font-bold text-sm ${newMemberRole === 'USER' ? 'text-teal-900' : 'text-gray-700'}`}>พนักงานทั่วไป</span>
                                        </div>
                                        <span className="text-[11px] text-gray-500 font-medium leading-relaxed">ดูและจัดการเอกสารได้ แต่เข้าถึงเมนูตั้งค่าไม่ได้</span>
                                        {newMemberRole === 'USER' && (
                                            <div className="absolute top-4 right-4 w-3 h-3 bg-teal-500 rounded-full border-2 border-white shadow-sm"></div>
                                        )}
                                    </label>

                                    {/* Admin Role Card */}
                                    <label className={`relative cursor-pointer flex flex-col p-4 rounded-xl border-2 transition-all duration-200 ${
                                        newMemberRole === 'ADMIN' 
                                        ? 'border-indigo-500 bg-indigo-50/30 shadow-sm' 
                                        : 'border-gray-100 bg-white hover:border-gray-200'
                                    }`}>
                                        <input type="radio" name="role" value="ADMIN" checked={newMemberRole === 'ADMIN'} onChange={() => setNewMemberRole('ADMIN')} className="sr-only" />
                                        <div className="flex items-center gap-2 mb-2">
                                            <div className={`p-1.5 rounded-md ${newMemberRole === 'ADMIN' ? 'bg-indigo-100 text-indigo-600' : 'bg-gray-100 text-gray-500'}`}>
                                                <ShieldCheck className="w-4 h-4" />
                                            </div>
                                            <span className={`font-bold text-sm ${newMemberRole === 'ADMIN' ? 'text-indigo-900' : 'text-gray-700'}`}>ผู้ดูแลระบบ</span>
                                        </div>
                                        <span className="text-[11px] text-gray-500 font-medium leading-relaxed">มีสิทธิ์สูงสุด จัดการเอกสาร ตั้งค่า และพนักงานได้</span>
                                        {newMemberRole === 'ADMIN' && (
                                            <div className="absolute top-4 right-4 w-3 h-3 bg-indigo-500 rounded-full border-2 border-white shadow-sm"></div>
                                        )}
                                    </label>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="pt-4 flex gap-3">
                                <button 
                                    type="button" 
                                    onClick={closeModal}
                                    disabled={isAdding}
                                    className="flex-1 py-3 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold text-sm hover:bg-gray-50 transition-colors disabled:opacity-50"
                                >
                                    ยกเลิก
                                </button>
                                <button 
                                    type="submit" 
                                    disabled={isAdding || !newMemberEmail}
                                    className="flex-1 flex items-center justify-center gap-2 py-3 bg-teal-600 text-white rounded-xl font-bold text-sm hover:bg-teal-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow-md"
                                >
                                    {isAdding ? <Loader2 className="w-5 h-5 animate-spin" /> : <UserPlus className="w-5 h-5" />}
                                    {isAdding ? 'กำลังเพิ่ม...' : 'เพิ่มพนักงาน'}
                                </button>
                            </div>
                        </div>
                    )}
                </form>
            </div>
        </div>
      )}

      <style jsx global>{`
        @keyframes slide-up {
          0% { opacity: 0; transform: translateY(20px) scale(0.95); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        .animate-slide-up { animation: slide-up 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
      `}</style>
    </div>
  );
}