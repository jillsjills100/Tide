import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Calculator, Printer, Save } from 'lucide-react';
import {
  HAZARDOUS_BUSINESS_GROUPS,
  LICENSE_CATEGORY_META,
  calculateRecommendedFee,
  formatThaiDateFull,
} from '../data/regulations.ts';
import type {
  ApplicantType,
  LicenseCategory,
  LicenseRecord,
  OrganizationSettings,
} from '../types/license.ts';
import { calculateLicenseExpiryDate, getLocalTodayIso } from '../utils/expiryAlert.ts';

interface LicenseFormViewProps {
  editingLicense: LicenseRecord | null;
  settings: OrganizationSettings;
  existingCount: number;
  onCancel: () => void;
  onSave: (payload: Partial<LicenseRecord>, openPrintAfterSave: boolean) => Promise<void>;
}

export const LicenseFormView: React.FC<LicenseFormViewProps> = ({
  editingLicense,
  settings,
  existingCount,
  onCancel,
  onSave,
}) => {
  const todayIso = getLocalTodayIso();
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [category, setCategory] = useState<LicenseCategory>(
    editingLicense?.category || 'food_storage_license'
  );
  const [licenseNumber, setLicenseNumber] = useState<string>(
    editingLicense?.licenseNumber || ''
  );
  const [bookNumber, setBookNumber] = useState<string>(
    editingLicense?.bookNumber || `01/${settings.currentBuddhistYear}`
  );
  const [applicantType, setApplicantType] = useState<ApplicantType>(
    editingLicense?.applicantType || 'individual'
  );
  const [applicantName, setApplicantName] = useState<string>(
    editingLicense?.applicantName || ''
  );
  const [nationalId, setNationalId] = useState<string>(
    editingLicense?.nationalId || ''
  );
  const [age, setAge] = useState<string>(
    editingLicense?.age ? String(editingLicense.age) : ''
  );
  const [nationality, setNationality] = useState<string>(
    editingLicense?.nationality || 'ไทย'
  );
  const [applicantAddress, setApplicantAddress] = useState<string>(
    editingLicense?.applicantAddress || ''
  );
  const [phone, setPhone] = useState<string>(editingLicense?.phone || '');
  const [businessName, setBusinessName] = useState<string>(
    editingLicense?.businessName || ''
  );
  const [businessAddress, setBusinessAddress] = useState<string>(
    editingLicense?.businessAddress || ''
  );
  const [hazardousGroupId, setHazardousGroupId] = useState<string>(
    editingLicense?.hazardousGroupId || '7'
  );
  const [subActivity, setSubActivity] = useState<string>(
    editingLicense?.subActivity || ''
  );
  const [areaSqm, setAreaSqm] = useState<number>(editingLicense?.areaSqm ?? 250);
  const [horsepower, setHorsepower] = useState<number>(editingLicense?.horsepower ?? 0);
  const [workerCount, setWorkerCount] = useState<number>(editingLicense?.workerCount ?? 5);
  const [feeAmount, setFeeAmount] = useState<number>(editingLicense?.feeAmount ?? 2000);
  const [receiptNumber, setReceiptNumber] = useState<string>(
    editingLicense?.receiptNumber || ''
  );
  const [issueDate, setIssueDate] = useState<string>(
    editingLicense?.issueDate || todayIso
  );
  const [expiryDate, setExpiryDate] = useState<string>(
    editingLicense?.expiryDate || calculateLicenseExpiryDate(todayIso, 1)
  );
  const [status, setStatus] = useState<LicenseRecord['status']>(
    editingLicense?.status || 'active'
  );
  const [officerNotes, setOfficerNotes] = useState<string>(
    editingLicense?.officerNotes || ''
  );

  // Auto-generate license number for new record when category changes
  useEffect(() => {
    if (editingLicense) return;
    const prefix = LICENSE_CATEGORY_META[category].defaultPrefix;
    const running = String(existingCount + 1).padStart(3, '0');
    setLicenseNumber(`${prefix} ${running}/${settings.currentBuddhistYear}`);
  }, [category, editingLicense, existingCount, settings.currentBuddhistYear]);

  // Auto-update expiry date when issueDate changes for new record
  const handleIssueDateChange = (newIssue: string) => {
    setIssueDate(newIssue);
    if (!editingLicense) {
      setExpiryDate(calculateLicenseExpiryDate(newIssue, 1));
    }
  };

  const recommendedFee = useMemo(
    () =>
      calculateRecommendedFee({
        category,
        areaSqm,
        horsepower,
        workerCount,
        hazardousGroupId: category === 'hazardous_business' ? hazardousGroupId : undefined,
      }),
    [category, areaSqm, horsepower, workerCount, hazardousGroupId]
  );

  const selectedHazardousGroup = useMemo(
    () => HAZARDOUS_BUSINESS_GROUPS.find((g) => g.id === hazardousGroupId),
    [hazardousGroupId]
  );

  const handleApplyRecommendedFee = () => {
    setFeeAmount(recommendedFee.fee);
  };

  const handleSubmit = async (openPrintAfterSave: boolean) => {
    if (!applicantName.trim() || !businessName.trim() || !licenseNumber.trim()) {
      setErrorMsg('กรุณากรอกเลขที่ใบอนุญาต ชื่อผู้ประกอบการ และชื่อสถานประกอบการให้ครบถ้วน');
      return;
    }
    setErrorMsg('');
    setSaving(true);
    try {
      await onSave(
        {
          category,
          formCode: LICENSE_CATEGORY_META[category].formCode,
          licenseNumber,
          bookNumber,
          applicantType,
          applicantName,
          nationalId,
          age: age ? Number(age) : undefined,
          nationality,
          applicantAddress,
          phone,
          businessName,
          businessAddress,
          hazardousGroupId: category === 'hazardous_business' ? hazardousGroupId : undefined,
          subActivity:
            subActivity.trim() ||
            (category === 'hazardous_business' && selectedHazardousGroup
              ? selectedHazardousGroup.title
              : LICENSE_CATEGORY_META[category].shortLabel),
          areaSqm,
          horsepower,
          workerCount,
          feeAmount,
          receiptNumber,
          issueDate,
          expiryDate,
          status,
          officerNotes,
        },
        openPrintAfterSave
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการบันทึกข้อมูล');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>กลับสู่ทะเบียนคุมใบอนุญาต</span>
        </button>
        <div className="text-xs text-slate-500">
          {editingLicense ? `กำลังแก้ไข: ${editingLicense.licenseNumber}` : 'คำขอออกใบอนุญาตฉบับใหม่'}
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
        {/* Section 1: Category */}
        <div className="p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              1. ประเภทใบอนุญาตตาม พ.ร.บ. การสาธารณสุข พ.ศ. 2535
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              สถานที่จำหน่าย/สะสมอาหาร พื้นที่เกิน 200 ตร.ม. ออกเป็นใบอนุญาต (สอ.2) · พื้นที่ไม่เกิน 200 ตร.ม. ออกเป็นหนังสือรับรองการแจ้ง (สอ.4) · กิจการอันตรายฯ ออกเป็นใบอนุญาต (อภ.2)
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(Object.keys(LICENSE_CATEGORY_META) as LicenseCategory[]).map((catKey) => {
              const meta = LICENSE_CATEGORY_META[catKey];
              const active = category === catKey;
              return (
                <button
                  key={catKey}
                  type="button"
                  onClick={() => {
                    setCategory(catKey);
                    if (!editingLicense) {
                      if (catKey === 'food_notification' && areaSqm > 200) setAreaSqm(120);
                      if (
                        (catKey === 'food_storage_license' || catKey === 'food_selling_license') &&
                        areaSqm <= 200
                      ) {
                        setAreaSqm(250);
                      }
                      const calc = calculateRecommendedFee({
                        category: catKey,
                        areaSqm:
                          catKey === 'food_notification' && areaSqm > 200
                            ? 120
                            : (catKey === 'food_storage_license' || catKey === 'food_selling_license') &&
                                areaSqm <= 200
                              ? 250
                              : areaSqm,
                        horsepower,
                        workerCount,
                        hazardousGroupId: catKey === 'hazardous_business' ? hazardousGroupId : undefined,
                      });
                      setFeeAmount(calc.fee);
                    }
                  }}
                  className={`p-3.5 rounded-lg border text-left transition-colors ${
                    active
                      ? 'border-teal-700 bg-teal-50/60'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">{meta.shortLabel}</span>
                    <span className="text-xs font-mono-num text-teal-800 font-medium">
                      แบบ {meta.formCode}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-500">{meta.legalSection}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 2: Applicant Info */}
        <div className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">
              2. ข้อมูลผู้ขอรับใบอนุญาต / ผู้ประกอบการ
            </h2>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
              <button
                type="button"
                onClick={() => setApplicantType('individual')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  applicantType === 'individual' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                บุคคลธรรมดา
              </button>
              <button
                type="button"
                onClick={() => setApplicantType('juristic')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  applicantType === 'juristic' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                นิติบุคคล (บริษัท/หจก.)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-6">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ชื่อ-สกุล / ชื่อนิติบุคคล *
              </label>
              <input
                type="text"
                value={applicantName}
                onChange={(e) => setApplicantName(e.target.value)}
                placeholder={
                  applicantType === 'individual'
                    ? 'เช่น นายสมชาย ใจดี'
                    : 'เช่น บริษัท ตัวอย่าง จำกัด (โดย นายสมชาย ใจดี)'
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                เลขบัตรประชาชน / ทะเบียนนิติบุคคล
              </label>
              <input
                type="text"
                value={nationalId}
                onChange={(e) => setNationalId(e.target.value)}
                placeholder="13 หลัก"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:border-teal-700"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                เบอร์โทรศัพท์ติดต่อ
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="08x-xxx-xxxx"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:border-teal-700"
              />
            </div>

            {applicantType === 'individual' && (
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">อายุ (ปี)</label>
                <input
                  type="number"
                  min={18}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:border-teal-700"
                />
              </div>
            )}

            <div className={applicantType === 'individual' ? 'md:col-span-2' : 'md:col-span-3'}>
              <label className="block text-xs font-medium text-slate-700 mb-1">สัญชาติ</label>
              <input
                type="text"
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
              />
            </div>

            <div className={applicantType === 'individual' ? 'md:col-span-8' : 'md:col-span-9'}>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ที่อยู่ตามทะเบียนบ้าน / สำนักงานใหญ่
              </label>
              <input
                type="text"
                value={applicantAddress}
                onChange={(e) => setApplicantAddress(e.target.value)}
                placeholder="บ้านเลขที่ หมู่ ซอย ถนน ตำบล/แขวง อำเภอ/เขต จังหวัด"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Establishment Info */}
        <div className="p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            3. ข้อมูลสถานประกอบการและลักษณะกิจการ
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-6">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ชื่อสถานประกอบการ / ชื่อร้าน *
              </label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="เช่น ร้านอาหารครัวไทย / อู่ซ่อมรถรุ่งเรือง"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
              />
            </div>

            <div className="md:col-span-6">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ที่ตั้งสถานประกอบการ
              </label>
              <input
                type="text"
                value={businessAddress}
                onChange={(e) => setBusinessAddress(e.target.value)}
                placeholder="เลขที่ตั้งสถานประกอบการ ถนน ตำบล อำเภอ จังหวัด"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
              />
            </div>

            {category === 'hazardous_business' && (
              <div className="md:col-span-6">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  กลุ่มกิจการที่เป็นอันตรายต่อสุขภาพ (13 กลุ่มตามประกาศ สธ.)
                </label>
                <select
                  value={hazardousGroupId}
                  onChange={(e) => setHazardousGroupId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-teal-700"
                >
                  {HAZARDOUS_BUSINESS_GROUPS.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.code}: {g.title}
                    </option>
                  ))}
                </select>
                {selectedHazardousGroup && (
                  <p className="mt-1 text-xs text-slate-500">
                    ตัวอย่าง: {selectedHazardousGroup.examples.join(', ')}
                  </p>
                )}
              </div>
            )}

            <div className={category === 'hazardous_business' ? 'md:col-span-6' : 'md:col-span-12'}>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                รายละเอียดลักษณะกิจการ (สำหรับพิมพ์ลงในใบอนุญาต)
              </label>
              <input
                type="text"
                value={subActivity}
                onChange={(e) => setSubActivity(e.target.value)}
                placeholder="เช่น สถานที่สะสมอาหารสดและอาหารแห้ง / อู่ซ่อมรถยนต์และเปลี่ยนถ่ายน้ำมันเครื่อง"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                พื้นที่ประกอบการ (ตารางเมตร)
              </label>
              <input
                type="number"
                min={0}
                value={areaSqm}
                onChange={(e) => setAreaSqm(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:border-teal-700"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                กำลังเครื่องจักรรวม (แรงม้า)
              </label>
              <input
                type="number"
                min={0}
                value={horsepower}
                onChange={(e) => setHorsepower(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:border-teal-700"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                จำนวนผู้ปฏิบัติงาน (คน)
              </label>
              <input
                type="number"
                min={1}
                value={workerCount}
                onChange={(e) => setWorkerCount(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:border-teal-700"
              />
            </div>
          </div>
        </div>

        {/* Section 4: License Number, Dates & Fees */}
        <div className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">
              4. ข้อมูลเลขที่ใบอนุญาต ระยะเวลา และค่าธรรมเนียม
            </h2>
            <button
              type="button"
              onClick={handleApplyRecommendedFee}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded-lg transition-colors w-fit"
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>ใช้ค่าธรรมเนียมแนะนำ ({recommendedFee.fee.toLocaleString()} บ.)</span>
            </button>
          </div>

          <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2">
            เกณฑ์คำนวณแนะนำ: {recommendedFee.breakdown}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                เลขที่ใบอนุญาต *
              </label>
              <input
                type="text"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:border-teal-700"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-700 mb-1">เล่มที่</label>
              <input
                type="text"
                value={bookNumber}
                onChange={(e) => setBookNumber(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:border-teal-700"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ค่าธรรมเนียม (บาท)
              </label>
              <input
                type="number"
                min={0}
                value={feeAmount}
                onChange={(e) => setFeeAmount(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:border-teal-700"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                เลขที่ใบเสร็จรับเงิน
              </label>
              <input
                type="text"
                value={receiptNumber}
                onChange={(e) => setReceiptNumber(e.target.value)}
                placeholder="เช่น 6911-00210"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:border-teal-700"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ออกให้ ณ วันที่ (ค.ศ. / แสดงเป็น {formatThaiDateFull(issueDate)})
              </label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => handleIssueDateChange(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:border-teal-700"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ใช้ได้จนถึงวันที่ ({formatThaiDateFull(expiryDate)})
              </label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:border-teal-700"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-slate-700 mb-1">สถานะเริ่มต้น</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as LicenseRecord['status'])}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-teal-700"
              >
                <option value="active">ออกใบอนุญาตแล้ว (มีผลบังคับใช้)</option>
                <option value="pending_inspection">รอตรวจประเมินสุขลักษณะ</option>
                <option value="revoked">พักใช้ / เพิกถอน</option>
              </select>
            </div>

            <div className="md:col-span-12">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                หมายเหตุ / เงื่อนไขเพิ่มเติมของเจ้าพนักงาน
              </label>
              <textarea
                rows={2}
                value={officerNotes}
                onChange={(e) => setOfficerNotes(e.target.value)}
                placeholder="ระบุเงื่อนไขเฉพาะหรือผลการพิจารณาเพิ่มเติม (ถ้ามี)"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
              />
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="px-6 py-4 bg-slate-50 flex flex-wrap items-center justify-end gap-3 rounded-b-xl">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit(false)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-teal-800 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded-lg transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'กำลังบันทึก...' : 'บันทึกเข้าทะเบียน'}</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors disabled:opacity-50"
          >
            <Printer className="w-4 h-4" />
            <span>บันทึกและดูแบบพิมพ์ A4</span>
          </button>
        </div>
      </div>
    </div>
  );
};
