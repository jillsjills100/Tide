import React, { useMemo, useState } from 'react';
import { BookOpen, Calculator, Check, Copy, Database } from 'lucide-react';
import {
  HAZARDOUS_BUSINESS_GROUPS,
  LICENSE_CATEGORY_META,
  calculateRecommendedFee,
} from '../data/regulations.ts';
import type { LicenseCategory } from '../types/license.ts';

const SQL_SCHEMA_DDL = `-- โครงสร้างฐานข้อมูลมาตรฐานสำหรับระบบใบอนุญาต พ.ร.บ. การสาธารณสุข พ.ศ. 2535
-- รองรับ PostgreSQL / MySQL / SQLite

-- 1. ตารางข้อมูลผู้ประกอบการ (Operators)
CREATE TABLE operators (
  operator_id         VARCHAR(36) PRIMARY KEY,
  applicant_type      VARCHAR(20) NOT NULL CHECK (applicant_type IN ('individual', 'juristic')),
  full_name           VARCHAR(255) NOT NULL,          -- ชื่อ-สกุล หรือ ชื่อนิติบุคคล
  national_or_tax_id  VARCHAR(13) NOT NULL,           -- เลขบัตรประชาชน 13 หลัก / เลขทะเบียนนิติบุคคล
  age                 INTEGER,
  nationality         VARCHAR(60) DEFAULT 'ไทย',
  registered_address  TEXT NOT NULL,                  -- ที่อยู่ตามทะเบียนบ้าน / สำนักงานใหญ่
  phone               VARCHAR(30) NOT NULL,
  email               VARCHAR(120),
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. ตารางข้อมูลสถานประกอบการ (Establishments)
CREATE TABLE establishments (
  establishment_id    VARCHAR(36) PRIMARY KEY,
  operator_id         VARCHAR(36) NOT NULL REFERENCES operators(operator_id),
  business_name       VARCHAR(255) NOT NULL,          -- ชื่อร้าน / ชื่อสถานประกอบการ
  location_address    TEXT NOT NULL,                  -- ที่ตั้งสถานประกอบการ
  subdistrict         VARCHAR(100),
  district            VARCHAR(100),
  province            VARCHAR(100),
  area_sqm            DECIMAL(10, 2) NOT NULL DEFAULT 0, -- พื้นที่ประกอบการ (ตร.ม.)
  horsepower          DECIMAL(8, 2) NOT NULL DEFAULT 0,  -- กำลังเครื่องจักร (แรงม้า)
  worker_count        INTEGER NOT NULL DEFAULT 1,        -- จำนวนผู้ปฏิบัติงาน
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. ตารางทะเบียนคุมใบอนุญาตและหนังสือรับรองการแจ้ง (Licenses)
CREATE TABLE licenses (
  license_id          VARCHAR(36) PRIMARY KEY,
  establishment_id    VARCHAR(36) NOT NULL REFERENCES establishments(establishment_id),
  license_number      VARCHAR(50) NOT NULL UNIQUE,    -- เลขที่ใบอนุญาต เช่น สอ. 001/2569, อภ. 014/2569
  book_number         VARCHAR(30) NOT NULL,           -- เล่มที่
  form_code           VARCHAR(10) NOT NULL CHECK (form_code IN ('สอ.2', 'สอ.4', 'อภ.2')),
  license_category    VARCHAR(40) NOT NULL,           -- ประเภทกิจการ (food_storage_license, food_selling_license, food_notification, hazardous_business)
  hazardous_group_id  VARCHAR(5),                     -- กลุ่มกิจการอันตราย 1-13 ตามประกาศ สธ.
  sub_activity        TEXT NOT NULL,                  -- ลักษณะกิจการย่อยที่ได้รับอนุญาต
  fee_amount          DECIMAL(10, 2) NOT NULL,        -- ค่าธรรมเนียมรายปี (บาท)
  receipt_number      VARCHAR(50),                    -- เลขที่ใบเสร็จรับเงิน
  issue_date          DATE NOT NULL,                  -- วันที่ออกใบอนุญาต
  expiry_date         DATE NOT NULL,                  -- วันหมดอายุ (issue_date + 1 ปี - 1 วัน)
  status              VARCHAR(30) NOT NULL DEFAULT 'active', -- active, expiring_soon, expired, pending_inspection, revoked
  officer_notes       TEXT,
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Index สำหรับคิวแจ้งเตือนล่วงหน้า 30 วันก่อนหมดอายุ
CREATE INDEX idx_licenses_expiry_status ON licenses (expiry_date, status);

-- 4. ตารางประวัติการต่ออายุใบอนุญาต (License Renewals)
CREATE TABLE license_renewals (
  renewal_id          VARCHAR(36) PRIMARY KEY,
  license_id          VARCHAR(36) NOT NULL REFERENCES licenses(license_id),
  renewed_at          DATE NOT NULL,
  previous_expiry     DATE NOT NULL,
  new_expiry          DATE NOT NULL,
  fee_amount          DECIMAL(10, 2) NOT NULL,
  receipt_number      VARCHAR(50) NOT NULL,
  officer_name        VARCHAR(150) NOT NULL,
  note                TEXT
);

-- 5. ตารางบันทึกการตรวจประเมินสุขลักษณะ (Sanitation Inspections)
CREATE TABLE sanitation_inspections (
  inspection_id       VARCHAR(36) PRIMARY KEY,
  license_id          VARCHAR(36) NOT NULL REFERENCES licenses(license_id),
  inspection_date     DATE NOT NULL,
  inspector_name      VARCHAR(150) NOT NULL,
  inspector_position  VARCHAR(150),
  total_score         INTEGER NOT NULL,
  max_score           INTEGER NOT NULL DEFAULT 100,
  passed              BOOLEAN NOT NULL,
  checklist_json      TEXT,
  notes               TEXT
);

-- 6. ตารางบันทึกประวัติการแจ้งเตือนล่วงหน้า 30 วัน (Expiry Notification Logs)
CREATE TABLE expiry_notifications (
  notification_id     VARCHAR(36) PRIMARY KEY,
  license_id          VARCHAR(36) NOT NULL REFERENCES licenses(license_id),
  alert_type          VARCHAR(20) NOT NULL,           -- 'warning_30d', 'critical_7d', 'expired'
  sent_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  channel             VARCHAR(30) NOT NULL            -- 'letter', 'sms', 'line', 'dashboard'
);`;

const SCHEMA_TABLES = [
  {
    name: 'operators (ข้อมูลผู้ประกอบการ)',
    desc: 'เก็บข้อมูลบุคคลธรรมดาหรือนิติบุคคลผู้ขอรับใบอนุญาต',
    fields: [
      { col: 'operator_id', type: 'VARCHAR(36) PK', note: 'รหัสอ้างอิงผู้ประกอบการ' },
      { col: 'applicant_type', type: 'ENUM', note: 'individual (บุคคลธรรมดา) / juristic (นิติบุคคล)' },
      { col: 'full_name', type: 'VARCHAR(255)', note: 'ชื่อ-สกุล หรือชื่อบริษัท/ห้างหุ้นส่วน' },
      { col: 'national_or_tax_id', type: 'VARCHAR(13)', note: 'เลขบัตรประจำตัวประชาชน 13 หลัก / เลขนิติบุคคล' },
      { col: 'registered_address', type: 'TEXT', note: 'ที่อยู่ตามทะเบียนบ้านหรือสำนักงานใหญ่' },
      { col: 'phone', type: 'VARCHAR(30)', note: 'เบอร์โทรศัพท์ติดต่อสำหรับส่งการแจ้งเตือน' },
    ],
  },
  {
    name: 'establishments (ข้อมูลสถานประกอบการ)',
    desc: 'เก็บข้อมูลที่ตั้ง ขนาดพื้นที่ และกำลังเครื่องจักรของร้านหรือโรงงาน',
    fields: [
      { col: 'establishment_id', type: 'VARCHAR(36) PK', note: 'รหัสอ้างอิงสถานประกอบการ' },
      { col: 'operator_id', type: 'VARCHAR(36) FK', note: 'เชื่อมโยงไปยัง operators.operator_id' },
      { col: 'business_name', type: 'VARCHAR(255)', note: 'ชื่อร้าน / ชื่อสถานประกอบการ' },
      { col: 'location_address', type: 'TEXT', note: 'ที่ตั้งสถานประกอบการ (เลขที่ ถนน ตำบล อำเภอ จังหวัด)' },
      { col: 'area_sqm', type: 'DECIMAL(10,2)', note: 'พื้นที่ (ตร.ม.) ใช้แยกเกณฑ์ สอ.2 (>200) กับ สอ.4 (≤200)' },
      { col: 'horsepower', type: 'DECIMAL(8,2)', note: 'กำลังเครื่องจักรรวม (แรงม้า) สำหรับคิดค่าธรรมเนียม อภ.2' },
    ],
  },
  {
    name: 'licenses (ทะเบียนคุมใบอนุญาต)',
    desc: 'ตารางหลักเก็บเลขที่ใบอนุญาต ประเภทกิจการ ค่าธรรมเนียม วันออก และวันหมดอายุ',
    fields: [
      { col: 'license_id', type: 'VARCHAR(36) PK', note: 'รหัสใบอนุญาต' },
      { col: 'establishment_id', type: 'VARCHAR(36) FK', note: 'เชื่อมโยงไปยัง establishments.establishment_id' },
      { col: 'license_number', type: 'VARCHAR(50) UNIQUE', note: 'เลขที่ใบอนุญาต เช่น สอ. 001/2569, อภ. 014/2569' },
      { col: 'form_code', type: 'VARCHAR(10)', note: 'รหัสแบบพิมพ์: สอ.2 / สอ.4 / อภ.2' },
      { col: 'license_category', type: 'VARCHAR(40)', note: 'ประเภทกิจการ (สะสมอาหาร / จำหน่ายอาหาร / กิจการอันตรายฯ)' },
      { col: 'hazardous_group_id', type: 'VARCHAR(5)', note: 'กลุ่มกิจการอันตราย 1–13 ตามประกาศกระทรวง สธ.' },
      { col: 'issue_date', type: 'DATE', note: 'วันที่ออกใบอนุญาต' },
      { col: 'expiry_date', type: 'DATE INDEX', note: 'วันหมดอายุ (ใช้ query แจ้งเตือนล่วงหน้า 30 วัน)' },
      { col: 'status', type: 'VARCHAR(30)', note: 'active / expiring_soon / expired / pending_inspection / revoked' },
    ],
  },
];

export const FeeAndSchemaView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'calculator' | 'schema'>('calculator');
  const [category, setCategory] = useState<LicenseCategory>('hazardous_business');
  const [areaSqm, setAreaSqm] = useState<number>(300);
  const [horsepower, setHorsepower] = useState<number>(15);
  const [workerCount, setWorkerCount] = useState<number>(8);
  const [hazardousGroupId, setHazardousGroupId] = useState<string>('7');
  const [copiedSql, setCopiedSql] = useState(false);

  const feeResult = useMemo(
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

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SQL_SCHEMA_DDL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      setCopiedSql(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Segmented View Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('calculator')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
              activeTab === 'calculator' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calculator className="w-4 h-4" />
            <span>คำนวณค่าธรรมเนียม & 13 กลุ่มกิจการอันตราย</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('schema')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
              activeTab === 'schema' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>โครงสร้างฐานข้อมูลมาตรฐาน (Database Schema)</span>
          </button>
        </div>
      </div>

      {activeTab === 'calculator' ? (
        <div className="space-y-6">
          {/* Interactive Calculator */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                เครื่องมือคำนวณอัตราค่าธรรมเนียมใบอนุญาตรายปี
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                อ้างอิงบัญชีอัตราค่าธรรมเนียมท้ายกฎกระทรวงกำหนดค่าธรรมเนียมการออกใบอนุญาตฯ ตาม พ.ร.บ. การสาธารณสุข พ.ศ. 2535
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              <div className="md:col-span-4">
                <label className="block text-xs font-medium text-slate-700 mb-1">ประเภทใบอนุญาต</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as LicenseCategory)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-teal-700"
                >
                  {(Object.keys(LICENSE_CATEGORY_META) as LicenseCategory[]).map((key) => (
                    <option key={key} value={key}>
                      {LICENSE_CATEGORY_META[key].shortLabel} (แบบ {LICENSE_CATEGORY_META[key].formCode})
                    </option>
                  ))}
                </select>
              </div>

              {category === 'hazardous_business' && (
                <div className="md:col-span-4">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    กลุ่มกิจการอันตราย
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
                </div>
              )}

              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">พื้นที่ (ตร.ม.)</label>
                <input
                  type="number"
                  min={0}
                  value={areaSqm}
                  onChange={(e) => setAreaSqm(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:border-teal-700"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">กำลัง (แรงม้า)</label>
                <input
                  type="number"
                  min={0}
                  value={horsepower}
                  onChange={(e) => setHorsepower(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:border-teal-700"
                />
              </div>

              {category !== 'hazardous_business' && (
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">จำนวนคนงาน</label>
                  <input
                    type="number"
                    min={1}
                    value={workerCount}
                    onChange={(e) => setWorkerCount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:border-teal-700"
                  />
                </div>
              )}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-slate-500">รายละเอียดการคำนวณ</div>
                <div className="text-sm text-slate-800 mt-0.5">{feeResult.breakdown}</div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xs text-slate-500">ค่าธรรมเนียมต่อปี</div>
                <div className="text-2xl font-bold text-teal-700 font-mono-num">
                  {feeResult.fee.toLocaleString()} บาท
                </div>
              </div>
            </div>
          </section>

          {/* 13 Hazardous Business Groups Table */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-teal-700" />
              <h3 className="text-sm font-semibold text-slate-900">
                บัญชี 13 กลุ่มกิจการที่เป็นอันตรายต่อสุขภาพ ตามประกาศกระทรวงสาธารณสุข พ.ศ. 2558
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4 whitespace-nowrap">กลุ่มที่</th>
                    <th className="py-3 px-4">ประเภทกิจการหลัก</th>
                    <th className="py-3 px-4">ตัวอย่างกิจการในท้องถิ่น</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">ค่าธรรมเนียมฐาน</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {HAZARDOUS_BUSINESS_GROUPS.map((g) => (
                    <tr key={g.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono-num font-semibold text-slate-900 whitespace-nowrap align-top">
                        {g.code}
                      </td>
                      <td className="py-3 px-4 align-top">
                        <div className="font-medium text-slate-900">{g.title}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{g.description}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 align-top">
                        {g.examples.join(' · ')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-medium text-slate-900 whitespace-nowrap align-top">
                        {g.baseFeePerTier.toLocaleString()} บ./ปี
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Schema Tables Overview */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                โครงสร้างฐานข้อมูลสำหรับเก็บข้อมูลผู้ประกอบการร้านอาหารและกิจการอันตราย
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                ออกแบบตามหลัก Normalization (3NF) แยกข้อมูลผู้ประกอบการ สถานประกอบการ ทะเบียนใบอนุญาต ประวัติต่ออายุ ประวัติตรวจประเมิน และคิวแจ้งเตือนวันหมดอายุ 30 วัน
              </p>
            </div>

            <div className="space-y-5">
              {SCHEMA_TABLES.map((tbl) => (
                <div key={tbl.name} className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div className="font-mono-num text-sm font-semibold text-slate-900">{tbl.name}</div>
                    <div className="text-xs text-slate-500">{tbl.desc}</div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2.5 px-4 font-semibold">ชื่อคอลัมน์ (Field)</th>
                          <th className="py-2.5 px-4 font-semibold">ชนิดข้อมูล (Data Type)</th>
                          <th className="py-2.5 px-4 font-semibold">คำอธิบายและการใช้งานตาม พ.ร.บ.</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {tbl.fields.map((f) => (
                          <tr key={f.col}>
                            <td className="py-2.5 px-4 font-mono-num font-semibold text-teal-800 whitespace-nowrap">
                              {f.col}
                            </td>
                            <td className="py-2.5 px-4 font-mono-num text-slate-600 whitespace-nowrap">
                              {f.type}
                            </td>
                            <td className="py-2.5 px-4 text-slate-700">{f.note}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Copyable SQL DDL */}
          <section className="bg-slate-900 text-slate-100 rounded-xl overflow-hidden border border-slate-800">
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-4">
              <span className="text-xs font-mono-num text-slate-300">
                public_health_licensing_schema.sql (DDL ครบทั้ง 6 ตาราง + Index แจ้งเตือน 30 วัน)
              </span>
              <button
                type="button"
                onClick={handleCopySql}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 transition-colors"
              >
                {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSql ? 'คัดลอกแล้ว' : 'คัดลอก SQL'}</span>
              </button>
            </div>
            <pre className="p-5 text-xs font-mono-num text-slate-200 overflow-x-auto leading-relaxed">
              <code>{SQL_SCHEMA_DDL}</code>
            </pre>
          </section>
        </div>
      )}
    </div>
  );
};
