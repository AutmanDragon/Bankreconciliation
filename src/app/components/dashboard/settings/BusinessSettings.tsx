'use client';

import { useState, useEffect, useRef } from 'react';
// 1. เพิ่ม ShieldAlert เข้ามาในบรรทัด import
import { Upload, Building, MapPin, Phone, Hash, FileText, Loader2, Edit2, Save, X, CheckCircle2, ShieldAlert } from 'lucide-react';

interface Business {
  id: string;
  name: string;
  businessType: string;
  office: string;
  branchCode?: string | null;
  taxId: string;
  address: string;
  contact?: string | null;
  logo?: string | null; 
}

interface RawBusinessData {
  id: string;
  businessName: string;
  businessType?: string;
  office?: string;
  branchCode?: string | null;
  taxId?: string;
  address?: string;
  contact?: string | null;
  logo?: string | null;
}

// 2. เพิ่มรับค่า userRole ตรงนี้
export default function BusinessSettings({ businessId, userRole }: { businessId: string; userRole?: string }) {
  const [business, setBusiness] = useState<Business | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- State สำหรับโหมดแก้ไขข้อมูล ---
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Business>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  // ------------------------------

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewLogo, setPreviewLogo] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // 3. ตรวจสอบว่าเป็น Admin หรือไม่
  const isAdmin = userRole === 'ADMIN';

  useEffect(() => {
    const fetchBusinessData = async () => {
      if (!businessId) {
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch('/api/businesses');
        if (!response.ok) throw new Error('Failed to fetch business data');
        
        const rawData: RawBusinessData[] = await response.json();
        const currentBusiness = rawData.find((b: RawBusinessData) => b.id === businessId);
        
        if (currentBusiness) {
            const mappedData = {
                id: currentBusiness.id,
                name: currentBusiness.businessName, 
                businessType: currentBusiness.businessType || 'ไม่ระบุ',
                office: currentBusiness.office || 'ไม่ระบุ',
                branchCode: currentBusiness.branchCode,
                taxId: currentBusiness.taxId || 'ไม่ระบุ',
                address: currentBusiness.address || 'ไม่ระบุ',
                contact: currentBusiness.contact || '',
                logo: currentBusiness.logo 
            };
            setBusiness(mappedData);
            if (currentBusiness.logo) setPreviewLogo(currentBusiness.logo);
        } else {
            setError('ไม่พบข้อมูลธุรกิจ');
        }
      } catch (err) {
        console.error(err);
        setError('เกิดข้อผิดพลาดในการโหลดข้อมูล');
      } finally {
        setIsLoading(false);
      }
    };
    fetchBusinessData();
  }, [businessId]);

  // ฟังก์ชันเริ่มโหมดแก้ไข
  const handleStartEdit = () => {
      if (!isAdmin) return; // ดักเผื่อไว้
      setEditForm(business || {}); // คัดลอกข้อมูลปัจจุบันลงฟอร์ม
      setIsEditing(true);
      setSaveSuccess(false);
  };

  // ฟังก์ชันยกเลิกการแก้ไข
  const handleCancelEdit = () => {
      setIsEditing(false);
      setEditForm({});
  };

  // ฟังก์ชันบันทึกข้อมูล
  const handleSaveData = async () => {
      if (!isAdmin) return; // ดักเผื่อไว้ไม่ให้ User เซฟได้
      setIsSaving(true);
      
      try {
          // เตรียมข้อมูลให้ตรงกับที่ API คาดหวัง
          const payload = {
              businessName: editForm.name,
              businessType: editForm.businessType,
              office: editForm.office,
              branchCode: editForm.branchCode,
              taxId: editForm.taxId,
              address: editForm.address,
              contact: editForm.contact
          };

          // เรียก API แบบ PUT เพื่ออัปเดตข้อมูล
          const response = await fetch(`/api/businesses/${businessId}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
          });

          if (!response.ok) {
              const data = await response.json();
              throw new Error(data.message || 'บันทึกข้อมูลไม่สำเร็จ');
          }

          // อัปเดตข้อมูลบนหน้าจอ
          setBusiness(prev => prev ? { ...prev, ...editForm } as Business : null);
          setIsEditing(false);
          setSaveSuccess(true);
          
          // ซ่อนข้อความสำเร็จหลังจากผ่านไป 3 วินาที
          setTimeout(() => setSaveSuccess(false), 3000);
          
      } catch (error: any) {
          console.error('Save error:', error);
          alert(`เกิดข้อผิดพลาด: ${error.message}`);
      } finally {
          setIsSaving(false);
      }
  };

  // ฟังก์ชันจัดการฟอร์ม Input
  const handleInputChange = (field: keyof Business, value: string) => {
      setEditForm(prev => ({ ...prev, [field]: value }));
  };

  // ฟังก์ชันอัปโหลดโลโก้
  const handleImageChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!isAdmin) return; // ดักไม่ให้ User อัปโหลด

    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert('ขนาดไฟล์รูปภาพต้องไม่เกิน 2MB ครับ');
      return;
    }
    if (!file.type.startsWith('image/')) {
      alert('กรุณาอัปโหลดเฉพาะไฟล์รูปภาพ (PNG, JPG) เท่านั้นครับ');
      return;
    }

    setIsUploading(true);
    const objectUrl = URL.createObjectURL(file);
    setPreviewLogo(objectUrl);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('businessId', businessId);

      const response = await fetch('/api/upload-logo', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error('Upload failed');
      const data = await response.json();
      
      setPreviewLogo(data.logoUrl);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);

    } catch (err) {
      console.error('Upload failed:', err);
      alert('เกิดข้อผิดพลาดในการอัปโหลดรูปภาพ กรุณาลองใหม่อีกครั้ง');
      setPreviewLogo(business?.logo || null);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (isLoading) return <div className="flex justify-center items-center h-64"><Loader2 className="w-8 h-8 text-teal-500 animate-spin" /></div>;
  if (error) return <div className="p-8 text-center text-red-500">{error}</div>;
  if (!business) return <div className="p-8 text-center text-gray-500">ไม่พบข้อมูลกิจการ กรุณาตรวจสอบการเลือกร้านค้า</div>;

  return (
    <div className="space-y-6 animate-fade-in relative">
      
      <input type="file" ref={fileInputRef} onChange={handleImageChange} accept="image/png, image/jpeg, image/jpg" className="hidden" />

      {/* Header & Main Action Button */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-100 pb-4">
        <div>
            <h3 className="text-xl font-semibold text-gray-800">ข้อมูลกิจการ</h3>
            <p className="text-sm text-gray-500 mt-1">จัดการข้อมูลพื้นฐานและโลโก้ของกิจการ</p>
        </div>

        <div className="flex items-center gap-3">
            {saveSuccess && (
                <span className="flex items-center text-sm font-medium text-green-600 bg-green-50 px-3 py-1.5 rounded-lg animate-fade-in">
                    <CheckCircle2 className="w-4 h-4 mr-1.5" /> บันทึกสำเร็จ
                </span>
            )}
            
            {/* ซ่อนปุ่มแก้ไข ถ้าไม่ใช่ Admin */}
            {isAdmin && (
                !isEditing ? (
                    <button 
                        onClick={handleStartEdit}
                        className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 hover:text-teal-700 transition-colors shadow-sm"
                    >
                        <Edit2 className="w-4 h-4" />
                        แก้ไขข้อมูล
                    </button>
                ) : (
                    <div className="flex items-center gap-2">
                        <button 
                            onClick={handleCancelEdit}
                            disabled={isSaving}
                            className="flex items-center gap-2 px-4 py-2 bg-white text-gray-600 text-sm font-medium rounded-lg hover:bg-gray-100 transition-colors"
                        >
                            <X className="w-4 h-4" /> ยกเลิก
                        </button>
                        <button 
                            onClick={handleSaveData}
                            disabled={isSaving}
                            className="flex items-center gap-2 px-5 py-2 bg-teal-600 text-white text-sm font-medium rounded-lg hover:bg-teal-700 transition-colors shadow-md disabled:bg-teal-400"
                        >
                            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                            {isSaving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}
                        </button>
                    </div>
                )
            )}
        </div>
      </div>

      {/* กล่องแจ้งเตือนสำหรับ USER */}
      {!isAdmin && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                  <h4 className="text-sm font-bold text-amber-800">คุณมีสิทธิ์เข้าถึงแบบ อ่านเท่านั้น</h4>
                  <p className="text-xs text-amber-700 mt-1">เฉพาะผู้ดูแลระบบ (Admin) หรือเจ้าของกิจการเท่านั้น ที่สามารถแก้ไขข้อมูลพื้นฐานและโลโก้ของกิจการได้</p>
              </div>
          </div>
      )}

      {/* ส่วนโลโก้ (ปิดการคลิกถ้าไม่ใช่ Admin) */}
      <div className="flex flex-col sm:flex-row items-start gap-6 p-6 bg-slate-50/50 rounded-2xl border border-slate-100">
        <div 
            onClick={() => isAdmin && !isUploading && fileInputRef.current?.click()}
            className={`relative w-28 h-28 bg-white rounded-xl border-2 flex items-center justify-center overflow-hidden group transition-all duration-300 ${isUploading ? 'border-teal-200' : 'border-dashed border-gray-200'} ${isAdmin ? 'cursor-pointer hover:border-teal-400 hover:shadow-md' : 'opacity-90'}`}
        >
           {isUploading ? (
              <Loader2 className="w-8 h-8 text-teal-500 animate-spin" />
           ) : previewLogo ? (
              <img src={previewLogo} alt="Business Logo" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
           ) : (
              <Building className="w-10 h-10 text-gray-300 group-hover:text-gray-400 transition-colors" />
           )}
           
           {isAdmin && (
               <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                 <Upload className="w-6 h-6 text-white mb-1" />
                 <span className="text-[10px] text-white font-medium">เปลี่ยนโลโก้</span>
               </div>
           )}
        </div>

        <div className="flex-1 space-y-2">
            <h4 className="text-base font-semibold text-gray-900">โลโก้กิจการ</h4>
            <p className="text-sm text-gray-500 leading-relaxed">
                โลโก้นี้จะปรากฏบนเอกสารและใบแจ้งหนี้ของคุณ <br/>
                <span className="text-xs text-gray-400">แนะนำขนาด 500x500px ไฟล์ PNG หรือ JPG (สูงสุด 2MB)</span>
            </p>
            {isAdmin && (
                <div className="pt-2">
                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                        className="text-sm text-teal-600 font-medium hover:text-teal-700 hover:underline inline-flex items-center gap-1 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Upload className="w-3.5 h-3.5" />
                        {isUploading ? 'กำลังอัปโหลด...' : 'อัปโหลดรูปภาพใหม่'}
                    </button>
                </div>
            )}
        </div>
      </div>

      {/* ฟอร์มข้อมูล (สลับระหว่าง อ่าน / แก้ไข) */}
      <div className={`p-6 rounded-2xl border transition-colors duration-300 ${isEditing ? 'bg-white border-teal-100 ring-4 ring-teal-50/50' : 'bg-transparent border-transparent'}`}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
            <EditableField 
                isEditing={isEditing} icon={Building} label="ชื่อกิจการ" 
                value={business.name} editValue={editForm.name} 
                onChange={(val: string) => handleInputChange('name', val)}
            />
            <EditableField 
                isEditing={isEditing} icon={Hash} label="เลขประจำตัวผู้เสียภาษี" isMono 
                value={business.taxId} editValue={editForm.taxId} 
                onChange={(val: string) => handleInputChange('taxId', val)}
            />
            <EditableField 
                isEditing={isEditing} icon={FileText} label="ประเภทธุรกิจ" 
                value={business.businessType} editValue={editForm.businessType} 
                onChange={(val: string) => handleInputChange('businessType', val)}
            />
            
            {/* สาขา + รหัสสาขา */}
            {isEditing ? (
                 <div className="space-y-2">
                    <label className="text-xs font-semibold text-gray-600 flex items-center gap-1.5 uppercase tracking-wide">
                        <MapPin className="w-3.5 h-3.5 text-teal-600" /> สาขา / สำนักงาน
                    </label>
                    <div className="flex gap-2">
                        <select 
                            value={editForm.office || ''} 
                            onChange={(e) => handleInputChange('office', e.target.value)}
                            className="w-1/2 p-3 bg-white border border-gray-300 rounded-xl text-gray-900 text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 transition-all"
                        >
                            <option value="Head office">สำนักงานใหญ่</option>
                            <option value="Branch office">สาขา</option>
                        </select>
                        <input 
                            type="text"
                            placeholder="รหัสสาขา (ถ้ามี)"
                            value={editForm.branchCode || ''} 
                            onChange={(e) => handleInputChange('branchCode', e.target.value)}
                            className="w-1/2 p-3 bg-white border border-gray-300 rounded-xl text-gray-900 text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 transition-all"
                        />
                    </div>
                 </div>
            ) : (
                <InfoCard 
                    icon={MapPin} 
                    label="สาขา / สำนักงาน" 
                    value={`${business.office} ${business.branchCode ? `(รหัส: ${business.branchCode})` : ''}`} 
                />
            )}

            <EditableField 
                isEditing={isEditing} icon={MapPin} label="ที่อยู่" fullWidth isTextarea
                value={business.address} editValue={editForm.address} 
                onChange={(val: string) => handleInputChange('address', val)}
            />
            <EditableField 
                isEditing={isEditing} icon={Phone} label="ข้อมูลติดต่อ (อีเมล, เบอร์โทร)" fullWidth 
                value={business.contact || '-'} editValue={editForm.contact} 
                onChange={(val: string) => handleInputChange('contact', val)}
            />
        </div>
      </div>
      
    </div>
  );
}

// --- Helper Components Type Definition ---

interface InfoCardProps {
    icon: React.ElementType;
    label: string;
    value: string | null | undefined;
    isMono?: boolean;
}

function InfoCard({ icon: Icon, label, value, isMono = false }: InfoCardProps) {
    return (
        <div className="space-y-1.5">
            <label className="text-xs font-medium text-gray-400 flex items-center gap-1.5 uppercase tracking-wide">
                <Icon className="w-3.5 h-3.5" /> {label}
            </label>
            <div className={`p-0 text-gray-800 text-[15px] font-medium ${isMono ? 'font-mono tracking-tight' : ''}`}>
                {value}
            </div>
        </div>
    );
}

interface EditableFieldProps {
    isEditing: boolean;
    icon: React.ElementType;
    label: string;
    value: string | null | undefined;
    editValue: string | null | undefined;
    onChange: (value: string) => void;
    fullWidth?: boolean;
    isMono?: boolean;
    isTextarea?: boolean;
}

function EditableField({ isEditing, icon: Icon, label, value, editValue, onChange, fullWidth = false, isMono = false, isTextarea = false }: EditableFieldProps) {
    if (!isEditing) {
        return (
            <div className={fullWidth ? 'md:col-span-2' : ''}>
                <InfoCard icon={Icon} label={label} value={value} isMono={isMono} />
            </div>
        );
    }

    return (
        <div className={`space-y-2 ${fullWidth ? 'md:col-span-2' : ''} animate-fade-in`}>
            <label className="text-xs font-semibold text-gray-600 flex items-center gap-1.5 uppercase tracking-wide">
                <Icon className="w-3.5 h-3.5 text-teal-600" /> {label}
            </label>
            {isTextarea ? (
                <textarea 
                    value={editValue || ''}
                    onChange={(e) => onChange(e.target.value)}
                    rows={3}
                    className="w-full p-3 bg-white border border-gray-300 rounded-xl text-gray-900 text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 transition-all shadow-sm"
                />
            ) : (
                <input 
                    type="text" 
                    value={editValue || ''}
                    onChange={(e) => onChange(e.target.value)}
                    className={`w-full p-3 bg-white border border-gray-300 rounded-xl text-gray-900 text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 transition-all shadow-sm ${isMono ? 'font-mono' : ''}`}
                />
            )}
        </div>
    );
}