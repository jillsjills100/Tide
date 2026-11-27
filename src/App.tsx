import { useCallback, useEffect, useMemo, useState } from 'react';
import { ExpiryAlertCenter } from './components/ExpiryAlertCenter.tsx';
import { FeeAndSchemaView } from './components/FeeAndSchemaView.tsx';
import { InspectionView } from './components/InspectionView.tsx';
import { LicenseFormView } from './components/LicenseFormView.tsx';
import { LicensePrintModal } from './components/LicensePrintModal.tsx';
import { LicenseRegistry } from './components/LicenseRegistry.tsx';
import { SettingsView } from './components/SettingsView.tsx';
import { Sidebar, type ActiveView } from './components/Sidebar.tsx';
import { TopBar } from './components/TopBar.tsx';
import { DEFAULT_ORG_SETTINGS } from './data/seedData.ts';
import type { InspectionRecord, LicenseRecord, OrganizationSettings } from './types/license.ts';
import { buildExpiryAlertSummary } from './utils/expiryAlert.ts';

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('registry');
  const [licenses, setLicenses] = useState<LicenseRecord[]>([]);
  const [settings, setSettings] = useState<OrganizationSettings>(DEFAULT_ORG_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [editingLicense, setEditingLicense] = useState<LicenseRecord | null>(null);
  const [modalState, setModalState] = useState<{
    license: LicenseRecord;
    initialTab: 'print' | 'renew' | 'history' | 'notice';
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LicenseRecord | null>(null);

  const fetchBootstrap = useCallback(async () => {
    setLoading(true);
    setErrorBanner('');
    try {
      const res = await fetch('/api/bootstrap');
      if (!res.ok) throw new Error('ไม่สามารถโหลดข้อมูลทะเบียนใบอนุญาตได้');
      const data = (await res.json()) as {
        licenses: LicenseRecord[];
        settings: OrganizationSettings;
      };
      setLicenses(data.licenses);
      setSettings(data.settings);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBootstrap();
  }, [fetchBootstrap]);

  const alertSummary = useMemo(() => buildExpiryAlertSummary(licenses, 30), [licenses]);

  const handleSaveLicense = async (
    payload: Partial<LicenseRecord>,
    openPrintAfterSave: boolean
  ) => {
    const isEditing = Boolean(editingLicense);
    const url = isEditing ? `/api/licenses/${editingLicense!.id}` : '/api/licenses';
    const method = isEditing ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'บันทึกข้อมูลไม่สำเร็จ');
    }

    const saved = data as LicenseRecord;
    setLicenses((prev) =>
      isEditing ? prev.map((item) => (item.id === saved.id ? saved : item)) : [saved, ...prev]
    );
    setEditingLicense(null);
    setActiveView('registry');
    if (openPrintAfterSave) {
      setModalState({ license: saved, initialTab: 'print' });
    }
  };

  const handleRenewSubmit = async (
    licenseId: string,
    payload: {
      feeAmount: number;
      receiptNumber: string;
      officerName: string;
      note: string;
      renewedAt: string;
    }
  ) => {
    const res = await fetch(`/api/licenses/${licenseId}/renew`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'ต่ออายุใบอนุญาตไม่สำเร็จ');
    }
    const updated = data as LicenseRecord;
    setLicenses((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setModalState((prev) => (prev ? { ...prev, license: updated } : null));
  };

  const handleInspectionSubmit = async (
    licenseId: string,
    payload: Omit<InspectionRecord, 'id'> & { approveLicense?: boolean }
  ) => {
    const res = await fetch(`/api/licenses/${licenseId}/inspections`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'บันทึกผลตรวจประเมินไม่สำเร็จ');
    }
    const updated = data as LicenseRecord;
    setLicenses((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/licenses/${deleteTarget.id}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setLicenses((prev) => prev.filter((item) => item.id !== deleteTarget.id));
    }
    setDeleteTarget(null);
  };

  const handleSaveSettings = async (next: OrganizationSettings) => {
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(next),
    });
    if (!res.ok) {
      throw new Error('บันทึกการตั้งค่าไม่สำเร็จ');
    }
    const saved = (await res.json()) as OrganizationSettings;
    setSettings(saved);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activeView={activeView}
        onSelectView={(view) => {
          if (view === 'application') setEditingLicense(null);
          setActiveView(view);
        }}
        alertCount={alertSummary.totalAlertCount}
        settings={settings}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeView={activeView}
          onNavigate={(view) => {
            if (view === 'application') setEditingLicense(null);
            setActiveView(view);
          }}
          onOpenNewLicense={() => {
            setEditingLicense(null);
            setActiveView('application');
          }}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 p-4 lg:p-8 max-w-[1440px] w-full mx-auto no-print">
          {errorBanner && (
            <div className="mb-6 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700 flex items-center justify-between gap-4">
              <span>{errorBanner}</span>
              <button
                type="button"
                onClick={fetchBootstrap}
                className="px-3 py-1 rounded-md bg-white border border-red-200 text-xs font-medium hover:bg-red-100"
              >
                ลองใหม่
              </button>
            </div>
          )}

          {activeView === 'registry' && (
            <LicenseRegistry
              licenses={licenses}
              loading={loading}
              onSelectPrint={(license, initialTab = 'print') =>
                setModalState({ license, initialTab })
              }
              onEditLicense={(license) => {
                setEditingLicense(license);
                setActiveView('application');
              }}
              onDeleteLicense={(license) => setDeleteTarget(license)}
              onOpenNewApplication={() => {
                setEditingLicense(null);
                setActiveView('application');
              }}
              onOpenAlertCenter={() => setActiveView('alerts')}
            />
          )}

          {activeView === 'alerts' && (
            <ExpiryAlertCenter
              licenses={licenses}
              onRenewClick={(license) => setModalState({ license, initialTab: 'renew' })}
              onPrintNoticeClick={(license) => setModalState({ license, initialTab: 'notice' })}
            />
          )}

          {activeView === 'application' && (
            <LicenseFormView
              editingLicense={editingLicense}
              settings={settings}
              existingCount={licenses.length}
              onCancel={() => {
                setEditingLicense(null);
                setActiveView('registry');
              }}
              onSave={handleSaveLicense}
            />
          )}

          {activeView === 'inspection' && (
            <InspectionView
              licenses={licenses}
              onSubmitInspection={handleInspectionSubmit}
            />
          )}

          {activeView === 'calculator' && <FeeAndSchemaView />}

          {activeView === 'settings' && (
            <SettingsView settings={settings} onSaveSettings={handleSaveSettings} />
          )}
        </main>
      </div>

      {/* Print / Renewal / Notice / History Modal */}
      {modalState && (
        <LicensePrintModal
          license={modalState.license}
          settings={settings}
          initialTab={modalState.initialTab}
          onClose={() => setModalState(null)}
          onRenewSubmit={handleRenewSubmit}
        />
      )}

      {/* Delete Confirmation Modal (avoids window.confirm) */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 no-print">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4 shadow-lg">
            <h3 className="text-base font-semibold text-slate-900">
              ยืนยันการลบข้อมูลใบอนุญาต
            </h3>
            <p className="text-sm text-slate-600">
              ต้องการลบรายการ <span className="font-semibold text-slate-900">{deleteTarget.businessName}</span> (เลขที่{' '}
              <span className="font-mono-num">{deleteTarget.licenseNumber}</span>) ออกจากทะเบียนใช่หรือไม่?
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-sm font-medium text-white bg-red-700 hover:bg-red-800 rounded-lg"
              >
                ยืนยันการลบ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
