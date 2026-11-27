import React, { useState } from 'react';
import { CheckCircle2, Save } from 'lucide-react';
import type { OrganizationSettings } from '../types/license.ts';

interface SettingsViewProps {
  settings: OrganizationSettings;
  onSaveSettings: (next: OrganizationSettings) => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ settings, onSaveSettings }) => {
  const [form, setForm] = useState<OrganizationSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedOk(false);
    try {
      await onSaveSettings(form);
      setSavedOk(true);
      setTimeout(() => setSavedOk(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-xl divide-y divide-slate-200"
    >
      <div className="p-6">
        <h2 className="text-base font-semibold text-slate-900">
          ตั้งค่าข้อมูลองค์กรปกครองส่วนท้องถิ่น (อปท.) และเจ้าพนักงานท้องถิ่นผู้ลงนาม
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          ข้อมูลส่วนนี้จะถูกนำไปแสดงบนหัวกระดาษแบบพิมพ์ใบอนุญาต (แบบ สอ.2, สอ.4, อภ.2) และหนังสือแจ้งเตือนต่ออายุโดยอัตโนมัติ
        </p>

        {savedOk && (
          <div className="mt-4 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2.5 text-sm text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>บันทึกการตั้งค่าหน่วยงานเรียบร้อยแล้ว</span>
          </div>
        )}
      </div>

      <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-4">
          <label className="block text-xs font-medium text-slate-700 mb-1">ประเภท อปท.</label>
          <select
            value={form.orgType}
            onChange={(e) =>
              setForm({ ...form, orgType: e.target.value as OrganizationSettings['orgType'] })
            }
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-teal-700"
          >
            <option value="เทศบาล">เทศบาล (นคร / เมือง / ตำบล)</option>
            <option value="องค์การบริหารส่วนตำบล">องค์การบริหารส่วนตำบล (อบต.)</option>
            <option value="กรุงเทพมหานคร">กรุงเทพมหานคร</option>
            <option value="เมืองพัทยา">เมืองพัทยา</option>
          </select>
        </div>

        <div className="md:col-span-8">
          <label className="block text-xs font-medium text-slate-700 mb-1">ชื่อหน่วยงาน</label>
          <input
            type="text"
            required
            value={form.orgName}
            onChange={(e) => setForm({ ...form, orgName: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
          />
        </div>

        <div className="md:col-span-4">
          <label className="block text-xs font-medium text-slate-700 mb-1">อำเภอ / เขต</label>
          <input
            type="text"
            required
            value={form.district}
            onChange={(e) => setForm({ ...form, district: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
          />
        </div>

        <div className="md:col-span-4">
          <label className="block text-xs font-medium text-slate-700 mb-1">จังหวัด</label>
          <input
            type="text"
            required
            value={form.province}
            onChange={(e) => setForm({ ...form, province: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
          />
        </div>

        <div className="md:col-span-4">
          <label className="block text-xs font-medium text-slate-700 mb-1">ปี พ.ศ. ปัจจุบัน</label>
          <input
            type="number"
            required
            value={form.currentBuddhistYear}
            onChange={(e) => setForm({ ...form, currentBuddhistYear: Number(e.target.value) })}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:border-teal-700"
          />
        </div>

        <div className="md:col-span-7">
          <label className="block text-xs font-medium text-slate-700 mb-1">ที่ตั้งสำนักงาน</label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
          />
        </div>

        <div className="md:col-span-5">
          <label className="block text-xs font-medium text-slate-700 mb-1">เบอร์โทรศัพท์ติดต่อ</label>
          <input
            type="text"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
          />
        </div>

        <div className="md:col-span-12">
          <label className="block text-xs font-medium text-slate-700 mb-1">
            ข้อบัญญัติท้องถิ่นเรื่องสถานที่จำหน่ายอาหารและสถานที่สะสมอาหาร
          </label>
          <input
            type="text"
            value={form.localOrdinanceFood}
            onChange={(e) => setForm({ ...form, localOrdinanceFood: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
          />
        </div>

        <div className="md:col-span-12">
          <label className="block text-xs font-medium text-slate-700 mb-1">
            ข้อบัญญัติท้องถิ่นเรื่องกิจการที่เป็นอันตรายต่อสุขภาพ
          </label>
          <input
            type="text"
            value={form.localOrdinanceHazardous}
            onChange={(e) => setForm({ ...form, localOrdinanceHazardous: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
          />
        </div>

        <div className="md:col-span-6">
          <label className="block text-xs font-medium text-slate-700 mb-1">
            ชื่อ-สกุล เจ้าพนักงานท้องถิ่นผู้ลงนาม
          </label>
          <input
            type="text"
            required
            value={form.signatoryName}
            onChange={(e) => setForm({ ...form, signatoryName: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
          />
        </div>

        <div className="md:col-span-6">
          <label className="block text-xs font-medium text-slate-700 mb-1">ตำแหน่งผู้ลงนาม</label>
          <input
            type="text"
            required
            value={form.signatoryTitle}
            onChange={(e) => setForm({ ...form, signatoryTitle: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
          />
        </div>
      </div>

      <div className="px-6 py-4 bg-slate-50 flex justify-end rounded-b-xl">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium transition-colors disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}</span>
        </button>
      </div>
    </form>
  );
};
