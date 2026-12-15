/**
 * The starting list of categories and items.
 *
 * Generated from the live database by db/dump-seed.ts — edit the list in the
 * site, then re-run `npm run db:dump-seed` rather than editing this by hand.
 * Shared by db/setup.ts and any migration, so the two can never drift apart.
 * Prices are estimate ranges, not quotes; items still waiting on a quote sit
 * at 0.
 */
export type SeedItem = {
  name: string;
  detail?: string;
  min?: number;
  max?: number;
  /** Who pays; defaults to the category's payer. */
  payer?: "PAM" | "POP";
  paid?: boolean;
};

export type SeedCategory = {
  name: string;
  note?: string;
  /** Who pays; defaults to PAM. */
  payer?: "PAM" | "POP";
  items: SeedItem[];
};

export const seed: SeedCategory[] = [
  {
    name: "งานเตรียมพื้นที่ + ฐานราก",
    items: [
      {
        name: "หินถม+แม็คโครเตรียมพื้นที่",
        detail: "หินถมสิบล้อ 6เที่ยว+แม็คโคร+รถไถดัน",
        min: 14000,
        paid: true,
      },
      {
        name: "เหล็กเสา+หินปูนทรายเทฟุตติ้งตอหม้อ",
        detail: "ผูกเหล็กเสาตอม่อ+ฐานแผ่ เทปูนฟุตติ้งเสา อื่นๆ",
        min: 8700,
        paid: true,
      },
    ],
  },
  {
    name: "งานโครงสร้างเหล็ก",
    items: [
      {
        name: "เสา +เหล็กพื้น+โครงหลังคา",
        detail: "เสาเหล็ก 4*4*2.3มิล 8*1130=9040\nเหล็กกล่อง 4*4*2.0มิล  21*800=16800\nเหล็กกล่อง 3*1.5*2.0 มิล 20*550=11000\nเหล็กกล่อง 3*1.5*1.5มิล 40*350=14000\nลวดเชื่อม+ใบตัด +น๊อต",
        min: 45710,
        paid: true,
      },
      { name: "ซื้อเหล็กเพิ่มเติม 1", min: 11995, paid: true },
    ],
  },
  {
    name: "งานหลังคา",
    note: "~79 ตร.ม. — จั่วไม่สมมาตร ~32° ฝั่งเดค / ~17° ฝั่งหลัง สัน ~3.65 ม. จากพื้น (ประมาณจากรูปโครงจริง รอวัด)",
    items: [
      {
        name: "เมทัลชีทติดฉนวน PU 25 มม.ท้องลายไม้",
        detail: "หลังคาเมทัลชีทpu +ครอบข้าง+ครอบจั่วน๊อตสกรู\nเนื้อที่ประมาน 82ตร.ม.",
        min: 30900,
      },
      { name: "รางน้ำ + ตะเข้ + ท่อลง" },
      {
        name: "เชิงชาย",
        detail: "ลบมุมหน้า 6*400 8แผ่น = 1480\nลบมุม 300 4แผ่น = 548\nสกรูยึดไม้ฝา/โครงเหล็ก มีปีก 2กล่อง = 390\nสกรูยิงไม้ฝาเข้าโครงเหล็ก 3กล่อง = 690\nค่าขนส่ง 320",
        min: 3428,
        paid: true,
      },
    ],
  },
  {
    name: "ระเบียงไม้",
    items: [
      {
        name: "ไม้ปูพื้นระเบียง",
        detail: "แผ่นพื้น เฌอร่า เซาะร่องวี 120*240*1.6 8แผ่น*769",
        min: 6152,
        paid: true,
      },
      { name: "บันได 2 ฝั่ง เหนือ ใต้" },
    ],
  },
  {
    name: "ประตู–หน้าต่าง–กระจก",
    note: "ประตูเลื้อ",
    items: [
      { name: "ประตูกระจกบานเลื่อน 4 ช่อง", detail: "200*280", min: 13890 },
      {
        name: "หน้าต่าง",
        detail: "100*100    =1790+มุ้ง400=2200\n180*110=    3490+มุ้ง400=3900",
        min: 6100,
      },
      { name: "ประตูห้องน้ำ", detail: "80*200", min: 3000 },
      { name: "ช่องระบาย", detail: "ขนาด35*40  690 +มุ้ง=800", min: 1300 },
      { name: "มัดจำไปก่อนแล้ว 13,000", detail: "จ่ายครบค่อยมาลบรายการนี้" },
    ],
  },
  {
    name: "งานพื้น",
    note: "ผังล่าสุด 400 × 960 ซม. — ห้องนั่งเล่น 35.4 + ห้องน้ำ 3.0 ตร.ม.",
    items: [
      {
        name: "แผ่นพื้น เฌอร่า ผิวเรียบ",
        detail: "สมาร์บอร์ด 18มิลพื้นห้อง +ห้องน้ำ 14แผ่น*755บาท",
        min: 10570,
        paid: true,
      },
      {
        name: "กระเบื้องยางปูพื้น",
        detail: "35.4 ตร.ม. ตามผัง — เลือกผิวด้าน (matte) สีอ่อน ผิวมันจะสะท้อนแสงจากผนังกระจกแยงตาตอนบ่าย",
        min: 18500,
      },
      { name: "บัวเชิงผนัง", min: 2000 },
    ],
  },
  {
    name: "งานผนัง",
    note: "~54 ตร.ม. — ผนังเบาไฟเบอร์ซีเมนต์ · ฝ้า 2.40 ม. บวกหน้าจั่วสองด้าน หักช่องเปิด ~16 ตร.ม.",
    items: [
      {
        name: "ผนังเบาไฟเบอร์ซีเมนต์",
        detail: "สมาร์บรอด6มิล 36แผ่น*203= 7308\nสมาร์บอร์ด 8มิล30แผ่น*268=8040",
        min: 15348,
        paid: true,
      },
      { name: "เหล็กโครงผนัง", min: 10000 },
      {
        name: "สี ครั้งที่ 1",
        detail: "สีน้ำมัน, สีรองพื้นโลหะ, สีรองพื้น, สีภายนอก, สีภายใน",
        min: 10465,
        paid: true,
      },
    ],
  },
  {
    name: "งานไฟฟ้า",
    items: [
      { name: "ตู้ Consumer Unit + เบรกเกอร์", min: 1500 },
      { name: "เดินสาย + ท่อร้อยสาย", detail: "3000", min: 3000 },
      { name: "ปลั๊ก + สวิตช์", min: 2000 },
    ],
  },
  {
    name: "งานระบบน้ำ + ห้องน้ำ",
    note: "3.0 ตร.ม. ตามผังล่าสุด (200 × 150 ซม.)",
    items: [
      { name: "ท่อน้ำดี + ท่อน้ำทิ้ง", min: 2000 },
      { name: "บ่อเกรอะ / ถังบำบัด", min: 2000 },
      { name: "สุขภัณฑ์", min: 2000 },
      { name: "อ่างล้างหน้า", min: 1874, paid: true },
      { name: "กระจก", min: 307, paid: true },
      { name: "กระเบื้องผนัง/พื้นห้องน้ำ", min: 12000 },
      { name: "สายฉีดชำระ", min: 399, paid: true },
      { name: "พัดลมดูดอากาศ" },
    ],
  },
  {
    name: "เฟอร์นิเจอร์",
    items: [
      { name: "โซฟา", min: 20190 },
      { name: "โต๊ะกินข้าว 2ม* 1ม. + เก้าอี้", min: 16000, paid: true },
      { name: "ตู้เย็น", detail: "5.3Q", min: 3000 },
      { name: "อาร์มแชร์", min: 5380, paid: true },
      { name: "เค้าเตอร์อ่างล้างจาน", min: 4150, paid: true },
      { name: "TV Xiaomi A Pro QLED 55\"", min: 6387, paid: true },
      { name: "โคมไฟ", detail: "2 ดวง", min: 2229, paid: true },
      { name: "ผ้าม่าน", detail: "ทึกแสง(2)+ใส(1)", min: 3370, paid: true },
      { name: "ชั้นวางทีวี", detail: "2m", min: 1616, paid: true },
      { name: "ซิงล้างจาน", min: 990, paid: true },
    ],
  },
  {
    name: "แอร์",
    note: "ห้อง 35.4 ตร.ม. โหลดทั้งห้อง ~30,000 BTU / แผนแบ่งโซนโซฟา 18,000–24,000",
    items: [
      { name: "แอร์ Xiaomi 22,000 BTU อินเวอร์เตอร์", min: 15532, paid: true },
      {
        name: "ค่าติดตั้ง + ท่อน้ำยา + ราง",
        detail: "ติดผนังยาวฝั่งขวา ห่างผนังครัว 6.0–7.0 ม. เป่าขวางห้อง ไม่เป่าลงหัวคนนอน",
        min: 2000,
      },
    ],
  },
  {
    name: "เบ็ดเตล็ด",
    items: [
    ],
  },
];
