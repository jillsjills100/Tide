import React from 'react';
import { Menu, Plus } from 'lucide-react';
import type { ActiveView } from './Sidebar.tsx';

interface TopBarProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  onOpenNewLicense: () => void;
  onOpenMobileMenu: () => void;
}

const VIEW_TITLES: Record<ActiveView, string> = {
  registry: 'ทะเบียนคุมใบอนุญาตสาธารณสุข',
  alerts: 'ศูนย์แจ้งเตือนวันหมดอายุ (30 วัน)',
  application: 'ยื่นคำขอและออกใบอนุญาตใหม่',
  inspection: 'ตรวจประเมินสุขลักษณะสถานประกอบการ',
  calculator: 'คำนวณค่าธรรมเนียมและโครงสร้างฐานข้อมูล',
  settings: 'ตั้งค่าหน่วยงาน อปท. และผู้ลงนาม',
};

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onNavigate,
  onOpenNewLicense,
  onOpenMobileMenu,
}) => {
  return (
    <header className="no-print h-16 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between gap-8 shrink-0">
      {/* Zone 1: Single-line workspace title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-1 rounded-lg text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-teal-700"
          aria-label="เปิดเมนูนำทาง"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-base lg:text-lg font-semibold text-slate-900 whitespace-nowrap truncate">
          {VIEW_TITLES[activeView]}
        </h1>
      </div>

      {/* Zone 2: Concise single-line navigation links */}
      <nav className="hidden xl:flex items-center gap-6 text-sm font-medium text-slate-600">
        <button
          type="button"
          onClick={() => onNavigate('registry')}
          className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
            activeView === 'registry' ? 'text-teal-700 underline underline-offset-8' : ''
          }`}
        >
          ทะเบียนคุม
        </button>
        <button
          type="button"
          onClick={() => onNavigate('alerts')}
          className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
            activeView === 'alerts' ? 'text-teal-700 underline underline-offset-8' : ''
          }`}
        >
          แจ้งเตือน 30 วัน
        </button>
        <button
          type="button"
          onClick={() => onNavigate('inspection')}
          className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
            activeView === 'inspection' ? 'text-teal-700 underline underline-offset-8' : ''
          }`}
        >
          ตรวจประเมิน
        </button>
        <button
          type="button"
          onClick={() => onNavigate('calculator')}
          className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
            activeView === 'calculator' ? 'text-teal-700 underline underline-offset-8' : ''
          }`}
        >
          ค่าธรรมเนียมและฐานข้อมูล
        </button>
      </nav>

      {/* Zone 3: 1 primary CTA button */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onOpenNewLicense}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>ออกใบอนุญาตใหม่</span>
        </button>
      </div>
    </header>
  );
};
