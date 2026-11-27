import React from 'react';
import {
  BellRing,
  Building2,
  Calculator,
  ClipboardCheck,
  FileText,
  PlusCircle,
  X,
} from 'lucide-react';
import type { OrganizationSettings } from '../types/license.ts';
import { OfficialSealSvg } from './OfficialSealSvg.tsx';

export type ActiveView =
  | 'registry'
  | 'alerts'
  | 'application'
  | 'inspection'
  | 'calculator'
  | 'settings';

interface SidebarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  alertCount: number;
  settings: OrganizationSettings;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  alertCount,
  settings,
  mobileOpen,
  onCloseMobile,
}) => {
  const navItems: Array<{
    id: ActiveView;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    {
      id: 'registry',
      label: 'ทะเบียนคุมใบอนุญาต',
      icon: <FileText className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'alerts',
      label: 'แจ้งเตือนหมดอายุ (30 วัน)',
      icon: <BellRing className="w-4 h-4 shrink-0" />,
      count: alertCount,
    },
    {
      id: 'application',
      label: 'ยื่นคำขอ / ออกใบอนุญาต',
      icon: <PlusCircle className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'inspection',
      label: 'ตรวจประเมินสุขลักษณะ',
      icon: <ClipboardCheck className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'calculator',
      label: 'ค่าธรรมเนียมและฐานข้อมูล',
      icon: <Calculator className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'settings',
      label: 'ตั้งค่าหน่วยงาน อปท.',
      icon: <Building2 className="w-4 h-4 shrink-0" />,
    },
  ];

  const content = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-100 w-[264px] shrink-0 select-none">
      <div className="px-5 py-5 border-b border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-teal-700/20 border border-teal-600/40 flex items-center justify-center shrink-0">
            <OfficialSealSvg className="w-6 h-6 text-teal-300" variant="color" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white truncate">
              งานใบอนุญาตสาธารณสุข
            </div>
            <div className="text-xs text-slate-400 truncate">
              พ.ร.บ. การสาธารณสุข พ.ศ. 2535
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
          aria-label="ปิดเมนู"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="เมนูหลัก">
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectView(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap text-left focus-visible:outline-2 focus-visible:outline-teal-400 ${
                isActive
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                {item.icon}
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && item.count > 0 && (
                <span
                  className={`text-xs font-mono-num px-1.5 py-0.5 rounded shrink-0 ${
                    isActive
                      ? 'bg-teal-900/60 text-teal-100'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-slate-800 text-xs text-slate-400 space-y-1">
        <div className="font-medium text-slate-200 truncate">{settings.orgName}</div>
        <div className="truncate">
          อ.{settings.district} จ.{settings.province}
        </div>
        <div className="font-mono-num text-slate-500">
          ปีงบประมาณ พ.ศ. {settings.currentBuddhistYear}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block no-print">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
};
