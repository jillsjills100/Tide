import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  FilePlus2,
  Printer,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  HAZARDOUS_BUSINESS_GROUPS,
  LICENSE_CATEGORY_META,
  LICENSE_STATUS_META,
  formatThaiDateShort,
} from '../data/regulations.ts';
import type { LicenseCategory, LicenseRecord, LicenseStatus } from '../types/license.ts';
import { buildExpiryAlertSummary, calculateRemainingDays } from '../utils/expiryAlert.ts';

interface LicenseRegistryProps {
  licenses: LicenseRecord[];
  loading: boolean;
  onSelectPrint: (license: LicenseRecord, initialTab?: 'print' | 'renew' | 'history' | 'notice') => void;
  onEditLicense: (license: LicenseRecord) => void;
  onDeleteLicense: (license: LicenseRecord) => void;
  onOpenNewApplication: () => void;
  onOpenAlertCenter: () => void;
}

type CategoryFilter = 'all' | 'food_license' | 'food_notification' | 'hazardous_business';

export const LicenseRegistry: React.FC<LicenseRegistryProps> = ({
  licenses,
  loading,
  onSelectPrint,
  onEditLicense,
  onDeleteLicense,
  onOpenNewApplication,
  onOpenAlertCenter,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [statusFilter, setStatusFilter] = useState<LicenseStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const alertSummary = useMemo(() => buildExpiryAlertSummary(licenses, 30), [licenses]);

  const metrics = useMemo(() => {
    let active = 0;
    let expiringSoon = 0;
    let expiredOrPending = 0;
    let totalFees = 0;

    for (const lic of licenses) {
      totalFees += lic.feeAmount || 0;
      if (lic.status === 'active') active += 1;
      else if (lic.status === 'expiring_soon') expiringSoon += 1;
      else if (lic.status === 'expired' || lic.status === 'pending_inspection') expiredOrPending += 1;
    }

    return {
      total: licenses.length,
      active,
      expiringSoon,
      expiredOrPending,
      totalFees,
    };
  }, [licenses]);

  const filteredLicenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return licenses.filter((lic) => {
      if (categoryFilter === 'food_license') {
        if (lic.category !== 'food_storage_license' && lic.category !== 'food_selling_license') {
          return false;
        }
      } else if (categoryFilter === 'food_notification') {
        if (lic.category !== 'food_notification') return false;
      } else if (categoryFilter === 'hazardous_business') {
        if (lic.category !== 'hazardous_business') return false;
      }

      if (statusFilter !== 'all' && lic.status !== statusFilter) {
        return false;
      }

      if (!q) return true;
      return (
        lic.licenseNumber.toLowerCase().includes(q) ||
        lic.businessName.toLowerCase().includes(q) ||
        lic.applicantName.toLowerCase().includes(q) ||
        lic.businessAddress.toLowerCase().includes(q) ||
        lic.subActivity.toLowerCase().includes(q)
      );
    });
  }, [licenses, categoryFilter, statusFilter, searchQuery]);

  const handleExportCsv = () => {
    const headers = [
      'เลขที่ใบอนุญาต',
      'แบบฟอร์ม',
      'ประเภทใบอนุญาต',
      'ชื่อสถานประกอบการ',
      'ชื่อผู้ประกอบการ',
      'เลขประจำตัวประชาชน/นิติบุคคล',
      'ที่ตั้งสถานประกอบการ',
      'ลักษณะกิจการ',
      'พื้นที่(ตร.ม.)',
      'แรงม้า',
      'ค่าธรรมเนียม(บาท)',
      'วันที่ออกใบอนุญาต',
      'วันหมดอายุ',
      'สถานะ',
    ];

    const escapeCsv = (val: string | number) => {
      const s = String(val ?? '').replace(/"/g, '""');
      return `"${s}"`;
    };

    const rows = filteredLicenses.map((lic) => [
      lic.licenseNumber,
      lic.formCode,
      LICENSE_CATEGORY_META[lic.category as LicenseCategory]?.shortLabel || lic.category,
      lic.businessName,
      lic.applicantName,
      lic.nationalId,
      lic.businessAddress,
      lic.subActivity,
      lic.areaSqm,
      lic.horsepower,
      lic.feeAmount,
      formatThaiDateShort(lic.issueDate),
      formatThaiDateShort(lic.expiryDate),
      LICENSE_STATUS_META[lic.status]?.label || lic.status,
    ]);

    const csvContent =
      '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ทะเบียนใบอนุญาตสาธารณสุข_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const renderStatusBadge = (status: LicenseStatus) => {
    const meta = LICENSE_STATUS_META[status];
    let icon = <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />;
    if (status === 'expiring_soon') icon = <AlertTriangle className="w-3.5 h-3.5 shrink-0" />;
    else if (status === 'expired') icon = <XCircle className="w-3.5 h-3.5 shrink-0" />;
    else if (status === 'pending_inspection') icon = <Clock className="w-3.5 h-3.5 shrink-0" />;
    else if (status === 'revoked') icon = <ShieldAlert className="w-3.5 h-3.5 shrink-0" />;

    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-xs font-medium whitespace-nowrap ${meta.toneClass}`}
      >
        {icon}
        <span>{meta.label}</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Unified 4-column metric strip */}
      <section className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">ใบอนุญาตในทะเบียนทั้งหมด</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-slate-900 font-mono-num">
              {metrics.total}
            </span>
            <span className="text-xs text-slate-500">ฉบับ</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono-num">
            ค่าธรรมเนียมรวม {metrics.totalFees.toLocaleString()} บาท
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">มีผลบังคับใช้ปกติ</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-emerald-700 font-mono-num">
              {metrics.active}
            </span>
            <span className="text-xs text-slate-500">ฉบับ</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">อายุใบอนุญาตคงเหลือเกิน 30 วัน</div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">แจ้งเตือนใกล้หมดอายุ (≤30 วัน)</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-amber-700 font-mono-num">
              {metrics.expiringSoon}
            </span>
            <span className="text-xs text-slate-500">ฉบับ</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">ต้องส่งหนังสือแจ้งต่ออายุล่วงหน้า</div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">หมดอายุ / รอตรวจประเมิน</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-red-700 font-mono-num">
              {metrics.expiredOrPending}
            </span>
            <span className="text-xs text-slate-500">ฉบับ</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">ต้องดำเนินการติดตามหรือลงพื้นที่ตรวจ</div>
        </div>
      </section>

      {/* 30-day expiry alert bar (clean bordered container, no thick left bar) */}
      {!loading && alertSummary.totalAlertCount > 0 && (
        <section className="bg-amber-50/70 border border-amber-200 rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <BellRing className="w-5 h-5 text-amber-700 shrink-0 mt-0.5 sm:mt-0" />
            <div className="text-sm text-slate-800">
              <span className="font-semibold text-amber-900">
                ระบบแจ้งเตือนล่วงหน้า 30 วัน:
              </span>{' '}
              พบใบอนุญาตที่ต้องติดตาม <span className="font-mono-num font-semibold">{alertSummary.totalAlertCount}</span>{' '}
              รายการ
              <span className="text-slate-600 ml-2">
                (หมดอายุแล้ว <span className="font-mono-num font-medium text-red-700">{alertSummary.expiredCount}</span>
                {' · '}เร่งด่วน ≤7 วัน{' '}
                <span className="font-mono-num font-medium text-amber-800">{alertSummary.critical7dCount}</span>
                {' · '}แจ้งเตือน 8–30 วัน{' '}
                <span className="font-mono-num font-medium text-amber-700">{alertSummary.warning30dCount}</span>)
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAlertCenter}
            className="px-3.5 py-2 rounded-lg bg-white border border-amber-300 text-amber-900 hover:bg-amber-100/70 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            เปิดคิวแจ้งเตือนและพิมพ์หนังสือเตือน
          </button>
        </section>
      )}

      {/* Main Registry Table Container */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 lg:p-5 border-b border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          {/* Interactive Segmented Category Tabs */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
            {(
              [
                { id: 'all', label: 'ทั้งหมด' },
                { id: 'food_license', label: 'สะสม / จำหน่ายอาหาร (>200 ตร.ม.)' },
                { id: 'food_notification', label: 'หนังสือรับรองฯ (≤200 ตร.ม.)' },
                { id: 'hazardous_business', label: 'กิจการอันตรายฯ (อภ.2)' },
              ] as Array<{ id: CategoryFilter; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  categoryFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:w-64 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาเลขที่, ชื่อร้าน, ผู้ประกอบการ..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-teal-700"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as LicenseStatus | 'all')}
              aria-label="กรองตามสถานะใบอนุญาต"
              className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:bg-white focus:border-teal-700"
            >
              <option value="all">ทุกสถานะ</option>
              <option value="active">มีผลบังคับใช้</option>
              <option value="expiring_soon">ใกล้หมดอายุ (≤30 วัน)</option>
              <option value="expired">หมดอายุ / รอต่ออายุ</option>
              <option value="pending_inspection">รอตรวจประเมิน</option>
              <option value="revoked">พักใช้ / เพิกถอน</option>
            </select>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>ส่งออก CSV</span>
            </button>
          </div>
        </div>

        {/* Table Content */}
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : filteredLicenses.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <FilePlus2 className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="mt-3 text-base font-semibold text-slate-900">
              ไม่พบรายการใบอนุญาตตามเงื่อนไขที่ค้นหา
            </h3>
            <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
              ลองปรับตัวกรองสถานะหรือคำค้นหาใหม่ หรือดำเนินการยื่นคำขอและออกใบอนุญาตฉบับใหม่เข้าสู่ทะเบียน
            </p>
            <button
              type="button"
              onClick={onOpenNewApplication}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium transition-colors"
            >
              ยื่นคำขอ / ออกใบอนุญาตใหม่
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 whitespace-nowrap">เลขที่ / แบบ</th>
                  <th className="py-3 px-4">สถานประกอบการและผู้รับใบอนุญาต</th>
                  <th className="py-3 px-4 whitespace-nowrap">ประเภทกิจการ</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">พื้นที่ / ค่าธรรมเนียม</th>
                  <th className="py-3 px-4 whitespace-nowrap">วันหมดอายุ</th>
                  <th className="py-3 px-4 whitespace-nowrap">สถานะ</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredLicenses.map((lic) => {
                  const catMeta = LICENSE_CATEGORY_META[lic.category];
                  const hazGroup = lic.hazardousGroupId
                    ? HAZARDOUS_BUSINESS_GROUPS.find((g) => g.id === lic.hazardousGroupId)
                    : undefined;
                  const daysLeft = calculateRemainingDays(lic.expiryDate);

                  return (
                    <tr
                      key={lic.id}
                      className="hover:bg-slate-50/90 transition-colors"
                    >
                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <div className="font-mono-num font-semibold text-slate-900">
                          {lic.licenseNumber}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">
                          แบบ {lic.formCode} · เล่ม {lic.bookNumber}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 align-top min-w-[260px]">
                        <button
                          type="button"
                          onClick={() => onSelectPrint(lic, 'print')}
                          className="font-semibold text-slate-900 hover:text-teal-700 text-left transition-colors"
                        >
                          {lic.businessName}
                        </button>
                        <div className="mt-0.5 text-xs text-slate-600">
                          ผู้ประกอบการ: {lic.applicantName}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 truncate max-w-md">
                          {lic.businessAddress}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 align-top min-w-[210px]">
                        <div className="text-xs font-medium text-slate-800">
                          {catMeta.shortLabel}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 line-clamp-2 max-w-[240px]">
                          {hazGroup ? `${hazGroup.code}: ` : ''}
                          {lic.subActivity}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 align-top text-right whitespace-nowrap font-mono-num">
                        <div className="text-slate-900 font-medium">
                          {lic.feeAmount.toLocaleString()} บ.
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">
                          {lic.areaSqm.toLocaleString()} ตร.ม.
                          {lic.horsepower > 0 ? ` · ${lic.horsepower} แรงม้า` : ''}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <div className="text-slate-900 font-mono-num">
                          {formatThaiDateShort(lic.expiryDate)}
                        </div>
                        <div
                          className={`mt-0.5 text-xs font-mono-num ${
                            daysLeft < 0
                              ? 'text-red-700 font-medium'
                              : daysLeft <= 30
                                ? 'text-amber-700 font-medium'
                                : 'text-slate-500'
                          }`}
                        >
                          {daysLeft < 0
                            ? `เกินกำหนด ${Math.abs(daysLeft)} วัน`
                            : `เหลือ ${daysLeft} วัน`}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        {renderStatusBadge(lic.status)}
                      </td>

                      <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onSelectPrint(lic, 'print')}
                            title="ดูรายละเอียดและพิมพ์ใบอนุญาต A4"
                            className="p-2 rounded-lg text-slate-600 hover:text-teal-700 hover:bg-teal-50 transition-colors"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectPrint(lic, 'renew')}
                            title="ต่ออายุใบอนุญาต (+1 ปี)"
                            className="p-2 rounded-lg text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditLicense(lic)}
                            title="แก้ไขข้อมูล"
                            className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteLicense(lic)}
                            title="ลบรายการ"
                            className="p-2 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
