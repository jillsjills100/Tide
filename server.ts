import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { computeLicenseStatus } from './src/data/regulations.ts';
import { DEFAULT_ORG_SETTINGS, INITIAL_LICENSE_SEEDS } from './src/data/seedData.ts';
import type { InspectionRecord, LicenseRecord, OrganizationSettings, RenewalRecord } from './src/types/license.ts';
import { calculateLicenseExpiryDate } from './src/utils/expiryAlert.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'public-health-db.json');

interface DatabaseState {
  licenses: LicenseRecord[];
  settings: OrganizationSettings;
}

function ensureDatabase(): DatabaseState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial: DatabaseState = {
      licenses: INITIAL_LICENSE_SEEDS,
      settings: DEFAULT_ORG_SETTINGS,
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as DatabaseState;
    return {
      licenses: Array.isArray(parsed.licenses) ? parsed.licenses : INITIAL_LICENSE_SEEDS,
      settings: parsed.settings || DEFAULT_ORG_SETTINGS,
    };
  } catch {
    const fallback: DatabaseState = {
      licenses: INITIAL_LICENSE_SEEDS,
      settings: DEFAULT_ORG_SETTINGS,
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(fallback, null, 2), 'utf-8');
    return fallback;
  }
}

function saveDatabase(state: DatabaseState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), 'utf-8');
}

function syncStatuses(licenses: LicenseRecord[]): LicenseRecord[] {
  return licenses.map((lic) => ({
    ...lic,
    status: computeLicenseStatus(lic.expiryDate, lic.status),
  }));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/bootstrap', (_req, res) => {
    const db = ensureDatabase();
    const synced = syncStatuses(db.licenses);
    res.json({ licenses: synced, settings: db.settings });
  });

  app.post('/api/licenses', (req, res) => {
    const body = req.body as Partial<LicenseRecord>;
    if (!body.applicantName?.trim() || !body.businessName?.trim() || !body.licenseNumber?.trim()) {
      res.status(400).json({ error: 'กรุณากรอกชื่อผู้ประกอบการ ชื่อสถานประกอบการ และเลขที่ใบอนุญาตให้ครบถ้วน' });
      return;
    }

    const db = ensureDatabase();
    const now = new Date().toISOString();
    const issueDate = body.issueDate || now.slice(0, 10);
    const expiryDate = body.expiryDate || calculateLicenseExpiryDate(issueDate, 1);

    const newRecord: LicenseRecord = {
      id: `lic-${Date.now()}`,
      category: body.category || 'food_storage_license',
      formCode: body.formCode || 'สอ.2',
      licenseNumber: body.licenseNumber.trim(),
      bookNumber: body.bookNumber?.trim() || '01/2569',
      applicantType: body.applicantType || 'individual',
      applicantName: body.applicantName.trim(),
      nationalId: body.nationalId?.trim() || '-',
      age: body.age,
      nationality: body.nationality?.trim() || 'ไทย',
      applicantAddress: body.applicantAddress?.trim() || '-',
      phone: body.phone?.trim() || '-',
      businessName: body.businessName.trim(),
      businessAddress: body.businessAddress?.trim() || '-',
      hazardousGroupId: body.hazardousGroupId,
      subActivity: body.subActivity?.trim() || '-',
      areaSqm: Number(body.areaSqm) || 0,
      horsepower: Number(body.horsepower) || 0,
      workerCount: Number(body.workerCount) || 1,
      feeAmount: Number(body.feeAmount) || 0,
      receiptNumber: body.receiptNumber?.trim() || '-',
      issueDate,
      expiryDate,
      status: computeLicenseStatus(expiryDate, body.status),
      officerNotes: body.officerNotes?.trim() || '',
      renewalHistory: [],
      inspectionHistory: [],
      createdAt: now,
      updatedAt: now,
    };

    db.licenses.unshift(newRecord);
    saveDatabase(db);
    res.status(201).json(newRecord);
  });

  app.put('/api/licenses/:id', (req, res) => {
    const { id } = req.params;
    const body = req.body as Partial<LicenseRecord>;
    const db = ensureDatabase();
    const idx = db.licenses.findIndex((item) => item.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'ไม่พบข้อมูลใบอนุญาตที่ต้องการแก้ไข' });
      return;
    }

    const existing = db.licenses[idx];
    const nextExpiry = body.expiryDate ?? existing.expiryDate;
    const updated: LicenseRecord = {
      ...existing,
      ...body,
      id: existing.id,
      status: computeLicenseStatus(nextExpiry, body.status ?? existing.status),
      updatedAt: new Date().toISOString(),
    };

    db.licenses[idx] = updated;
    saveDatabase(db);
    res.json(updated);
  });

  app.post('/api/licenses/:id/renew', (req, res) => {
    const { id } = req.params;
    const { feeAmount, receiptNumber, officerName, note, renewedAt } = req.body as {
      feeAmount?: number;
      receiptNumber?: string;
      officerName?: string;
      note?: string;
      renewedAt?: string;
    };

    const db = ensureDatabase();
    const idx = db.licenses.findIndex((item) => item.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'ไม่พบข้อมูลใบอนุญาต' });
      return;
    }

    const existing = db.licenses[idx];
    const renewalDate = renewedAt || new Date().toISOString().slice(0, 10);
    // หากยังไม่หมดอายุ ให้ต่อจากวันหมดอายุเดิม + 1 ปี มิฉะนั้นให้นับจากวันที่ยื่นต่ออายุ
    const baseStart = existing.expiryDate > renewalDate ? existing.expiryDate : renewalDate;
    const startParts = baseStart.split('-').map(Number);
    const nextStartDate = new Date(Date.UTC(startParts[0], startParts[1] - 1, startParts[2]));
    if (existing.expiryDate > renewalDate) {
      nextStartDate.setUTCDate(nextStartDate.getUTCDate() + 1);
    }
    const nextStartIso = `${nextStartDate.getUTCFullYear()}-${String(nextStartDate.getUTCMonth() + 1).padStart(2, '0')}-${String(nextStartDate.getUTCDate()).padStart(2, '0')}`;
    const newExpiryDate = calculateLicenseExpiryDate(nextStartIso, 1);

    const renewalEntry: RenewalRecord = {
      id: `ren-${Date.now()}`,
      renewedAt: renewalDate,
      previousExpiryDate: existing.expiryDate,
      newExpiryDate,
      feeAmount: Number(feeAmount) || existing.feeAmount,
      receiptNumber: receiptNumber?.trim() || `RN-${Date.now().toString().slice(-5)}`,
      officerName: officerName?.trim() || 'เจ้าพนักงานสาธารณสุข',
      note: note?.trim() || 'ต่ออายุใบอนุญาตประจำปี',
    };

    const updated: LicenseRecord = {
      ...existing,
      issueDate: renewalDate,
      expiryDate: newExpiryDate,
      feeAmount: renewalEntry.feeAmount,
      receiptNumber: renewalEntry.receiptNumber,
      status: computeLicenseStatus(newExpiryDate, 'active'),
      renewalHistory: [renewalEntry, ...(existing.renewalHistory || [])],
      updatedAt: new Date().toISOString(),
    };

    db.licenses[idx] = updated;
    saveDatabase(db);
    res.json(updated);
  });

  app.post('/api/licenses/:id/inspections', (req, res) => {
    const { id } = req.params;
    const body = req.body as Omit<InspectionRecord, 'id'> & { approveLicense?: boolean };

    const db = ensureDatabase();
    const idx = db.licenses.findIndex((item) => item.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'ไม่พบข้อมูลใบอนุญาต' });
      return;
    }

    const existing = db.licenses[idx];
    const inspection: InspectionRecord = {
      id: `ins-${Date.now()}`,
      inspectionDate: body.inspectionDate || new Date().toISOString().slice(0, 10),
      inspectorName: body.inspectorName?.trim() || 'เจ้าพนักงานสาธารณสุข',
      inspectorPosition: body.inspectorPosition?.trim() || 'นักวิชาการสุขาภิบาล',
      totalScore: Number(body.totalScore) || 0,
      maxScore: Number(body.maxScore) || 100,
      passed: Boolean(body.passed),
      items: Array.isArray(body.items) ? body.items : [],
      notes: body.notes?.trim() || '',
      correctiveActionDeadline: body.correctiveActionDeadline,
    };

    const nextStatus =
      body.approveLicense && inspection.passed && existing.status === 'pending_inspection'
        ? computeLicenseStatus(existing.expiryDate, 'active')
        : existing.status;

    const updated: LicenseRecord = {
      ...existing,
      status: nextStatus,
      inspectionHistory: [inspection, ...(existing.inspectionHistory || [])],
      updatedAt: new Date().toISOString(),
    };

    db.licenses[idx] = updated;
    saveDatabase(db);
    res.json(updated);
  });

  app.delete('/api/licenses/:id', (req, res) => {
    const { id } = req.params;
    const db = ensureDatabase();
    const before = db.licenses.length;
    db.licenses = db.licenses.filter((item) => item.id !== id);
    if (db.licenses.length === before) {
      res.status(404).json({ error: 'ไม่พบข้อมูลใบอนุญาต' });
      return;
    }
    saveDatabase(db);
    res.json({ ok: true });
  });

  app.put('/api/settings', (req, res) => {
    const body = req.body as Partial<OrganizationSettings>;
    const db = ensureDatabase();
    db.settings = {
      ...db.settings,
      ...body,
    };
    saveDatabase(db);
    res.json(db.settings);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Public Health Licensing Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
