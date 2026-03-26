'use client';

import { useState, useEffect } from 'react';
import { Calendar, Save, Mail, BellRing, Settings2, ShieldAlert, Loader2 } from 'lucide-react';
import Swal from 'sweetalert2';

type AccountingSubTab = 'periods' | 'reports';

// รับ props businessId และ userRole เข้ามา
export default function AccountingPolicySettings({ businessId, userRole }: { businessId: string; userRole?: string }) {
  const [activeTab, setActiveTab] = useState<AccountingSubTab>('periods');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // เช็คสิทธิ์
  const isAdmin = userRole === 'ADMIN';

  // State รวมสำหรับการตั้งค่าทั้งหมด
  const [settings, setSettings] = useState({
    fiscalYearEnd: '31/12',
    weeklyReportDay: '1',
    isWeeklyReportEnabled: false,
    isMonthlyReportEnabled: true,
    isExpiryAlertEnabled: true,
    ccEmails: ''
  });

  // โหลดข้อมูลเดิมจาก Database
  useEffect(() => {
    const fetchSettings = async () => {
      if (!businessId) return;
      try {
        const response = await fetch(`/api/businesses/${businessId}`);
        if (response.ok) {
          const data = await response.json();
          // ถ้ามีข้อมูลในฟิลด์ data ให้แปลง JSON กลับมาใช้งาน
          if (data.data) {
            const parsedSettings = JSON.parse(data.data);
            setSettings(prev => ({ ...prev, ...parsedSettings }));
          }
        }
      } catch (error) {
        console.error('Failed to fetch settings', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSettings();
  }, [businessId]);

  // จัดการการเปลี่ยนค่าใน State
  const updateSetting = (key: keyof typeof settings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  // ฟังก์ชันบันทึกข้อมูล
  const handleSave = async () => {
    if (!isAdmin) return;

    setIsSaving(true);
    try {
      // 1. ดึงข้อมูลกิจการเดิมมาก่อน (เพื่อไม่ให้ข้อมูลอื่นหาย)
      const resGet = await fetch(`/api/businesses/${businessId}`);
      const currentBusiness = await resGet.json();

      // 2. อัปเดตเฉพาะฟิลด์ data (แปลง settings เป็น JSON string)
      const payload = {
        ...currentBusiness,
        data: JSON.stringify(settings) // <--- ยัดการตั้งค่าใส่ช่องนี้
      };

      const response = await fetch(`/api/businesses/${businessId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) throw new Error('บันทึกข้อมูลไม่สำเร็จ');

      Swal.fire({
        title: 'บันทึกสำเร็จ!',
        text: 'ตั้งค่านโยบายบัญชีเรียบร้อยแล้ว',
        icon: 'success',
        timer: 2000,
        showConfirmButton: false
      });
    } catch (error) {
      Swal.fire('ข้อผิดพลาด', 'ไม่สามารถบันทึกการตั้งค่าได้', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <div className="flex justify-center items-center h-64"><Loader2 className="w-8 h-8 text-teal-500 animate-spin" /></div>;
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      
      {/* Header และ Tabs ย่อย */}
      <div className="border-b border-gray-100 pb-1">
        <div className="flex justify-between items-center mb-4">
             <h3 className="text-xl font-semibold text-gray-800">นโยบายบัญชีและการแจ้งเตือน</h3>
             
             {/* ซ่อนปุ่มบันทึกถ้าไม่ใช่ Admin */}
             {isAdmin && (
                 <button 
                    onClick={handleSave}
                    disabled={isSaving}
                    className="flex items-center gap-2 px-5 py-2 bg-teal-600 text-white text-sm font-medium rounded-lg hover:bg-teal-700 shadow-sm transition-all hover:shadow-md active:scale-95 disabled:opacity-50"
                 >
                    {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    {isSaving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}
                </button>
             )}
        </div>
        
        <div className="flex gap-8">
             <button onClick={() => setActiveTab('periods')} className={`pb-3 text-sm font-medium transition-all relative flex items-center gap-2 ${activeTab === 'periods' ? 'text-teal-600' : 'text-gray-500 hover:text-gray-700'}`}>
                <Settings2 className="w-4 h-4" />
                ตั้งค่างวดบัญชี
                {activeTab === 'periods' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-teal-600 rounded-t-full"></span>}
            </button>
            <button onClick={() => setActiveTab('reports')} className={`pb-3 text-sm font-medium transition-all relative flex items-center gap-2 ${activeTab === 'reports' ? 'text-teal-600' : 'text-gray-500 hover:text-gray-700'}`}>
                <Mail className="w-4 h-4" />
                รายงานทางอีเมล
                {activeTab === 'reports' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-teal-600 rounded-t-full"></span>}
            </button>
        </div>
      </div>

      {/* แจ้งเตือนสำหรับ USER */}
      {!isAdmin && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                  <h4 className="text-sm font-bold text-amber-800">คุณมีสิทธิ์เข้าถึงแบบ อ่านเท่านั้น</h4>
                  <p className="text-xs text-amber-700 mt-1">เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น ที่สามารถแก้ไขนโยบายบัญชีได้</p>
              </div>
          </div>
      )}

      {/* ส่วนเนื้อหา */}
      <div className="min-h-[300px]">
        
        {/* --- เนื้อหา: ตั้งค่างวดบัญชี --- */}
        {activeTab === 'periods' && (
            <div className="space-y-6 animate-fade-in">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="p-5 border border-gray-200 rounded-xl bg-white hover:border-teal-200 transition-colors">
                        <label className="block text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-teal-600" /> วันสิ้นรอบบัญชี
                        </label>
                        <select 
                            value={settings.fiscalYearEnd}
                            onChange={(e) => updateSetting('fiscalYearEnd', e.target.value)}
                            disabled={!isAdmin}
                            className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-900 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-200 disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                            <option value="31/12">31 ธันวาคม (ตามปีปฏิทิน)</option>
                            <option value="31/03">31 มีนาคม</option>
                            <option value="30/06">30 มิถุนายน</option>
                            <option value="30/09">30 กันยายน</option>
                        </select>
                        <p className="text-xs text-gray-400 mt-2">ใช้อ้างอิงสำหรับการปิดงบประจำปี</p>
                    </div>
                </div>
            </div>
        )}

        {/* --- เนื้อหา: รายงานทางอีเมล --- */}
        {activeTab === 'reports' && (
            <div className="space-y-6 animate-fade-in">
                <div className="p-5 border border-blue-100 rounded-xl bg-blue-50/30">
                    <h4 className="text-sm font-semibold text-blue-800 mb-4 flex items-center gap-2">
                        <BellRing className="w-4 h-4" />
                        การแจ้งเตือนและรายงานอัตโนมัติ
                    </h4>
                    
                    <div className="space-y-3">
                        <div className={`flex items-center justify-between p-4 bg-white rounded-lg border border-gray-100 shadow-sm transition-colors ${isAdmin ? 'hover:border-teal-100' : 'opacity-80'}`}>
                            <div>
                                <span className="block text-sm font-medium text-gray-700 mb-1">สรุปยอดประจำสัปดาห์</span>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs text-gray-500">ส่งทุกวัน</span>
                                    <select
                                        value={settings.weeklyReportDay}
                                        onChange={(e) => updateSetting('weeklyReportDay', e.target.value)}
                                        disabled={!isAdmin || !settings.isWeeklyReportEnabled}
                                        className="text-xs border border-gray-200 rounded-md py-1 px-2 bg-gray-50 text-gray-900 font-medium focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-200 disabled:opacity-50"
                                    >
                                        <option value="1">จันทร์</option>
                                        <option value="2">อังคาร</option>
                                        <option value="3">พุธ</option>
                                        <option value="4">พฤหัสบดี</option>
                                        <option value="5">ศุกร์</option>
                                        <option value="6">เสาร์</option>
                                        <option value="0">อาทิตย์</option>
                                    </select>
                                    <span className="text-xs text-gray-500">เวลา 09:00 น.</span>
                                </div>
                            </div>
                            <ToggleSwitch 
                                checked={settings.isWeeklyReportEnabled} 
                                onChange={(val) => updateSetting('isWeeklyReportEnabled', val)} 
                                disabled={!isAdmin} 
                            />
                        </div>

                        <ToggleItem 
                            label="สรุปยอดประจำเดือน" desc="ส่งทุกวันที่ 1 ของเดือนถัดไป เวลา 09:00 น." 
                            checked={settings.isMonthlyReportEnabled} onChange={(val) => updateSetting('isMonthlyReportEnabled', val)} disabled={!isAdmin} 
                        />
                        <ToggleItem 
                            label="แจ้งเตือนเอกสารใกล้ครบกำหนด" desc="แจ้งล่วงหน้า 3 วัน" 
                            checked={settings.isExpiryAlertEnabled} onChange={(val) => updateSetting('isExpiryAlertEnabled', val)} disabled={!isAdmin} 
                        />
                    </div>
                </div>
                
                <div className="p-5 border border-gray-200 rounded-xl bg-white hover:border-teal-200 transition-colors">
                     <label className="block text-sm font-medium text-gray-700 mb-2">อีเมลสำหรับรับรายงานเพิ่มเติม (CC)</label>
                     <input 
                        type="text" 
                        value={settings.ccEmails}
                        onChange={(e) => updateSetting('ccEmails', e.target.value)}
                        disabled={!isAdmin}
                        placeholder="ระบุอีเมล (เช่น acc@company.com, boss@company.com)"
                        className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-900 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-200 disabled:opacity-70 disabled:cursor-not-allowed"
                    />
                     <p className="text-xs text-gray-400 mt-2">ใส่ได้หลายอีเมลโดยคั่นด้วยเครื่องหมายจุลภาค (,)</p>
                </div>
            </div>
        )}

      </div>
    </div>
  );
}

// --- Component เสริม ---
function ToggleSwitch({ checked, onChange, disabled }: { checked: boolean, onChange: (val: boolean) => void, disabled?: boolean }) {
    return (
        <label className={`relative inline-flex items-center ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}>
            <input type="checkbox" className="sr-only peer" checked={checked} onChange={(e) => onChange(e.target.checked)} disabled={disabled} />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-teal-100 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
        </label>
    );
}

function ToggleItem({ label, desc, checked, onChange, disabled }: { label: string, desc: string, checked: boolean, onChange: (val: boolean) => void, disabled?: boolean }) {
  return (
    <div className={`flex items-center justify-between p-4 bg-white rounded-lg border border-gray-100 shadow-sm transition-colors ${disabled ? 'opacity-80' : 'hover:border-teal-100'}`}>
      <div>
        <span className="block text-sm font-medium text-gray-700 mb-1">{label}</span>
        <span className="block text-xs text-gray-500">{desc}</span>
      </div>
      <ToggleSwitch checked={checked} onChange={onChange} disabled={disabled} />
    </div>
  )
}