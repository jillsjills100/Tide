import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  FileText,
  History,
  MailWarning,
  Printer,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  HAZARDOUS_BUSINESS_GROUPS,
  LICENSE_CATEGORY_META,
  formatThaiDateFull,
  formatThaiDateShort,
  toThaiDigits,
} from '../data/regulations.ts';
import type { LicenseRecord, OrganizationSettings } from '../types/license.ts';
import { calculateRemainingDays, getLocalTodayIso } from '../utils/expiryAlert.ts';
import { OfficialSealSvg } from './OfficialSealSvg.tsx';

interface LicensePrintModalProps {
  license: LicenseRecord;
  settings: OrganizationSettings;
  initialTab?: 'print' | 'renew' | 'history' | 'notice';
  onClose: () => void;
  onRenewSubmit: (
    licenseId: string,
    payload: {
      feeAmount: number;
      receiptNumber: string;
      officerName: string;
      note: string;
      renewedAt: string;
    }
  ) => Promise<void>;
}

export const LicensePrintModal: React.FC<LicensePrintModalProps> = ({
  license,
  settings,
  initialTab = 'print',
  onClose,
  onRenewSubmit,
}) => {
  const [activeTab, setActiveTab] = useState<'print' | 'notice' | 'renew' | 'history'>(initialTab);
  const [useThaiDigits, setUseThaiDigits] = useState(true);

  // Renewal form state
  const [renewFee, setRenewFee] = useState<number>(license.feeAmount);
  const [renewReceipt, setRenewReceipt] = useState<string>('');
  const [renewOfficer, setRenewOfficer] = useState<string>('เจ้าพนักงานสาธารณสุข');
  const [renewDate, setRenewDate] = useState<string>(getLocalTodayIso());
  const [renewNote, setRenewNote] = useState<string>('ต่ออายุใบอนุญาตประจำปี');
  const [renewSaving, setRenewSaving] = useState(false);

  const catMeta = LICENSE_CATEGORY_META[license.category];
  const hazGroup = license.hazardousGroupId
    ? HAZARDOUS_BUSINESS_GROUPS.find((g) => g.id === license.hazardousGroupId)
    : undefined;
  const remainingDays = calculateRemainingDays(license.expiryDate);

  const fmt = (val: string | number) => (useThaiDigits ? toThaiDigits(val) : String(val));

  const handlePrint = () => {
    window.print();
  };

  const handleConfirmRenew = async (e: React.FormEvent) => {
    e.preventDefault();
    setRenewSaving(true);
    try {
      await onRenewSubmit(license.id, {
        feeAmount: renewFee,
        receiptNumber: renewReceipt || `RN-${Date.now().toString().slice(-5)}`,
        officerName: renewOfficer,
        note: renewNote,
        renewedAt: renewDate,
      });
      setActiveTab('print');
    } finally {
      setRenewSaving(false);
    }
  };

  const ordinanceText =
    license.category === 'hazardous_business'
      ? settings.localOrdinanceHazardous
      : settings.localOrdinanceFood;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 overflow-y-auto flex justify-center p-0 sm:p-6 print-only-container">
      <div className="bg-white w-full max-w-5xl sm:rounded-xl shadow-xl overflow-hidden flex flex-col max-h-none sm:max-h-[94vh] print-only-container">
        {/* Modal Header (Hidden on Print) */}
        <div className="no-print px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 bg-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono-num text-sm font-semibold text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-1 rounded">
              แบบ {license.formCode}
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-slate-900 truncate">
                {license.businessName}
              </h2>
              <div className="text-xs text-slate-500 font-mono-num">
                เลขที่ {license.licenseNumber} · สิ้นอายุ {formatThaiDateShort(license.expiryDate)}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Tab Bar (Hidden on Print) */}
        <div className="no-print px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('print')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                activeTab === 'print' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>แบบพิมพ์ใบอนุญาต (A4)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('notice')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                activeTab === 'notice' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <MailWarning className="w-3.5 h-3.5" />
              <span>หนังสือแจ้งเตือนต่ออายุ</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('renew')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                activeTab === 'renew' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>ต่ออายุใบอนุญาต (+1 ปี)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                activeTab === 'history' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>
                ประวัติ ({license.renewalHistory.length + license.inspectionHistory.length})
              </span>
            </button>
          </div>

          {(activeTab === 'print' || activeTab === 'notice') && (
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={useThaiDigits}
                  onChange={(e) => setUseThaiDigits(e.target.checked)}
                  className="rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                />
                <span>แสดงตัวเลขไทย (๑, ๒, ๓)</span>
              </label>
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium transition-colors"
              >
                <Printer className="w-4 h-4" />
                <span>สั่งพิมพ์ / บันทึก PDF</span>
              </button>
            </div>
          )}
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto bg-slate-100 p-4 sm:p-8 print-only-container">
          {activeTab === 'print' && (
            <div className="a4-sheet bg-white mx-auto w-full max-w-[794px] border border-slate-300 shadow-sm p-8 sm:p-12 font-doc text-slate-950">
              {/* Top Header Row: Form Code & Book/Number */}
              <div className="flex items-start justify-between text-sm mb-2">
                <div>
                  <div>เล่มที่ {fmt(license.bookNumber)}</div>
                  <div>เลขที่ {fmt(license.licenseNumber)}</div>
                </div>
                <div className="text-right font-semibold">แบบ {license.formCode}</div>
              </div>

              {/* Emblem & Document Title */}
              <div className="text-center mt-2 mb-6">
                <div className="flex justify-center mb-3">
                  <OfficialSealSvg className="w-16 h-16" variant="monochrome" />
                </div>
                <h3 className="text-xl font-bold tracking-tight">{catMeta.documentTitle}</h3>
                <div className="text-sm font-semibold mt-1">{settings.orgName}</div>
                <div className="text-xs text-slate-700 mt-0.5">
                  อำเภอ{settings.district} จังหวัด{settings.province}
                </div>
              </div>

              {/* Official Body Paragraphs */}
              <div className="space-y-3.5 text-[15px] leading-relaxed">
                <p className="indent-8">
                  อาศัยอำนาจตามความใน{fmt(catMeta.legalSection)} และ{fmt(ordinanceText)}{' '}
                  เจ้าพนักงานท้องถิ่นออก{license.category === 'food_notification' ? 'หนังสือรับรองการแจ้ง' : 'ใบอนุญาต'}ฉบับนี้ให้ไว้แก่
                </p>

                <div className="grid grid-cols-12 gap-y-2 pl-2">
                  <div className="col-span-12">
                    <span className="font-semibold">
                      {license.applicantType === 'juristic' ? 'ชื่อผู้ประกอบการ / นิติบุคคล: ' : 'ชื่อ-สกุล: '}
                    </span>
                    <span className="border-b border-dotted border-slate-400 px-1">
                      {fmt(license.applicantName)}
                    </span>
                  </div>

                  <div className="col-span-12 sm:col-span-6">
                    <span className="font-semibold">เลขประจำตัวประชาชน / นิติบุคคล: </span>
                    <span className="border-b border-dotted border-slate-400 px-1">
                      {fmt(license.nationalId)}
                    </span>
                  </div>

                  <div className="col-span-6 sm:col-span-3">
                    <span className="font-semibold">สัญชาติ: </span>
                    <span className="border-b border-dotted border-slate-400 px-1">
                      {license.nationality}
                    </span>
                  </div>

                  {license.age && (
                    <div className="col-span-6 sm:col-span-3">
                      <span className="font-semibold">อายุ: </span>
                      <span className="border-b border-dotted border-slate-400 px-1">
                        {fmt(license.age)} ปี
                      </span>
                    </div>
                  )}

                  <div className="col-span-12">
                    <span className="font-semibold">อยู่บ้านเลขที่ / สำนักงานตั้งอยู่ ณ: </span>
                    <span className="border-b border-dotted border-slate-400 px-1">
                      {fmt(license.applicantAddress)}
                    </span>
                  </div>

                  <div className="col-span-12">
                    <span className="font-semibold">โทรศัพท์: </span>
                    <span className="border-b border-dotted border-slate-400 px-1">
                      {fmt(license.phone)}
                    </span>
                  </div>
                </div>

                <div className="pt-2 space-y-2 pl-2">
                  <div>
                    <span className="font-semibold">
                      เพื่อ{license.category === 'hazardous_business' ? 'ประกอบกิจการที่เป็นอันตรายต่อสุขภาพ ประเภท' : 'จัดตั้งสถานประกอบการ ประเภท'}:{' '}
                    </span>
                    <span className="border-b border-dotted border-slate-400 px-1">
                      {hazGroup ? `${fmt(hazGroup.code)} ` : ''}
                      {fmt(license.subActivity)}
                    </span>
                  </div>

                  <div>
                    <span className="font-semibold">โดยใช้ชื่อสถานประกอบการว่า: </span>
                    <span className="border-b border-dotted border-slate-400 px-1 font-semibold">
                      {fmt(license.businessName)}
                    </span>
                  </div>

                  <div>
                    <span className="font-semibold">ตั้งอยู่ ณ เลขที่: </span>
                    <span className="border-b border-dotted border-slate-400 px-1">
                      {fmt(license.businessAddress)}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-x-6 gap-y-1">
                    <div>
                      <span className="font-semibold">พื้นที่ประกอบการ: </span>
                      <span>{fmt(license.areaSqm.toLocaleString())} ตารางเมตร</span>
                    </div>
                    <div>
                      <span className="font-semibold">กำลังเครื่องจักร: </span>
                      <span>{fmt(license.horsepower)} แรงม้า</span>
                    </div>
                    <div>
                      <span className="font-semibold">จำนวนผู้ปฏิบัติงาน: </span>
                      <span>{fmt(license.workerCount)} คน</span>
                    </div>
                  </div>
                </div>

                <p className="indent-8 pt-2">
                  ผู้ได้รับ{license.category === 'food_notification' ? 'หนังสือรับรองการแจ้ง' : 'ใบอนุญาต'}ได้ชำระค่าธรรมเนียมฉบับละ{' '}
                  <span className="font-semibold">{fmt(license.feeAmount.toLocaleString())}</span> บาท
                  ตามใบเสร็จรับเงินเลขที่{' '}
                  <span className="font-semibold">{fmt(license.receiptNumber || '-')}</span>{' '}
                  โดยต้องปฏิบัติตามหลักเกณฑ์ วิธีการ และเงื่อนไขที่กำหนดในข้อบัญญัติท้องถิ่นและกฎกระทรวงอย่างเคร่งครัด
                </p>

                <div className="pt-1">
                  <div>
                    <span className="font-semibold">ออกให้ ณ วันที่: </span>
                    <span>{formatThaiDateFull(license.issueDate, useThaiDigits)}</span>
                  </div>
                  <div>
                    <span className="font-semibold">ใบอนุญาตฉบับนี้ใช้ได้จนถึงวันที่: </span>
                    <span className="font-semibold">
                      {formatThaiDateFull(license.expiryDate, useThaiDigits)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Signature Block */}
              <div className="mt-10 flex justify-end">
                <div className="w-72 text-center space-y-1 text-[15px]">
                  <div className="pt-8 pb-2 text-slate-500">
                    (ลงชื่อ) ..................................................
                  </div>
                  <div className="font-semibold">({settings.signatoryName})</div>
                  <div>{settings.signatoryTitle}</div>
                  <div className="text-xs text-slate-600 pt-1">เจ้าพนักงานท้องถิ่น</div>
                </div>
              </div>

              {/* Conditions Footer */}
              <div className="mt-10 pt-4 border-t border-slate-300 text-xs text-slate-700 space-y-1">
                <div className="font-semibold">คำเตือนและเงื่อนไขแนบท้าย:</div>
                <div>
                  {fmt('1.')} ให้แสดงใบอนุญาตหรือหนังสือรับรองการแจ้งนี้ไว้ในที่เปิดเผยและเห็นได้ง่าย ณ สถานประกอบการตลอดเวลา
                </div>
                <div>
                  {fmt('2.')} ประสงค์จะขอต่ออายุใบอนุญาต ให้ยื่นคำขอต่อเจ้าพนักงานท้องถิ่นก่อนใบอนุญาตสิ้นอายุไม่น้อยกว่า {fmt(30)} วัน (มาตรา {fmt(55)})
                </div>
                <div>
                  {fmt('3.')} หากฝ่าฝืนหรือไม่ปฏิบัติตามหลักเกณฑ์สุขลักษณะ เจ้าพนักงานท้องถิ่นมีอำนาจสั่งพักใช้หรือเพิกถอนใบอนุญาตได้
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notice' && (
            <div className="a4-sheet bg-white mx-auto w-full max-w-[794px] border border-slate-300 shadow-sm p-8 sm:p-12 font-doc text-slate-950">
              <div className="flex items-start justify-between text-sm mb-4">
                <div>ที่ {fmt(settings.province === 'นนทบุรี' ? 'นบ' : 'อบท')}/{fmt(license.licenseNumber)}</div>
                <div className="text-right">
                  <div>{settings.orgName}</div>
                  <div className="text-xs text-slate-600">{fmt(settings.address)}</div>
                </div>
              </div>

              <div className="flex justify-center my-4">
                <OfficialSealSvg className="w-14 h-14" variant="monochrome" />
              </div>

              <div className="text-right text-sm mb-6">
                วันที่ {formatThaiDateFull(getLocalTodayIso(), useThaiDigits)}
              </div>

              <div className="space-y-4 text-[15px] leading-relaxed">
                <div>
                  <span className="font-semibold">เรื่อง </span>
                  {remainingDays < 0
                    ? 'แจ้งเตือนใบอนุญาตสิ้นอายุและขอให้ยื่นคำขอต่ออายุใบอนุญาตตามกฎหมาย'
                    : `แจ้งเตือนการยื่นคำขอต่ออายุใบอนุญาตล่วงหน้าก่อนวันสิ้นอายุ (${fmt(Math.max(0, remainingDays))} วัน)`}
                </div>
                <div>
                  <span className="font-semibold">เรียน </span>
                  {fmt(license.applicantName)} (ผู้ประกอบกิจการ {fmt(license.businessName)})
                </div>
                <div>
                  <span className="font-semibold">อ้างถึง </span>
                  {catMeta.documentTitle} เลขที่ {fmt(license.licenseNumber)} (แบบ {license.formCode})
                </div>

                <p className="indent-8">
                  ตามที่ท่านได้รับ{license.category === 'food_notification' ? 'หนังสือรับรองการแจ้ง' : 'ใบอนุญาต'}{' '}
                  ประเภท {fmt(catMeta.shortLabel)} สำหรับสถานประกอบการชื่อ{' '}
                  <span className="font-semibold">{fmt(license.businessName)}</span> ตั้งอยู่ ณ{' '}
                  {fmt(license.businessAddress)} โดยใบอนุญาตฉบับดังกล่าวจะสิ้นอายุในวันที่{' '}
                  <span className="font-semibold">{formatThaiDateFull(license.expiryDate, useThaiDigits)}</span>{' '}
                  {remainingDays < 0
                    ? `(ซึ่งเกินกำหนดมาแล้ว ${fmt(Math.abs(remainingDays))} วัน)`
                    : `(คงเหลือระยะเวลาอีก ${fmt(remainingDays)} วัน)`}{' '}
                  นั้น
                </p>

                <p className="indent-8">
                  อาศัยความตามมาตรา {fmt(55)} แห่งพระราชบัญญัติการสาธารณสุข พ.ศ. {fmt(2535)} และที่แก้ไขเพิ่มเติม
                  ผู้ได้รับใบอนุญาตที่ประสงค์จะประกอบกิจการต่อไปจะต้องยื่นคำขอต่ออายุใบอนุญาตก่อนใบอนุญาตสิ้นอายุ
                  ดังนั้น {settings.orgName} จึงขอแจ้งให้ท่านนำหลักฐานใบอนุญาตฉบับเดิม สำเนาบัตรประชาชน/หนังสือรับรองนิติบุคคล
                  และชำระค่าธรรมเนียมจำนวน {fmt(license.feeAmount.toLocaleString())} บาท มาดำเนินการยื่นคำขอต่ออายุ ณ กองสาธารณสุขและสิ่งแวดล้อม{' '}
                  {settings.orgName} ภายในกำหนดเวลา
                </p>

                <p className="indent-8">
                  ทั้งนี้ หากพ้นกำหนดวันสิ้นอายุแล้วยังมิได้ยื่นขอต่ออายุ จะต้องชำระค่าปรับเพิ่มขึ้นอีกร้อยละ {fmt(20)} ของจำนวนค่าธรรมเนียมที่ค้างชำระ
                  และหากยังประกอบกิจการโดยไม่มีใบอนุญาตอาจมีความผิดตามกฎหมาย
                </p>

                <p className="indent-8">จึงเรียนมาเพื่อโปรดดำเนินการต่อไป</p>
              </div>

              <div className="mt-12 flex justify-end">
                <div className="w-72 text-center space-y-1 text-[15px]">
                  <div className="mb-4">ขอแสดงความนับถือ</div>
                  <div className="pt-8 pb-2 text-slate-500">
                    (ลงชื่อ) ..................................................
                  </div>
                  <div className="font-semibold">({settings.signatoryName})</div>
                  <div>{settings.signatoryTitle}</div>
                </div>
              </div>

              <div className="mt-12 pt-4 border-t border-slate-200 text-xs text-slate-600">
                ติดต่อสอบถาม: {fmt(settings.phone)}
              </div>
            </div>
          )}

          {activeTab === 'renew' && (
            <form
              onSubmit={handleConfirmRenew}
              className="bg-white max-w-2xl mx-auto border border-slate-200 rounded-xl p-6 space-y-5"
            >
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  บันทึกการต่ออายุใบอนุญาต (+1 ปี)
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  วันหมดอายุเดิม: {formatThaiDateFull(license.expiryDate)} · เมื่อบันทึกแล้ว ระบบจะขยายวันสิ้นอายุออกไปอีก 1 ปี พร้อมเก็บประวัติใบเสร็จเดิมไว้
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    วันที่ยื่นต่ออายุและรับชำระเงิน
                  </label>
                  <input
                    type="date"
                    required
                    value={renewDate}
                    onChange={(e) => setRenewDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:border-teal-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ค่าธรรมเนียมต่ออายุ (บาท)
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={renewFee}
                    onChange={(e) => setRenewFee(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:border-teal-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    เลขที่ใบเสร็จรับเงินฉบับใหม่
                  </label>
                  <input
                    type="text"
                    required
                    value={renewReceipt}
                    onChange={(e) => setRenewReceipt(e.target.value)}
                    placeholder="เช่น 6911-00988"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:border-teal-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    เจ้าหน้าที่ผู้รับเรื่อง
                  </label>
                  <input
                    type="text"
                    required
                    value={renewOfficer}
                    onChange={(e) => setRenewOfficer(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">หมายเหตุ</label>
                  <input
                    type="text"
                    value={renewNote}
                    onChange={(e) => setRenewNote(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('print')}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={renewSaving}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{renewSaving ? 'กำลังบันทึก...' : 'ยืนยันต่ออายุ (+1 ปี)'}</span>
                </button>
              </div>
            </form>
          )}

          {activeTab === 'history' && (
            <div className="max-w-3xl mx-auto space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2 mb-4">
                  <RefreshCw className="w-4 h-4 text-teal-700" />
                  <span>ประวัติการต่ออายุใบอนุญาต ({license.renewalHistory.length})</span>
                </h3>
                {license.renewalHistory.length === 0 ? (
                  <p className="text-sm text-slate-500">ยังไม่มีประวัติการต่ออายุในระบบ</p>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {license.renewalHistory.map((r) => (
                      <div key={r.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                        <div>
                          <div className="font-medium text-slate-900">
                            ต่ออายุเมื่อ {formatThaiDateShort(r.renewedAt)} · ใบเสร็จ {r.receiptNumber}
                          </div>
                          <div className="text-xs text-slate-500">
                            ขยายจาก {formatThaiDateShort(r.previousExpiryDate)} → {formatThaiDateShort(r.newExpiryDate)} · ผู้บันทึก: {r.officerName}
                          </div>
                        </div>
                        <div className="font-mono-num font-semibold text-slate-900">
                          {r.feeAmount.toLocaleString()} บ.
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2 mb-4">
                  <ClipboardCheck className="w-4 h-4 text-teal-700" />
                  <span>ประวัติการตรวจประเมินสุขลักษณะ ({license.inspectionHistory.length})</span>
                </h3>
                {license.inspectionHistory.length === 0 ? (
                  <p className="text-sm text-slate-500">ยังไม่มีบันทึกการตรวจประเมินสุขลักษณะ</p>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {license.inspectionHistory.map((ins) => (
                      <div key={ins.id} className="py-3 space-y-1 text-sm">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-slate-900">
                            ตรวจวันที่ {formatThaiDateShort(ins.inspectionDate)} · {ins.inspectorName} ({ins.inspectorPosition})
                          </span>
                          <span
                            className={`font-mono-num text-xs font-semibold px-2 py-0.5 rounded border ${
                              ins.passed
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-red-50 text-red-700 border-red-200'
                            }`}
                          >
                            {ins.totalScore}/{ins.maxScore} คะแนน ({ins.passed ? 'ผ่านเกณฑ์' : 'ต้องปรับปรุง'})
                          </span>
                        </div>
                        {ins.notes && <p className="text-xs text-slate-600">{ins.notes}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
