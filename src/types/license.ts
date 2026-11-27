export type LicenseCategory =
  | 'food_storage_license' // ใบอนุญาตจัดตั้งสถานที่สะสมอาหาร (> 200 ตร.ม.) แบบ สอ.2
  | 'food_selling_license' // ใบอนุญาตจัดตั้งสถานที่จำหน่ายอาหาร (> 200 ตร.ม.) แบบ สอ.2
  | 'food_notification' // หนังสือรับรองการแจ้งสถานที่จำหน่าย/สะสมอาหาร (<= 200 ตร.ม.) แบบ สอ.4
  | 'hazardous_business'; // ใบอนุญาตประกอบกิจการที่เป็นอันตรายต่อสุขภาพ แบบ อภ.2

export type LicenseFormCode = 'สอ.2' | 'สอ.4' | 'อภ.2';

export type LicenseStatus =
  | 'active' // มีผลบังคับใช้
  | 'expiring_soon' // ใกล้หมดอายุ (ภายใน 30 วัน)
  | 'expired' // หมดอายุ / รอต่ออายุ
  | 'pending_inspection' // รอตรวจประเมินสุขลักษณะ
  | 'revoked'; // พักใช้ / เพิกถอน

export type ApplicantType = 'individual' | 'juristic';

export interface RenewalRecord {
  id: string;
  renewedAt: string; // YYYY-MM-DD
  previousExpiryDate: string;
  newExpiryDate: string;
  feeAmount: number;
  receiptNumber: string;
  officerName: string;
  note?: string;
}

export interface InspectionCriterionResult {
  criterionId: string;
  label: string;
  passed: boolean;
  remark?: string;
}

export interface InspectionRecord {
  id: string;
  inspectionDate: string; // YYYY-MM-DD
  inspectorName: string;
  inspectorPosition: string;
  totalScore: number;
  maxScore: number;
  passed: boolean;
  items: InspectionCriterionResult[];
  notes: string;
  correctiveActionDeadline?: string;
}

export interface LicenseRecord {
  id: string;
  category: LicenseCategory;
  formCode: LicenseFormCode;
  licenseNumber: string; // e.g., "อภ. 001/2569"
  bookNumber: string; // เล่มที่ e.g., "01/2569"
  applicantType: ApplicantType;
  applicantName: string; // ชื่อ-สกุล หรือ ชื่อนิติบุคคล
  nationalId: string; // เลขบัตรประชาชน 13 หลัก หรือ เลขทะเบียนนิติบุคคล
  age?: number;
  nationality: string;
  applicantAddress: string;
  phone: string;
  businessName: string; // ชื่อสถานประกอบการ
  businessAddress: string; // ที่ตั้งสถานประกอบการ
  hazardousGroupId?: string; // 1..13 สำหรับกิจการที่เป็นอันตรายฯ
  subActivity: string; // ประเภทกิจการย่อย / ลักษณะการประกอบกิจการ
  areaSqm: number; // พื้นที่ประกอบการ (ตร.ม.)
  horsepower: number; // กำลังเครื่องจักร (แรงม้า)
  workerCount: number; // จำนวนผู้ปฏิบัติงาน (คน)
  feeAmount: number; // ค่าธรรมเนียม (บาท)
  receiptNumber: string; // เลขที่ใบเสร็จรับเงิน
  issueDate: string; // YYYY-MM-DD
  expiryDate: string; // YYYY-MM-DD
  status: LicenseStatus;
  officerNotes?: string;
  renewalHistory: RenewalRecord[];
  inspectionHistory: InspectionRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationSettings {
  orgName: string; // เช่น เทศบาลเมืองสุรินทร์
  orgType: 'เทศบาล' | 'องค์การบริหารส่วนตำบล' | 'กรุงเทพมหานคร' | 'เมืองพัทยา';
  district: string;
  province: string;
  address: string;
  phone: string;
  localOrdinanceFood: string;
  localOrdinanceHazardous: string;
  signatoryName: string;
  signatoryTitle: string;
  currentBuddhistYear: number;
}

export interface HazardousGroupDef {
  id: string;
  code: string;
  title: string;
  description: string;
  examples: string[];
  baseFeePerTier: number;
}

export interface InspectionCriterionDef {
  id: string;
  category: string;
  label: string;
  weight: number;
}
