# 📊 BankGravity — ภาพรวมสถานะระบบ (Project Status Overview)

> อัปเดตล่าสุด: 31 มีนาคม 2026

---

## ✅ ฟีเจอร์ที่เสร็จแล้ว (Done)

### 🔐 Authentication & การจัดการผู้ใช้
| ฟีเจอร์ | API | UI | สถานะ |
|---|---|---|---|
| สมัครสมาชิก (Register) | `POST /api/register` | `register/page.tsx` | ✅ เสร็จ |
| เข้าสู่ระบบ (Login) | `POST /api/login` | `login/page.tsx` | ✅ เสร็จ |
| ออกจากระบบ (Logout) | `GET /api/logout` | - | ✅ เสร็จ |
| ลืมรหัสผ่าน / Reset Password | `POST /api/forgot-password`, `POST /api/reset-password` | `forgot-password/`, `reset-password/[token]/` | ✅ เสร็จ |
| ดูโปรไฟล์ตัวเอง | `GET /api/me` | - | ✅ เสร็จ |
| Middleware auth guard | `middleware.ts` | - | ✅ เสร็จ |

### 🏢 ธุรกิจ (Business)
| ฟีเจอร์ | API | UI | สถานะ |
|---|---|---|---|
| สร้างกิจการใหม่ | `POST /api/create` | `create/page.tsx` | ✅ เสร็จ |
| ดูรายการกิจการ | `GET /api/businesses` | `select/page.tsx` | ✅ เสร็จ |
| ดู/แก้ไขข้อมูลกิจการ | `GET /api/businesses/[id]`, `PUT /api/businesses/[id]` | `settings/BusinessSettings.tsx` | ✅ เสร็จ |
| จัดการพนักงาน/สมาชิก | `GET/POST/DELETE /api/businesses/[id]/users` | `settings/UserSettings.tsx` | ✅ เสร็จ |
| อัปโหลดโลโก้กิจการ | `POST /api/upload-logo` | `settings/BusinessSettings.tsx` | ✅ เสร็จ |

### 📄 เอกสาร (Documents)
| ฟีเจอร์ | API | UI | สถานะ |
|---|---|---|---|
| อัปโหลดเอกสาร (PDF/Excel) + OCR | `POST /api/documents` | `settings/DocumentSettings.tsx` | ✅ เสร็จ |
| ดูรายการเอกสาร | `GET /api/documents` | `DocumentsTab.tsx` | ✅ เสร็จ |
| ดาวน์โหลดเอกสาร | `POST /api/documents/download` | `DocumentsTab.tsx` | ✅ เสร็จ |
| ลบเอกสาร | `DELETE /api/documents` | `DocumentsTab.tsx` | ✅ เสร็จ |

### 💰 บัญชีการเงิน (Financial Accounts)
| ฟีเจอร์ | API | UI | สถานะ |
|---|---|---|---|
| ดูบัญชีที่มี | `GET /api/financial-accounts` | `FinancialTab.tsx`, `AccountCard.tsx` | ✅ เสร็จ |
| เพิ่มบัญชีใหม่ | `POST /api/financial-accounts` | `AddAccountModal.tsx` | ✅ เสร็จ |
| แก้ไขข้อมูลบัญชี | `PUT /api/financial-accounts` | `AddAccountModal.tsx` | ✅ เสร็จ |
| ลบบัญชี | `DELETE /api/financial-accounts` | `AddAccountModal.tsx` | ✅ เสร็จ |
| ดูรายการเดินบัญชี (Statement) | `GET /api/financial-transactions` | `AccountStatement.tsx` | ✅ เสร็จ |
| เพิ่ม/ลบ Transaction | `POST/DELETE /api/financial-transactions` | `AccountStatement.tsx` | ✅ เสร็จ |

### 🧾 รายรับ – ใบแจ้งหนี้ & ใบเสร็จ (Income)
| ฟีเจอร์ | API | UI | สถานะ |
|---|---|---|---|
| CRUD ใบแจ้งหนี้ (Invoice) | `GET/POST /api/invoices`, `PUT/DELETE /api/invoices/[id]` | `InvoicePage.tsx` | ✅ เสร็จ |
| CRUD ใบเสร็จรับเงิน (Receipt) | `GET/POST /api/receipts`, `PUT/DELETE /api/receipts/[id]` | `RecieptPage.tsx` | ✅ เสร็จ |
| Overview รายรับ | `GET /api/receipts/overview` | `incom/OverviewPage.tsx` | ✅ เสร็จ |
| CRUD เช็ครับ (Cheque) | `GET/POST /api/cheques`, `PUT/DELETE /api/cheques/[id]` | `incom/ChequePage.tsx` | ✅ เสร็จ |
| Bulk Payment (จ่ายพร้อมกัน) | - | `BulkPaymentModal.tsx` | ✅ เสร็จ |

### 💸 รายจ่าย (Expenses)
| ฟีเจอร์ | API | UI | สถานะ |
|---|---|---|---|
| CRUD รายจ่าย (Expense) | `GET/POST /api/expenses`, `PUT/DELETE /api/expenses/[id]` | `ExpenseListPage.tsx` | ✅ เสร็จ |
| บันทึกการชำระค่าใช้จ่าย | `POST /api/expenses/[id]/payments` | `PaymentModal.tsx` | ✅ เสร็จ |
| Overview รายจ่าย | `GET /api/expenses/overview` | `expenses/OverviewPage.tsx` | ✅ เสร็จ |
| CRUD เช็คจ่าย (Expense Cheque) | `GET/POST /api/expense-cheques`, `PUT/DELETE /api/expense-cheques/[id]` | `expenses/ChequePage.tsx` | ✅ เสร็จ |

### 🔄 กระทบยอด (Reconciliation)
| ฟีเจอร์ | API | UI | สถานะ |
|---|---|---|---|
| ดึงข้อมูลสำหรับกระทบยอด | `GET /api/reconcile` | `BankStatementTable.tsx`, `InternalVoucherTable.tsx` | ✅ เสร็จ |
| บันทึกประวัติกระทบยอด | `GET/POST /api/reconcile-history` | `ReconcileSummaryBar.tsx` | ✅ เสร็จ |
| ดูประวัติกระทบยอดย้อนหลัง | `GET /api/reconcile-history` | `ReconciledHistoryTable.tsx` | ✅ เสร็จ |

### 📊 Dashboard & รายงาน
| ฟีเจอร์ | API | UI | สถานะ |
|---|---|---|---|
| หน้า Dashboard หลัก | `GET /api/dashboard` | `home/DashboardPage.tsx` | ✅ เสร็จ |
| กราฟรายรับ-รายจ่าย | - | `IncomeExpenseChart.tsx` | ✅ เสร็จ |
| Donut chart สถานะกระทบยอด | - | `ReconDonutChart.tsx` | ✅ เสร็จ |

### 📋 Audit Log
| ฟีเจอร์ | API | UI | สถานะ |
|---|---|---|---|
| ดู Audit Log กิจกรรมในระบบ | `GET /api/audit-logs` | `settings/AuditLogSettings.tsx` | ✅ เสร็จ |

### ⚙️ การตั้งค่า (Settings)
| ฟีเจอร์ | UI | สถานะ |
|---|---|---|
| ตั้งค่าข้อมูลกิจการ | `BusinessSettings.tsx` | ✅ เสร็จ |
| ตั้งค่านโยบายบัญชี | `AccountingPolicySettings.tsx` | ✅ เสร็จ |
| จัดการผู้ใช้/สมาชิก | `UserSettings.tsx` | ✅ เสร็จ |
| จัดการเอกสาร | `DocumentSettings.tsx` | ✅ เสร็จ |
| นำเข้า Template | `shared/TemplateImportModal.tsx` | ✅ เสร็จ |

---

## ❌ ฟีเจอร์ที่ยังไม่เสร็จ / ขาดหายไป (Not Done / Missing)

| หมวด | รายละเอียด | หมายเหตุ |
|---|---|---|
| 📊 **รายงาน (Reports)** | `src/app/api/reports/` โฟลเดอร์ว่างเปล่า ไม่มี route ใดๆ | ยังไม่ได้ implement API รายงาน |
| 🔄 **Engine กระทบยอดอัตโนมัติ** | `src/app/lib/reconciliation/` โฟลเดอร์ว่างเปล่า — Logic วิเคราะห์ไฟล์จริง (parser.ts) ยังไม่ได้เขียน | ปัจจุบัน reconcile ทำแบบ manual (user เลือกคู่กันเอง) ไม่มี AI matching |
| 📊 **POST reconcile** | `api/reconcile` มีแค่ `GET` — ไม่มี `POST` บันทึกผลลัพธ์ของ engine | ถ้าจะทำ auto-reconcile ต้องเพิ่ม POST |
| 📧 **Email จริง** | `lib/email.ts` มีอยู่แต่ต้องตรวจสอบว่า SMTP config ครบหรือยัง | ใช้สำหรับ forgot-password |

---

## 🗃️ Database Schema — ตารางที่มีครบแล้ว

| ตาราง | ใช้งานอยู่จริง |
|---|---|
| `User` | ✅ |
| `Business` | ✅ |
| `BusinessMember` | ✅ |
| `Document` | ✅ |
| `FinancialAccount` | ✅ |
| `FinancialTransaction` | ✅ |
| `Invoice` | ✅ |
| `Receipt` | ✅ |
| `Cheque` | ✅ |
| `Expense` | ✅ |
| `ExpenseCheque` | ✅ |
| `ReconcileHistory` | ✅ |
| `ReconciliationReport` | ✅ (schema มี แต่ engine ยังไม่ใช้งาน) |
| `AuditLog` | ✅ |

---

## 🚀 สิ่งที่ควรทำต่อ (Next Steps)

1. **`/api/reports`** — เพิ่ม API สร้างรายงาน (PDF/Excel) เช่น งบกำไรขาดทุน, งบแสดงสถานะ
2. **`lib/reconciliation/parser.ts`** — เพิ่ม Engine วิเคราะห์ไฟล์อัตโนมัติ (ถ้าต้องการ auto-matching)
3. **ทดสอบระบบ Email** — ตรวจสอบ SMTP credentials ใน `.env` ว่าส่งจริงได้หรือยัง
4. **ทดสอบ End-to-End** — ทดลองการใช้งานจริงครบทุก flow ก่อน deploy production
