import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CalendarClock,
  FileWarning,
  Printer,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { LICENSE_CATEGORY_META, formatThaiDateFull, formatThaiDateShort } from '../data/regulations.ts';
import type { LicenseRecord } from '../types/license.ts';
import {
  buildExpiryAlertSummary,
  calculateLicenseExpiryDate,
  calculateRemainingDays,
  getLocalTodayIso,
} from '../utils/expiryAlert.ts';

interface ExpiryAlertCenterProps {
  licenses: LicenseRecord[];
  onRenewClick: (license: LicenseRecord) => void;
  onPrintNoticeClick: (license: LicenseRecord) => void;
}

export const ExpiryAlertCenter: React.FC<ExpiryAlertCenterProps> = ({
  licenses,
  onRenewClick,
  onPrintNoticeClick,
}) => {
  const [warningWindowDays, setWarningWindowDays] = useState<number>(30);
  const [referenceDateIso, setReferenceDateIso] = useState<string>(getLocalTodayIso());

  // Interactive Expiry Calculator state
  const [simIssueDate, setSimIssueDate] = useState<string>(getLocalTodayIso());
  const [simYears, setSimYears] = useState<number>(1);

  const summary = useMemo(
    () => buildExpiryAlertSummary(licenses, warningWindowDays, referenceDateIso),
    [licenses, warningWindowDays, referenceDateIso]
  );

  const simExpiryDate = useMemo(
    () => calculateLicenseExpiryDate(simIssueDate, simYears),
    [simIssueDate, simYears]
  );

  const simRemainingDays = useMemo(
    () => calculateRemainingDays(simExpiryDate, referenceDateIso),
    [simExpiryDate, referenceDateIso]
  );

  const simAlertStartIso = useMemo(() => {
    if (!simExpiryDate) return '';
    const [y, m, d] = simExpiryDate.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    dt.setUTCDate(dt.getUTCDate() - warningWindowDays);
    return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
  }, [simExpiryDate, warningWindowDays]);

  return (
    <div className="space-y-6">
      {/* Top Split: Expiry Simulator + Alert Threshold Settings */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              ฟังก์ชันคำนวณวันหมดอายุและการแจ้งเตือนล่วงหน้า (พ.ร.บ. การสาธารณสุข มาตรา 55)
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              ใบอนุญาตมีอายุ 1 ปี นับแต่วันที่ออกใบอนุญาต (สิ้นอายุก่อนวันครบรอบปีถัดไป 1 วัน) และระบบแจ้งเตือนผู้ประกอบการล่วงหน้าก่อนวันสิ้นอายุ
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <label className="text-xs font-medium text-slate-600 whitespace-nowrap">
              ระยะเวลาแจ้งเตือนล่วงหน้า
            </label>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {[15, 30, 60].map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setWarningWindowDays(days)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    warningWindowDays === days
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {days} วัน
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Interactive Calculator Grid */}
        <div className="pt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-3">
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              ทดลองวันที่ออกใบอนุญาต
            </label>
            <input
              type="date"
              value={simIssueDate}
              onChange={(e) => setSimIssueDate(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:bg-white focus:border-teal-700"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              อายุใบอนุญาต (ปี)
            </label>
            <select
              value={simYears}
              onChange={(e) => setSimYears(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-teal-700"
            >
              <option value={1}>1 ปี (ตามมาตรา 55)</option>
              <option value={2}>2 ปี (กรณีพิเศษ)</option>
            </select>
          </div>

          <div className="lg:col-span-3">
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              วันอ้างอิงในการตรวจสอบสถานะ
            </label>
            <input
              type="date"
              value={referenceDateIso}
              onChange={(e) => setReferenceDateIso(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:bg-white focus:border-teal-700"
            />
          </div>

          <div className="lg:col-span-4 bg-slate-50 border border-slate-200 rounded-lg p-3.5 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500">วันสิ้นอายุใบอนุญาต (พ.ศ.)</div>
              <div className="text-sm font-semibold text-slate-900 mt-0.5">
                {formatThaiDateFull(simExpiryDate)}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                เริ่มแจ้งเตือนล่วงหน้า {warningWindowDays} วัน: {formatThaiDateShort(simAlertStartIso)}
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-xs text-slate-500">คงเหลือ</div>
              <div className="text-lg font-semibold font-mono-num text-teal-700">
                {simRemainingDays} วัน
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Summary Counts */}
      <section className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
        <div className="p-5 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">หมดอายุแล้ว (ต้องติดตามเร่งด่วน)</div>
            <div className="mt-1 text-2xl font-semibold text-red-700 font-mono-num">
              {summary.expiredCount} ฉบับ
            </div>
          </div>
          <XCircle className="w-6 h-6 text-red-600 shrink-0" />
        </div>
        <div className="p-5 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">เร่งด่วนมาก (เหลือ ≤ 7 วัน)</div>
            <div className="mt-1 text-2xl font-semibold text-amber-700 font-mono-num">
              {summary.critical7dCount} ฉบับ
            </div>
          </div>
          <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0" />
        </div>
        <div className="p-5 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">
              แจ้งเตือนล่วงหน้า (8–{warningWindowDays} วัน)
            </div>
            <div className="mt-1 text-2xl font-semibold text-teal-700 font-mono-num">
              {summary.warning30dCount} ฉบับ
            </div>
          </div>
          <BellRing className="w-6 h-6 text-teal-700 shrink-0" />
        </div>
      </section>

      {/* Alert Queue List */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-teal-700" />
            <h3 className="text-sm font-semibold text-slate-900">
              รายการแจ้งเตือนล่วงหน้า {warningWindowDays} วันและใบอนุญาตสิ้นอายุ ({summary.totalAlertCount} รายการ)
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-mono-num">
            ณ วันที่ {formatThaiDateShort(referenceDateIso)}
          </span>
        </div>

        {summary.alerts.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <BellRing className="w-10 h-10 text-slate-300 mx-auto" />
            <h4 className="mt-3 text-base font-semibold text-slate-900">
              ไม่มีใบอนุญาตที่จะหมดอายุภายใน {warningWindowDays} วัน
            </h4>
            <p className="mt-1 text-sm text-slate-500">
              ใบอนุญาตทั้งหมดในระบบยังคงมีอายุการใช้งานเกินกรอบเวลาแจ้งเตือนที่กำหนด
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {summary.alerts.map(({ license, evaluation }) => {
              const catMeta = LICENSE_CATEGORY_META[license.category];
              const isExpired = evaluation.urgency === 'expired';
              const isCritical = evaluation.urgency === 'critical_7d';

              return (
                <div
                  key={license.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-xs font-semibold font-mono-num ${
                          isExpired
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : isCritical
                              ? 'bg-amber-100 text-amber-900 border-amber-300'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        <FileWarning className="w-3.5 h-3.5" />
                        {evaluation.message}
                      </span>
                      <span className="font-mono-num text-sm font-semibold text-slate-900">
                        {license.licenseNumber}
                      </span>
                      <span className="text-xs text-slate-500">
                        · แบบ {license.formCode} · {catMeta.shortLabel}
                      </span>
                    </div>

                    <div className="text-base font-semibold text-slate-900">
                      {license.businessName}
                    </div>

                    <div className="text-xs text-slate-600">
                      ผู้รับใบอนุญาต: {license.applicantName} · โทร{' '}
                      <span className="font-mono-num">{license.phone}</span> · สิ้นอายุ{' '}
                      <span className="font-mono-num font-medium text-slate-800">
                        {formatThaiDateShort(license.expiryDate)}
                      </span>
                    </div>

                    <div className="text-xs text-slate-500">
                      แนวทางดำเนินการ: {evaluation.recommendedAction}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPrintNoticeClick(license)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors whitespace-nowrap"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>พิมพ์หนังสือแจ้งเตือน</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRenewClick(license)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium transition-colors whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>ต่ออายุ (+1 ปี)</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
