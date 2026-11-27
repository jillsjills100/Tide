import React, { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Save, XCircle } from 'lucide-react';
import {
  FOOD_SANITATION_CRITERIA,
  HAZARDOUS_SANITATION_CRITERIA,
  LICENSE_CATEGORY_META,
  formatThaiDateShort,
} from '../data/regulations.ts';
import type { InspectionCriterionResult, InspectionRecord, LicenseRecord } from '../types/license.ts';
import { getLocalTodayIso } from '../utils/expiryAlert.ts';

interface InspectionViewProps {
  licenses: LicenseRecord[];
  onSubmitInspection: (
    licenseId: string,
    payload: Omit<InspectionRecord, 'id'> & { approveLicense?: boolean }
  ) => Promise<void>;
}

export const InspectionView: React.FC<InspectionViewProps> = ({
  licenses,
  onSubmitInspection,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    licenses.find((l) => l.status === 'pending_inspection')?.id || licenses[0]?.id || ''
  );

  const selectedLicense = useMemo(
    () => licenses.find((l) => l.id === selectedId) || null,
    [licenses, selectedId]
  );

  const criteriaList = useMemo(() => {
    if (!selectedLicense) return FOOD_SANITATION_CRITERIA;
    return selectedLicense.category === 'hazardous_business'
      ? HAZARDOUS_SANITATION_CRITERIA
      : FOOD_SANITATION_CRITERIA;
  }, [selectedLicense]);

  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [inspectorName, setInspectorName] = useState('นางสาวณัฐธิดา วงศ์สุวรรณ');
  const [inspectorPosition, setInspectorPosition] = useState('นักวิชาการสุขาภิบาลปฏิบัติการ');
  const [inspectionDate, setInspectionDate] = useState(getLocalTodayIso());
  const [notes, setNotes] = useState('');
  const [approveLicense, setApproveLicense] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState('');

  const isCriterionPassed = (id: string) => checkedMap[id] ?? true;

  const scoreSummary = useMemo(() => {
    let total = 0;
    let max = 0;
    for (const c of criteriaList) {
      max += c.weight;
      if (isCriterionPassed(c.id)) total += c.weight;
    }
    const percent = max > 0 ? Math.round((total / max) * 100) : 0;
    return { total, max, percent, passed: percent >= 80 };
  }, [criteriaList, checkedMap]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLicense) return;
    setSaving(true);
    setSavedBanner('');
    try {
      const items: InspectionCriterionResult[] = criteriaList.map((c) => ({
        criterionId: c.id,
        label: c.label,
        passed: isCriterionPassed(c.id),
      }));

      await onSubmitInspection(selectedLicense.id, {
        inspectionDate,
        inspectorName,
        inspectorPosition,
        totalScore: scoreSummary.total,
        maxScore: scoreSummary.max,
        passed: scoreSummary.passed,
        items,
        notes,
        approveLicense,
      });

      setSavedBanner(`บันทึกผลตรวจประเมิน "${selectedLicense.businessName}" เรียบร้อยแล้ว (${scoreSummary.total}/${scoreSummary.max} คะแนน)`);
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left Column: Select Business & Inspection Form */}
      <form
        onSubmit={handleSave}
        className="xl:col-span-8 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200"
      >
        <div className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                แบบตรวจประเมินสุขลักษณะสถานประกอบการ
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                เกณฑ์มาตรฐานสุขาภิบาลอาหาร / ความปลอดภัยกิจการที่เป็นอันตรายต่อสุขภาพ (เกณฑ์ผ่าน ≥ 80 คะแนน)
              </p>
            </div>
            <div className="text-right font-mono-num">
              <div className="text-xs text-slate-500">คะแนนประเมินปัจจุบัน</div>
              <div
                className={`text-xl font-semibold ${
                  scoreSummary.passed ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {scoreSummary.total} / {scoreSummary.max} ({scoreSummary.passed ? 'ผ่านเกณฑ์' : 'ต้องปรับปรุง'})
              </div>
            </div>
          </div>

          {savedBanner && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2.5 text-sm text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{savedBanner}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              เลือกสถานประกอบการที่ต้องการตรวจประเมิน
            </label>
            <select
              value={selectedId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setCheckedMap({});
                setSavedBanner('');
              }}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-teal-700"
            >
              {licenses.map((lic) => (
                <option key={lic.id} value={lic.id}>
                  {lic.licenseNumber} · {lic.businessName} ({LICENSE_CATEGORY_META[lic.category].shortLabel})
                  {lic.status === 'pending_inspection' ? ' [รอตรวจประเมิน]' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Checklist Items */}
        <div className="p-6 space-y-3">
          <div className="text-xs font-semibold text-slate-600">
            รายการตรวจสอบ ({selectedLicense?.category === 'hazardous_business' ? 'เกณฑ์กิจการอันตรายฯ' : 'เกณฑ์สถานที่สะสม/จำหน่ายอาหาร'})
          </div>
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
            {criteriaList.map((item) => {
              const passed = isCriterionPassed(item.id);
              return (
                <div
                  key={item.id}
                  className="p-3.5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500">{item.category} · น้ำหนัก {item.weight} คะแนน</div>
                    <div className="text-sm text-slate-900 mt-0.5">{item.label}</div>
                  </div>
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0 w-fit">
                    <button
                      type="button"
                      onClick={() => setCheckedMap((prev) => ({ ...prev, [item.id]: true }))}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                        passed ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>ผ่าน</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCheckedMap((prev) => ({ ...prev, [item.id]: false }))}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                        !passed ? 'bg-red-700 text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>ไม่ผ่าน</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Inspector Metadata & Submit */}
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">วันที่ตรวจ</label>
              <input
                type="date"
                required
                value={inspectionDate}
                onChange={(e) => setInspectionDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:border-teal-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">ชื่อผู้ตรวจประเมิน</label>
              <input
                type="text"
                required
                value={inspectorName}
                onChange={(e) => setInspectorName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">ตำแหน่ง</label>
              <input
                type="text"
                required
                value={inspectorPosition}
                onChange={(e) => setInspectorPosition(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              ข้อเสนอแนะ / บันทึกสั่งปรับปรุงแก้ไข (ถ้ามี)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ระบุข้อสังเกตจากการตรวจพื้นที่ เช่น ควรทำความสะอาดบ่อดักไขมันทุกสัปดาห์"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={approveLicense}
                onChange={(e) => setApproveLicense(e.target.checked)}
                className="rounded border-slate-300 text-teal-700 focus:ring-teal-700"
              />
              <span>หากผ่านเกณฑ์และสถานะเดิมรอตรวจ ให้ปรับสถานะเป็น "มีผลบังคับใช้" อัตโนมัติ</span>
            </label>
            <button
              type="submit"
              disabled={saving || !selectedLicense}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium transition-colors disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'กำลังบันทึก...' : 'บันทึกผลตรวจประเมิน'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Right Column: Recent Inspections for Selected Business */}
      <aside className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="w-4 h-4 text-teal-700" />
          <h3 className="text-sm font-semibold text-slate-900">ประวัติการตรวจสถานประกอบการนี้</h3>
        </div>

        {selectedLicense ? (
          <>
            <div className="text-xs text-slate-600 pb-3 border-b border-slate-200 space-y-1">
              <div className="font-semibold text-slate-900 text-sm">{selectedLicense.businessName}</div>
              <div>เลขที่ {selectedLicense.licenseNumber}</div>
              <div>ที่ตั้ง: {selectedLicense.businessAddress}</div>
            </div>

            {selectedLicense.inspectionHistory.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                ยังไม่มีประวัติการตรวจประเมินสุขลักษณะในระบบ
              </p>
            ) : (
              <div className="space-y-3">
                {selectedLicense.inspectionHistory.map((ins) => (
                  <div key={ins.id} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono-num font-medium text-slate-700">
                        {formatThaiDateShort(ins.inspectionDate)}
                      </span>
                      <span
                        className={`text-xs font-mono-num font-semibold ${
                          ins.passed ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {ins.totalScore}/{ins.maxScore} ({ins.passed ? 'ผ่าน' : 'ไม่ผ่าน'})
                      </span>
                    </div>
                    <div className="text-xs text-slate-600">{ins.inspectorName}</div>
                    {ins.notes && <div className="text-xs text-slate-500 pt-1">{ins.notes}</div>}
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <p className="text-sm text-slate-500">ไม่มีข้อมูลสถานประกอบการ</p>
        )}
      </aside>
    </div>
  );
};
