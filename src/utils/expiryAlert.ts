import type { LicenseRecord, LicenseStatus } from '../types/license.ts';

export type AlertUrgencyLevel = 'expired' | 'critical_7d' | 'warning_30d' | 'normal';

export interface ExpiryEvaluation {
  licenseId: string;
  remainingDays: number;
  urgency: AlertUrgencyLevel;
  shouldAlert: boolean;
  message: string;
  recommendedAction: string;
  calculatedStatus: LicenseStatus;
}

export interface ExpiryAlertSummary {
  expiredCount: number;
  critical7dCount: number;
  warning30dCount: number;
  totalAlertCount: number;
  alerts: Array<{
    license: LicenseRecord;
    evaluation: ExpiryEvaluation;
  }>;
}

/**
 * คำนวณวันหมดอายุใบอนุญาตตาม พ.ร.บ. การสาธารณสุข พ.ศ. 2535
 * มาตรา 55: ใบอนุญาตมีอายุ 1 ปี นับแต่วันที่ออกใบอนุญาต (สิ้นอายุก่อนวันครบรอบปีถัดไป 1 วัน)
 * เช่น ออกวันที่ 1 มกราคม 2569 -> หมดอายุวันที่ 31 ธันวาคม 2569
 */
export function calculateLicenseExpiryDate(
  issueDateIso: string,
  durationYears = 1
): string {
  if (!issueDateIso || !/^\d{4}-\d{2}-\d{2}$/.test(issueDateIso)) {
    return '';
  }
  const [y, m, d] = issueDateIso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(date.getTime())) return '';

  // บวกจำนวนปี และลบ 1 วันเพื่อให้ครบระยะเวลาอนุญาต 1 ปีบริบูรณ์
  date.setUTCFullYear(date.getUTCFullYear() + durationYears);
  date.setUTCDate(date.getUTCDate() - 1);

  const outYear = date.getUTCFullYear();
  const outMonth = String(date.getUTCMonth() + 1).padStart(2, '0');
  const outDay = String(date.getUTCDate()).padStart(2, '0');
  return `${outYear}-${outMonth}-${outDay}`;
}

/**
 * คำนวณจำนวนวันคงเหลือจนถึงวันหมดอายุ (ค่าติดลบหมายถึงหมดอายุแล้วกี่วัน)
 */
export function calculateRemainingDays(
  expiryDateIso: string,
  referenceDateIso = getLocalTodayIso()
): number {
  if (!expiryDateIso || !/^\d{4}-\d{2}-\d{2}$/.test(expiryDateIso)) {
    return 0;
  }
  const [ey, em, ed] = expiryDateIso.split('-').map(Number);
  const [ry, rm, rd] = referenceDateIso.split('-').map(Number);

  const expUtc = Date.UTC(ey, em - 1, ed);
  const refUtc = Date.UTC(ry, rm - 1, rd);
  return Math.round((expUtc - refUtc) / (1000 * 60 * 60 * 24));
}

export function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * ประเมินสถานะการแจ้งเตือนล่วงหน้า 30 วันก่อนหมดอายุสำหรับใบอนุญาต 1 รายการ
 */
export function evaluateLicenseExpiry(
  license: LicenseRecord,
  warningWindowDays = 30,
  referenceDateIso = getLocalTodayIso()
): ExpiryEvaluation {
  if (license.status === 'revoked') {
    return {
      licenseId: license.id,
      remainingDays: calculateRemainingDays(license.expiryDate, referenceDateIso),
      urgency: 'normal',
      shouldAlert: false,
      message: 'ใบอนุญาตถูกพักใช้หรือเพิกถอน',
      recommendedAction: 'งดการต่ออายุจนกว่าจะมีคำสั่งเพิกถอนการพักใช้',
      calculatedStatus: 'revoked',
    };
  }

  const remainingDays = calculateRemainingDays(license.expiryDate, referenceDateIso);

  if (remainingDays < 0) {
    const overdueDays = Math.abs(remainingDays);
    return {
      licenseId: license.id,
      remainingDays,
      urgency: 'expired',
      shouldAlert: true,
      message: `หมดอายุแล้ว ${overdueDays} วัน`,
      recommendedAction: 'ออกหนังสือเตือนและให้ผู้ประกอบการยื่นต่ออายุพร้อมชำระค่าปรับ/ค่าธรรมเนียมเพิ่มตามมาตรา 65',
      calculatedStatus: 'expired',
    };
  }

  if (remainingDays <= 7) {
    return {
      licenseId: license.id,
      remainingDays,
      urgency: 'critical_7d',
      shouldAlert: true,
      message: remainingDays === 0 ? 'หมดอายุวันนี้' : `เร่งด่วน: เหลืออีก ${remainingDays} วัน`,
      recommendedAction: 'ติดต่อผู้ประกอบการโดยด่วนเพื่อยื่นคำขอต่ออายุก่อนใบอนุญาตสิ้นอายุ',
      calculatedStatus: license.status === 'pending_inspection' ? 'pending_inspection' : 'expiring_soon',
    };
  }

  if (remainingDays <= warningWindowDays) {
    return {
      licenseId: license.id,
      remainingDays,
      urgency: 'warning_30d',
      shouldAlert: true,
      message: `ใกล้หมดอายุใน ${remainingDays} วัน`,
      recommendedAction: 'ส่งหนังสือแจ้งเตือนล่วงหน้า 30 วัน และนัดตรวจประเมินสุขลักษณะประจำปี',
      calculatedStatus: license.status === 'pending_inspection' ? 'pending_inspection' : 'expiring_soon',
    };
  }

  return {
    licenseId: license.id,
    remainingDays,
    urgency: 'normal',
    shouldAlert: false,
    message: `มีผลบังคับใช้อีก ${remainingDays} วัน`,
    recommendedAction: 'ติดตามตรวจสุขลักษณะตามรอบปกติ',
    calculatedStatus: license.status === 'pending_inspection' ? 'pending_inspection' : 'active',
  };
}

/**
 * สร้างคิวแจ้งเตือนล่วงหน้า 30 วันสำหรับใบอนุญาตทั้งหมด เรียงตามความเร่งด่วน (วันเหลือน้อยที่สุดขึ้นก่อน)
 */
export function buildExpiryAlertSummary(
  licenses: LicenseRecord[],
  warningWindowDays = 30,
  referenceDateIso = getLocalTodayIso()
): ExpiryAlertSummary {
  let expiredCount = 0;
  let critical7dCount = 0;
  let warning30dCount = 0;

  const alerts: Array<{ license: LicenseRecord; evaluation: ExpiryEvaluation }> = [];

  for (const license of licenses) {
    const evaluation = evaluateLicenseExpiry(license, warningWindowDays, referenceDateIso);
    if (!evaluation.shouldAlert) continue;

    if (evaluation.urgency === 'expired') expiredCount += 1;
    else if (evaluation.urgency === 'critical_7d') critical7dCount += 1;
    else if (evaluation.urgency === 'warning_30d') warning30dCount += 1;

    alerts.push({ license, evaluation });
  }

  alerts.sort((a, b) => a.evaluation.remainingDays - b.evaluation.remainingDays);

  return {
    expiredCount,
    critical7dCount,
    warning30dCount,
    totalAlertCount: alerts.length,
    alerts,
  };
}
