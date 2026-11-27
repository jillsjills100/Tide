import type {
  HazardousGroupDef,
  InspectionCriterionDef,
  LicenseCategory,
  LicenseFormCode,
  LicenseStatus,
} from '../types/license.ts';

export const LICENSE_CATEGORY_META: Record<
  LicenseCategory,
  {
    label: string;
    shortLabel: string;
    formCode: LicenseFormCode;
    legalSection: string;
    documentTitle: string;
    defaultPrefix: string;
  }
> = {
  food_storage_license: {
    label: 'ใบอนุญาตจัดตั้งสถานที่สะสมอาหาร (พื้นที่เกิน 200 ตร.ม.)',
    shortLabel: 'สะสมอาหาร (>200 ตร.ม.)',
    formCode: 'สอ.2',
    legalSection: 'มาตรา 38 แห่งพระราชบัญญัติการสาธารณสุข พ.ศ. 2535 และที่แก้ไขเพิ่มเติม',
    documentTitle: 'ใบอนุญาตจัดตั้งสถานที่สะสมอาหาร',
    defaultPrefix: 'สอ.',
  },
  food_selling_license: {
    label: 'ใบอนุญาตจัดตั้งสถานที่จำหน่ายอาหาร (พื้นที่เกิน 200 ตร.ม.)',
    shortLabel: 'จำหน่ายอาหาร (>200 ตร.ม.)',
    formCode: 'สอ.2',
    legalSection: 'มาตรา 38 แห่งพระราชบัญญัติการสาธารณสุข พ.ศ. 2535 และที่แก้ไขเพิ่มเติม',
    documentTitle: 'ใบอนุญาตจัดตั้งสถานที่จำหน่ายอาหาร',
    defaultPrefix: 'สอ.',
  },
  food_notification: {
    label: 'หนังสือรับรองการแจ้งสถานที่จำหน่าย/สะสมอาหาร (ไม่เกิน 200 ตร.ม.)',
    shortLabel: 'หนังสือรับรองฯ (≤200 ตร.ม.)',
    formCode: 'สอ.4',
    legalSection: 'มาตรา 38 วรรคสอง แห่งพระราชบัญญัติการสาธารณสุข พ.ศ. 2535 และที่แก้ไขเพิ่มเติม',
    documentTitle: 'หนังสือรับรองการแจ้งการจัดตั้งสถานที่จำหน่ายอาหารหรือสถานที่สะสมอาหาร',
    defaultPrefix: 'รจ.',
  },
  hazardous_business: {
    label: 'ใบอนุญาตประกอบกิจการที่เป็นอันตรายต่อสุขภาพ',
    shortLabel: 'กิจการที่เป็นอันตรายฯ',
    formCode: 'อภ.2',
    legalSection: 'มาตรา 33 แห่งพระราชบัญญัติการสาธารณสุข พ.ศ. 2535 และที่แก้ไขเพิ่มเติม',
    documentTitle: 'ใบอนุญาตประกอบกิจการที่เป็นอันตรายต่อสุขภาพ',
    defaultPrefix: 'อภ.',
  },
};

export const LICENSE_STATUS_META: Record<
  LicenseStatus,
  {
    label: string;
    toneClass: string;
    dotColor: string;
  }
> = {
  active: {
    label: 'มีผลบังคับใช้',
    toneClass: 'text-emerald-700 bg-emerald-50/70 border-emerald-200',
    dotColor: 'text-emerald-700',
  },
  expiring_soon: {
    label: 'ใกล้หมดอายุ (≤30 วัน)',
    toneClass: 'text-amber-700 bg-amber-50/70 border-amber-200',
    dotColor: 'text-amber-700',
  },
  expired: {
    label: 'หมดอายุ / รอต่ออายุ',
    toneClass: 'text-red-700 bg-red-50/70 border-red-200',
    dotColor: 'text-red-700',
  },
  pending_inspection: {
    label: 'รอตรวจประเมินสุขลักษณะ',
    toneClass: 'text-blue-700 bg-blue-50/70 border-blue-200',
    dotColor: 'text-blue-700',
  },
  revoked: {
    label: 'พักใช้ / เพิกถอน',
    toneClass: 'text-slate-700 bg-slate-100 border-slate-300',
    dotColor: 'text-slate-700',
  },
};

// 13 กลุ่มกิจการตามประกาศกระทรวงสาธารณสุข เรื่อง กิจการที่เป็นอันตรายต่อสุขภาพ พ.ศ. 2558 และที่แก้ไขเพิ่มเติม
export const HAZARDOUS_BUSINESS_GROUPS: HazardousGroupDef[] = [
  {
    id: '1',
    code: 'กลุ่มที่ 1',
    title: 'กิจการที่เกี่ยวกับการเลี้ยงสัตว์',
    description: 'การเลี้ยงสัตว์บก สัตว์ปีก สัตว์น้ำ หรือสัตว์เลื้อยคลานเพื่อการค้าหรือจำนวนเกินเกณฑ์',
    examples: ['ฟาร์มเลี้ยงสุกร', 'ฟาร์มเลี้ยงไก่/เป็ด', 'การเลี้ยงสุนัข/แมวเพื่อการค้า', 'บ่อเลี้ยงปลา/กุ้ง'],
    baseFeePerTier: 1500,
  },
  {
    id: '2',
    code: 'กลุ่มที่ 2',
    title: 'กิจการที่เกี่ยวกับสัตว์และผลิตภัณฑ์',
    description: 'การฆ่าสัตว์ การชำแหละ การแปรรูปหนัง ขน กระดูก หรือผลิตภัณฑ์จากสัตว์',
    examples: ['โรงฆ่าสัตว์', 'สถานที่ชำแหละเนื้อสัตว์', 'การตาก/ฟอกหนังสัตว์', 'การผลิตอาหารสัตว์จากซากสัตว์'],
    baseFeePerTier: 2000,
  },
  {
    id: '3',
    code: 'กลุ่มที่ 3',
    title: 'กิจการที่เกี่ยวกับอาหาร เครื่องดื่ม น้ำดื่ม',
    description: 'การผลิต แปรรูป บรรจุ ห้องเย็น น้ำแข็ง น้ำดื่ม ไอศกรีม ขนมปัง หรือกิจการโรงสีข้าว',
    examples: ['โรงงานผลิตน้ำดื่มบรรจุขวด', 'โรงผลิตน้ำแข็ง', 'โรงสีข้าว', 'เบเกอรี่ใช้เครื่องจักร', 'ห้องเย็นเก็บอาหาร'],
    baseFeePerTier: 1500,
  },
  {
    id: '4',
    code: 'กลุ่มที่ 4',
    title: 'กิจการที่เกี่ยวกับยา เวชภัณฑ์ อุปกรณ์การแพทย์ เครื่องสำอาง',
    description: 'การผลิต ผสม บรรจุ ยาแผนปัจจุบัน ยาสมุนไพร เครื่องสำอาง ผลิตภัณฑ์ทำความสะอาด',
    examples: ['ผลิตเครื่องสำอาง/สบู่', 'ผลิตยาสมุนไพร', 'ผลิตน้ำยาล้างจาน/ผงซักฟอก'],
    baseFeePerTier: 2000,
  },
  {
    id: '5',
    code: 'กลุ่มที่ 5',
    title: 'กิจการที่เกี่ยวกับการเกษตร',
    description: 'การผลิตปุ๋ย การรมควันพืช การอัดฟาง การแปรรูปยางพารา มันสำปะหลัง ปาล์มน้ำมัน',
    examples: ['ลานตากมันสำปะหลัง', 'โรงงานทำปุ๋ยหมัก/ปุ๋ยอินทรีย์', 'สถานที่รับซื้อและอัดก้อนยางพารา'],
    baseFeePerTier: 2000,
  },
  {
    id: '6',
    code: 'กลุ่มที่ 6',
    title: 'กิจการที่เกี่ยวกับโลหะหรือแร่',
    description: 'การหลอม หล่อ กลึง เชื่อม เจียระไน ชุบโลหะ หรือเคาะพ่นสีโลหะ',
    examples: ['โรงกลึงและเชื่อมโลหะ', 'อู่เคาะพ่นสี', 'การชุบโลหะด้วยไฟฟ้า', 'การทำประตูเหล็กดัด/อลูมิเนียม'],
    baseFeePerTier: 2000,
  },
  {
    id: '7',
    code: 'กลุ่มที่ 7',
    title: 'กิจการที่เกี่ยวกับยานยนต์ เครื่องจักร หรือเครื่องกล',
    description: 'การซ่อมแซม บำรุงรักษา ล้างอัดฉีด พ่นกันสนิม ต่อตัวถังรถยนต์หรือเรือ',
    examples: ['อู่ซ่อมรถยนต์/จักรยานยนต์', 'ศูนย์บริการเปลี่ยนถ่ายน้ำมันเครื่อง', 'คาร์แคร์ล้างอัดฉีด', 'ร้านปะยาง'],
    baseFeePerTier: 1500,
  },
  {
    id: '8',
    code: 'กลุ่มที่ 8',
    title: 'กิจการที่เกี่ยวกับไม้หรือกระดาษ',
    description: 'การเลื่อย ไส อบ ชุบน้ำยา แปรรูปไม้ ทำเฟอร์นิเจอร์ หรือผลิตเยื่อกระดาษ',
    examples: ['โรงงานทำเฟอร์นิเจอร์ไม้', 'โรงเลื่อยไม้/ค้าไม้แปรรูป', 'โรงพิมพ์ที่ใช้เครื่องจักร', 'ผลิตกล่องกระดาษ'],
    baseFeePerTier: 2000,
  },
  {
    id: '9',
    code: 'กลุ่มที่ 9',
    title: 'กิจการที่เกี่ยวกับการบริการ',
    description: 'กิจการดูแลสุขภาพ สปา เสริมสวย ฟิตเนส ตู้เกม คาราโอเกะ สถานบริการน้ำมัน ซักรีด',
    examples: ['ร้านเสริมสวย/ตัดผม', 'กิจการสปา/นวดเพื่อสุขภาพ', 'ฟิตเนส/สถานออกกำลังกาย', 'ร้านซักอบรีด', 'หอพัก/อพาร์ตเมนต์'],
    baseFeePerTier: 1000,
  },
  {
    id: '10',
    code: 'กลุ่มที่ 10',
    title: 'กิจการที่เกี่ยวกับสิ่งทอ',
    description: 'การปั่น ทอ ย้อม ฟอก พิมพ์ผ้า หรือการตัดเย็บเสื้อผ้าที่ใช้เครื่องจักร',
    examples: ['โรงงานตัดเย็บเสื้อผ้า', 'กิจการฟอกย้อมผ้า/สกรีนผ้า', 'การทอผ้าด้วยเครื่องจักร'],
    baseFeePerTier: 1500,
  },
  {
    id: '11',
    code: 'กลุ่มที่ 11',
    title: 'กิจการที่เกี่ยวกับหิน ดิน ทราย ซีเมนต์ หรือวัตถุที่คล้ายคลึง',
    description: 'การบด โม่ ผสมคอนกรีต ผลิตอิฐบล็อก กระเบื้อง เครื่องปั้นดินเผา ท่าทราย',
    examples: ['แพลนท์ปูน/ผสมคอนกรีต', 'โรงงานผลิตอิฐบล็อก/ท่อซีเมนต์', 'ร้านจำหน่ายหิน ดิน ทราย', 'ตัดเจียรหินแกรนิต'],
    baseFeePerTier: 2500,
  },
  {
    id: '12',
    code: 'กลุ่มที่ 12',
    title: 'กิจการที่เกี่ยวกับปิโตรเลียม ถ่านหิน สารเคมี',
    description: 'สถานีบริการน้ำมัน ก๊าซปิโตรเลียมเหลว การผลิต/เก็บ/จำหน่ายสารเคมี สี ทินเนอร์ พลาสติก',
    examples: ['สถานีบริการน้ำมันเชื้อเพลิง', 'โรงบรรจุ/จำหน่ายก๊าซหุงต้ม (LPG)', 'โรงงานผลิตพลาสติก', 'คลังเก็บสารเคมี'],
    baseFeePerTier: 3000,
  },
  {
    id: '13',
    code: 'กลุ่มที่ 13',
    title: 'กิจการอื่น ๆ',
    description: 'การรับซื้อของเก่า รีไซเคิล การเผาถ่าน ห้องปฏิบัติการทางการแพทย์ หรือกิจการตามประกาศท้องถิ่น',
    examples: ['ร้านรับซื้อของเก่า/คัดแยกขยะรีไซเคิล', 'การผลิตเทียน/ธูป', 'คลินิก/ห้องปฏิบัติการตรวจวิเคราะห์'],
    baseFeePerTier: 1500,
  },
];

export const FOOD_SANITATION_CRITERIA: InspectionCriterionDef[] = [
  { id: 'f1', category: 'สถานที่และสิ่งแวดล้อม', label: 'พื้น ผนัง เพดาน สะอาด มั่นคง ไม่ชำรุด และทำความสะอาดได้ง่าย', weight: 10 },
  { id: 'f2', category: 'สถานที่และสิ่งแวดล้อม', label: 'มีการระบายอากาศและแสงสว่างเพียงพอ ไม่มีกลิ่นอับหรือควันรบกวน', weight: 10 },
  { id: 'f3', category: 'การจัดเก็บและสุขลักษณะอาหาร', label: 'จัดเก็บอาหาร/วัตถุดิบสูงจากพื้นอย่างน้อย 60 ซม. แยกอาหารสดและอาหารปรุงสุก', weight: 15 },
  { id: 'f4', category: 'การจัดเก็บและสุขลักษณะอาหาร', label: 'การควบคุมอุณหภูมิ (ตู้เย็น ≤ 5°C / ตู้แช่แข็ง ≤ -18°C) และมีป้ายวันหมดอายุชัดเจน', weight: 15 },
  { id: 'f5', category: 'การจัดเก็บและสุขลักษณะอาหาร', label: 'ภาชนะอุปกรณ์สะอาด ปลอดภัย ล้างด้วยน้ำยาล้างจานและคว่ำในที่โปร่งสะอาด', weight: 10 },
  { id: 'f6', category: 'น้ำใช้ ขยะ และน้ำเสีย', label: 'น้ำใช้สะอาดได้มาตรฐาน มีถังดักไขมันและระบบบำบัดน้ำเสียก่อนระบายออก', weight: 15 },
  { id: 'f7', category: 'น้ำใช้ ขยะ และน้ำเสีย', label: 'ถังขยะมีฝาปิดมิดชิด มีถุงรองรับ และคัดแยกมูลฝอยอย่างถูกสุขลักษณะ', weight: 10 },
  { id: 'f8', category: 'ผู้สัมผัสอาหารและสัตว์พาหะ', label: 'ผู้สัมผัสอาหารสวมผ้ากันเปื้อน หมวกคลุมผม และผ่านการอบรมสุขาภิบาลอาหาร', weight: 10 },
  { id: 'f9', category: 'ผู้สัมผัสอาหารและสัตว์พาหะ', label: 'มีมาตรการป้องกันสัตว์และแมลงนำโรค (มุ้งลวด/ตาข่าย/กับดัก) ไม่พบร่องรอยสัตว์พาหะ', weight: 5 },
];

export const HAZARDOUS_SANITATION_CRITERIA: InspectionCriterionDef[] = [
  { id: 'h1', category: 'สถานที่และอาคารประกอบการ', label: 'อาคารสถานที่มั่นคง แข็งแรง เหมาะสมกับประเภทกิจการ และไม่ก่อเหตุรำคาญต่อชุมชน', weight: 15 },
  { id: 'h2', category: 'การควบคุมมลพิษและสิ่งแวดล้อม', label: 'มีระบบบำบัดน้ำเสีย ดักไขมัน/น้ำมัน หรือกักเก็บสารเคมีไม่ให้รั่วไหลสู่ท่อสาธารณะ', weight: 15 },
  { id: 'h3', category: 'การควบคุมมลพิษและสิ่งแวดล้อม', label: 'มีการควบคุมฝุ่นละออง ไอระเหย กลิ่น และระดับเสียงไม่เกินเกณฑ์มาตรฐาน (≤ 70 dBA นอกเขต)', weight: 15 },
  { id: 'h4', category: 'การจัดการมูลฝอยและของเสียอันตราย', label: 'คัดแยกขยะทั่วไปและของเสียอันตราย (น้ำมันเครื่อง/สารเคมี/เศษโลหะ) ส่งกำจัดอย่างถูกต้อง', weight: 15 },
  { id: 'h5', category: 'ความปลอดภัยและอาชีวอนามัย', label: 'มีอุปกรณ์ป้องกันอันตรายส่วนบุคคล (PPE) เช่น หน้ากาก ถุงมือ แว่นตา ให้ผู้ปฏิบัติงานใช้ครบถ้วน', weight: 10 },
  { id: 'h6', category: 'ความปลอดภัยและอาชีวอนามัย', label: 'เครื่องจักรกลมีฝาครอบป้องกันอันตราย ระบบไฟฟ้าเดินสายปลอดภัยและมีสายดิน', weight: 10 },
  { id: 'h7', category: 'การป้องกันอัคคีภัยและเหตุฉุกเฉิน', label: 'ติดตั้งเครื่องดับเพลิงเคมีแห้งพร้อมใช้งานในจุดที่มองเห็นชัดเจน (อย่างน้อย 1 เครื่อง/100 ตร.ม.)', weight: 10 },
  { id: 'h8', category: 'การป้องกันอัคคีภัยและเหตุฉุกเฉิน', label: 'ทางเดินฉุกเฉินปลอดโปร่ง มีชุดปฐมพยาบาลเบื้องต้น และป้ายเตือนอันตรายชัดเจน', weight: 10 },
];

/**
 * คำนวณค่าธรรมเนียมโดยประมาณตามบัญชีอัตราค่าธรรมเนียมท้ายกฎกระทรวง
 * และแนวทางข้อบัญญัติท้องถิ่น (พ.ร.บ. การสาธารณสุข พ.ศ. 2535)
 */
export function calculateRecommendedFee(params: {
  category: LicenseCategory;
  areaSqm: number;
  horsepower: number;
  workerCount: number;
  hazardousGroupId?: string;
}): { fee: number; breakdown: string } {
  const { category, areaSqm, horsepower, workerCount, hazardousGroupId } = params;
  const safeArea = Math.max(0, Number(areaSqm) || 0);
  const safeHp = Math.max(0, Number(horsepower) || 0);
  const safeWorkers = Math.max(0, Number(workerCount) || 0);

  if (category === 'food_notification') {
    // หนังสือรับรองการแจ้ง (พื้นที่ไม่เกิน 200 ตร.ม.) อัตราตามข้อบัญญัติ 100 - 1,000 บาท
    if (safeArea <= 50) return { fee: 300, breakdown: 'หนังสือรับรองการแจ้ง พื้นที่ไม่เกิน 50 ตร.ม.' };
    if (safeArea <= 100) return { fee: 500, breakdown: 'หนังสือรับรองการแจ้ง พื้นที่ 51–100 ตร.ม.' };
    return { fee: 1000, breakdown: 'หนังสือรับรองการแจ้ง พื้นที่ 101–200 ตร.ม.' };
  }

  if (category === 'food_storage_license' || category === 'food_selling_license') {
    // ใบอนุญาต (พื้นที่เกิน 200 ตร.ม.) อัตราสูงสุดตามกฎกระทรวงไม่เกิน 3,000 บาท/ปี
    if (safeArea <= 200) return { fee: 1500, breakdown: 'พื้นที่ไม่เกิน 200 ตร.ม. (กรณีออกเป็นใบอนุญาต)' };
    if (safeArea <= 400) return { fee: 2000, breakdown: 'ใบอนุญาตฯ พื้นที่ 201–400 ตร.ม.' };
    if (safeArea <= 800) return { fee: 2500, breakdown: 'ใบอนุญาตฯ พื้นที่ 401–800 ตร.ม.' };
    return { fee: 3000, breakdown: 'ใบอนุญาตฯ พื้นที่เกิน 800 ตร.ม. (อัตราเพดาน 3,000 บาท/ปี)' };
  }

  // กิจการที่เป็นอันตรายต่อสุขภาพ (อภ.2) สูงสุดไม่เกิน 10,000 บาท/ปี ตามกฎกระทรวง
  const group = HAZARDOUS_BUSINESS_GROUPS.find((g) => g.id === hazardousGroupId);
  const base = group ? group.baseFeePerTier : 1500;
  let hpAddon = 0;
  if (safeHp > 50) hpAddon = 3000;
  else if (safeHp > 20) hpAddon = 1500;
  else if (safeHp > 5) hpAddon = 500;

  let workerAddon = 0;
  if (safeWorkers > 50) workerAddon = 2500;
  else if (safeWorkers > 20) workerAddon = 1000;
  else if (safeWorkers > 10) workerAddon = 500;

  let areaAddon = 0;
  if (safeArea > 500) areaAddon = 1500;
  else if (safeArea > 200) areaAddon = 500;

  const total = Math.min(10000, base + hpAddon + workerAddon + areaAddon);
  return {
    fee: total,
    breakdown: `ฐาน${group ? group.code : 'กิจการอันตราย'} ${base.toLocaleString()} บ. + กำลังเครื่องจักร ${hpAddon.toLocaleString()} บ. + คนงาน ${workerAddon.toLocaleString()} บ. + พื้นที่ ${areaAddon.toLocaleString()} บ.`,
  };
}

const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

export function toThaiDigits(input: string | number): string {
  const thaiDigits = ['๐', '๑', '๒', '๓', '๔', '๕', '๖', '๗', '๘', '๙'];
  return String(input).replace(/\d/g, (d) => thaiDigits[Number(d)]);
}

export function formatThaiDateShort(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]) + 543;
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  return `${day} ${THAI_MONTHS_SHORT[monthIdx] || ''} ${year}`;
}

export function formatThaiDateParts(isoDate: string): { day: string; month: string; year: string } {
  if (!isoDate) return { day: '-', month: '-', year: '-' };
  const parts = isoDate.split('-');
  if (parts.length !== 3) return { day: '-', month: '-', year: '-' };
  const year = String(Number(parts[0]) + 543);
  const month = THAI_MONTHS_FULL[Number(parts[1]) - 1] || '';
  const day = String(Number(parts[2]));
  return { day, month, year };
}

export function formatThaiDateFull(isoDate: string, useThaiNumerals = false): string {
  const { day, month, year } = formatThaiDateParts(isoDate);
  const str = `${day} ${month} ${year}`;
  return useThaiNumerals ? toThaiDigits(str) : str;
}

export function addOneYearIso(isoDate: string): string {
  if (!isoDate) return '';
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  date.setFullYear(date.getFullYear() + 1);
  date.setDate(date.getDate() - 1); // ครบ 1 ปีบริบูรณ์ (เช่น 1 ม.ค. 69 ถึง 31 ธ.ค. 69)
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeLicenseStatus(
  expiryDate: string,
  currentStatus?: LicenseStatus,
  referenceDateIso = new Date().toISOString().slice(0, 10)
): LicenseStatus {
  if (currentStatus === 'revoked' || currentStatus === 'pending_inspection') {
    return currentStatus;
  }
  if (!expiryDate) return 'active';
  const ref = new Date(`${referenceDateIso}T00:00:00`).getTime();
  const exp = new Date(`${expiryDate}T00:00:00`).getTime();
  const diffDays = Math.ceil((exp - ref) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'expired';
  if (diffDays <= 30) return 'expiring_soon';
  return 'active';
}

export function daysUntilExpiry(
  expiryDate: string,
  referenceDateIso = new Date().toISOString().slice(0, 10)
): number {
  const ref = new Date(`${referenceDateIso}T00:00:00`).getTime();
  const exp = new Date(`${expiryDate}T00:00:00`).getTime();
  return Math.ceil((exp - ref) / (1000 * 60 * 60 * 24));
}
