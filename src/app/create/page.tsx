'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState, useEffect, useRef } from 'react';

// ไอคอนลูกศรย้อนกลับ
const BackIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
  </svg>
);

// Custom Dropdown Component
const CustomSelect = ({ name, options, value, onChange, placeholder }: { name: string, options: { value: string, label: string }[], value: string, onChange: (e: { target: { name: string; value: string; } }) => void, placeholder: string }) => {
  const [isOpen, setIsOpen] = useState(false);
  const selectRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (selectRef.current && !selectRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [selectRef]);

  const handleSelect = (optionValue: string) => {
    onChange({ target: { name, value: optionValue } });
    setIsOpen(false);
  };

  const selectedLabel = options.find(opt => opt.value === value)?.label || placeholder;

  return (
    <div className="relative" ref={selectRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full p-3 border border-gray-300 rounded-lg text-left flex justify-between items-center focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-white ${value ? 'text-gray-800' : 'text-gray-500'}`}
      >
        <span>{selectedLabel}</span>
        <svg className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${isOpen ? 'transform rotate-180' : ''}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          <ul>
            {options.map((option) => (
              <li
                key={option.value}
                onClick={() => handleSelect(option.value)}
                className="px-4 py-2 hover:bg-blue-50 cursor-pointer text-gray-800"
              >
                {option.label}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};


export default function CreateBusinessPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    businessType: '',
    office: '',
    branchCode: '',
    businessName: '',
    taxId: '',
    address: '',
    contact: '',
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isLoading, setIsLoading] = useState(false);

  const businessTypeOptions = [
    { value: "Sole Proprietorship", label: "กิจการเจ้าของคนเดียว" },
    { value: "Ordinary Partnership", label: "ห้างหุ้นส่วนสามัญ" },
    { value: "Limited Partnership", label: "ห้างหุ้นส่วนจำกัด" },
    { value: "Limited Company", label: "บริษัทจำกัด" },
    { value: "Other", label: "อื่นๆ" },
  ];

  const officeOptions = [
    { value: "Head office", label: "สำนักงานใหญ่" },
    { value: "Branch office", label: "สาขา" },
  ];

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement> | { target: { name: string, value: string } }) => {
    const { name, value } = e.target;
    
    let processedValue = value;
    if (name === 'branchCode' || name === 'taxId') {
      processedValue = value.replace(/[^0-9]/g, ''); // รับเฉพาะตัวเลข
    }

    if ((name === 'branchCode' && processedValue.length > 5) || (name === 'taxId' && processedValue.length > 13)) {
        return; // ไม่ให้อัปเดต state ถ้าความยาวเกิน
    }
    
    setFormData(prev => ({ ...prev, [name]: processedValue }));
    
    // ลบ error เมื่อผู้ใช้เริ่มพิมพ์แก้ไข
    if (errors[name]) {
        setErrors(prev => ({...prev, [name]: ''}));
    }
  };

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.businessType) newErrors.businessType = "กรุณาเลือกประเภทธุรกิจ";
    if (!formData.office) newErrors.office = "กรุณาเลือกสำนักงาน";
    if (!formData.businessName) newErrors.businessName = "กรุณากรอกชื่อกิจการ";
    if (!formData.taxId) newErrors.taxId = "กรุณากรอกเลขประจำตัวผู้เสียภาษี";
    if (!formData.address) newErrors.address = "กรุณากรอกที่อยู่";

    if (formData.branchCode && formData.branchCode.length > 0 && formData.branchCode.length !== 5) {
        newErrors.branchCode = 'รหัสสาขาต้องมี 5 หลัก';
    }
    if (formData.taxId && formData.taxId.length !== 13) {
        newErrors.taxId = 'เลขประจำตัวผู้เสียภาษีต้องมี 13 หลัก';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) {
        return;
    }

    setIsLoading(true);
    try {
        const response = await fetch('/api/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData),
        });

        if (response.ok) {
            router.push('/select');
        } else {
            const errorData = await response.json();
            setErrors(prev => ({...prev, form: errorData.message || 'เกิดข้อผิดพลาดในการสร้างธุรกิจ'}));
        }
    } catch  {
        setErrors(prev => ({...prev, form: 'ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้'}));
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 to-green-100 p-4 font-sans">
      <div className="bg-white rounded-2xl shadow-xl max-w-4xl w-full p-12 relative">
        <div className="absolute top-8 right-8">
          <Image
            src="/breco-logo.png"
            alt="BReco Logo"
            width={120}
            height={40}
            style={{ objectFit: 'contain' }}
          />
        </div>
        <h1 className="text-3xl font-semibold text-gray-800 text-center mb-10">
          สร้างกิจการ
        </h1>
        <form onSubmit={handleSubmit} noValidate>
          <div className="grid grid-cols-1 md:grid-cols-6 gap-x-6 gap-y-4">
            <div className="md:col-span-2">
              <label htmlFor="businessType" className="block text-sm font-medium text-gray-700 mb-1">ประเภทธุรกิจ</label>
              <CustomSelect
                name="businessType"
                options={businessTypeOptions}
                value={formData.businessType}
                onChange={handleChange}
                placeholder="เลือกประเภทธุรกิจ"
              />
              {errors.businessType && <p className="text-red-500 text-xs mt-1">{errors.businessType}</p>}
            </div>
            <div className="md:col-span-2">
              <label htmlFor="office" className="block text-sm font-medium text-gray-700 mb-1">สำนักงาน</label>
              <CustomSelect
                name="office"
                options={officeOptions}
                value={formData.office}
                onChange={handleChange}
                placeholder="เลือกสำนักงาน"
              />
               {errors.office && <p className="text-red-500 text-xs mt-1">{errors.office}</p>}
            </div>
            <div className="md:col-span-2">
              <label htmlFor="branchCode" className="block text-sm font-medium text-gray-700 mb-1">รหัสสาขา (ถ้ามี)</label>
              <input id="branchCode" type="text" name="branchCode" value={formData.branchCode} onChange={handleChange} placeholder="5 หลัก" className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-gray-800 placeholder-gray-400" />
              {errors.branchCode && <p className="text-red-500 text-xs mt-1">{errors.branchCode}</p>}
            </div>
            <div className="md:col-span-3">
              <label htmlFor="businessName" className="block text-sm font-medium text-gray-700 mb-1">ชื่อกิจการ</label>
              <input id="businessName" type="text" name="businessName" value={formData.businessName} onChange={handleChange} placeholder="ชื่อบริษัทของคุณ" className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-gray-800 placeholder-gray-400" />
              {errors.businessName && <p className="text-red-500 text-xs mt-1">{errors.businessName}</p>}
            </div>
            <div className="md:col-span-3">
              <label htmlFor="taxId" className="block text-sm font-medium text-gray-700 mb-1">เลขประจำตัวผู้เสียภาษี</label>
              <input id="taxId" type="text" name="taxId" value={formData.taxId} onChange={handleChange} placeholder="13 หลัก" className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-gray-800 placeholder-gray-400" />
              {errors.taxId && <p className="text-red-500 text-xs mt-1">{errors.taxId}</p>}
            </div>
            <div className="md:col-span-3">
              <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1">ที่อยู่</label>
              <textarea id="address" name="address" value={formData.address} onChange={handleChange} placeholder="ที่อยู่บริษัทของคุณ" rows={4} className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-gray-800 placeholder-gray-400"></textarea>
              {errors.address && <p className="text-red-500 text-xs mt-1">{errors.address}</p>}
            </div>
            <div className="md:col-span-3">
              <label htmlFor="contact" className="block text-sm font-medium text-gray-700 mb-1">ข้อมูลติดต่อ (ถ้ามี)</label>
              <textarea id="contact" name="contact" value={formData.contact} onChange={handleChange} placeholder="เช่น เบอร์โทรศัพท์, อีเมล" rows={4} className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-gray-800 placeholder-gray-400"></textarea>
            </div>
          </div>
          <div className="mt-10 flex items-center justify-center relative">
            <button 
              type="button"
              onClick={() => router.back()} 
              className="absolute left-0 flex items-center text-blue-600 hover:text-blue-800 font-medium transition-colors"
            >
              <BackIcon />
              ย้อนกลับ
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="bg-blue-500 text-white font-semibold py-3 px-12 rounded-full hover:bg-blue-600 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-1 disabled:bg-gray-400 disabled:shadow-none disabled:transform-none"
            >
              {isLoading ? 'กำลังสร้าง...' : 'สร้าง'}
            </button>
          </div>
          {errors.form && <p className="text-red-500 text-center mt-4">{errors.form}</p>}
        </form>
      </div>
    </div>
  );
}

