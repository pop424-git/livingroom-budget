import type { Shot } from "@/components/ReferenceShots";
import ceilingDetail from "@/public/reference/ceiling-detail.png";
import elevationDimensions from "@/public/reference/elevation-dimensions.jpg";
import engawaCenterSteps from "@/public/reference/engawa-center-steps.jpg";
import engawaGardenPath from "@/public/reference/engawa-garden-path.jpg";
import engawaVeranda from "@/public/reference/engawa-veranda.jpg";
import engawaVerandaPlanted from "@/public/reference/engawa-veranda-planted.jpg";
import exteriorCorner from "@/public/reference/exterior-corner.jpg";
import exteriorFront from "@/public/reference/exterior-front.jpg";
import exteriorHipRoof from "@/public/reference/exterior-hip-roof.jpg";
import interiorEngawa from "@/public/reference/interior-engawa.jpg";
import interiorLiving from "@/public/reference/interior-living.jpg";
import planDimensions from "@/public/reference/plan-dimensions.png";
import sectionDimensions from "@/public/reference/section-dimensions.jpg";

/**
 * Reference shots the design is based on.
 *
 * Images are imported rather than referenced by path so Next can size and
 * optimise them, and so a missing file breaks the build instead of shipping a
 * broken image. To add one: drop the file in public/reference/, import it
 * above, and add an entry to the right list.
 */
const overview: Shot[] = [
  {
    image: planDimensions,
    alt: "ผังพื้นพร้อมระยะ ห้อง 400 × 960 ซม. 38.4 ตร.ม. ห้องน้ำ 200 × 150 ซม. มุมตะวันตกเฉียงใต้ ประตูห้องน้ำผนังเหนือ อ่างล้างหน้าชนหลังซิงค์ครัว ตู้เย็น 70 เคาน์เตอร์ 120 ประตูบานเลื่อน 4 บาน 280 กลางผนังด้านระเบียง ระเบียงลึก 200 ซม. โต๊ะกินข้าว 200 × 100 วางขวางห้อง หัวโต๊ะชิดผนังตะวันตกตรงข้ามประตู เก้าอี้ 3 ตัวฝั่งห้องน้ำ ม้านั่งยาว 200 ฝั่งโซฟา อาร์มแชร์ข้างโซฟา โซฟาสามตอนมีเชส 280 ซม. ชิดผนังตะวันตกมุมเหนือ ทีวีผนังตะวันออก หน้าต่างบานเลื่อน 180 × 110 ผนังเหนือ",
    caption: "ผังพื้น — ห้อง 4 × 9.6 ม. ห้องน้ำ 3 ตร.ม. ระเบียง 2 ม.",
  },
  {
    image: sectionDimensions,
    alt: "รูปตัดขวางพร้อมระยะ ตามโครงที่สร้างจริง (ประมาณจากรูป รอวัด) จั่วไม่สมมาตร ชันฝั่งเดค 32° ฝั่งหลัง 17.4° สันสูงราว 3.65 ม. จากพื้น ท้องชายคา 2.09 ม. เท่ากันสองฝั่ง ฝ้าเฉียงตามหลังคาจาก 3.55 ม. ฝั่งประตูลง 2.30 ม. ฝั่งโซฟา ร่องไฟซ่อนเว้นห่างผนังยาวสองด้าน 12 ซม. พื้นยก 0.45 ม. เดคลึก 2.00 ม. ชายคาเลยขอบเดค 0.50 ม. แสดงหน้าต่างผนังเหนือ บานเลื่อน 3 ช่อง 180 × 110 ซม. ขอบล่างสูง 90 ซม. หัวหน้าต่าง 2.00 ม. ไฟระเบียงโคมกล่องไม้ใต้แปห่างผนัง 1 ม. ส่องลงเดคตรงๆ ขอบกล่องบีบแสงราว ±27° และ strip ใต้ขอบเดคกับขั้นบันได",
    caption: "รูปตัด — จั่วไม่สมมาตร ~32°/17° สัน ~3.65 ม. ตามโครงจริง · ฝ้าเฉียง 3.55 → 2.30 · ไฟระเบียง",
  },
  {
    image: ceilingDetail,
    alt: "รายละเอียดฝ้าเฉียงขยาย 6 เท่า ตัดขวางที่ผนังยาวทั้งสองด้าน ชั้นจากบนลงล่าง เมทัลชีท PU แปเหล็ก จันทันเหล็กกล่อง ตัวแขวน โครง C-line และยิปซัมกันชื้น 9 มม. ฝ้าแขวนขนานใต้จันทัน 10 ซม. เท่ากันตลอดแนว ผนังฝั่งประตู ใต้จันทัน 3.65 ฝ้า 3.55 ขอบฝ้า 3.51 ผนังฝั่งโซฟา จันทันวางบนหัวผนัง 2.40 ขอบฝ้า 2.34 ฝ้า 2.30 ร่องไฟกว้าง 12 ซม. หลังร่องคือใต้จันทัน ทาสีเข้มด้านใน LED ในรางเอียง 45° ติดด้านในขอบฝ้า ยิงเฉียงข้ามร่องใส่ผนัง ขนาดเหล็กและความหนา PU เป็นค่าประมาณ รอวัด",
    caption: "รายละเอียดฝ้า — แขวนขนานใต้จันทัน 10 ซม. · ร่องไฟ 12 · LED หลังขอบฝ้ายิงเฉียงใส่ผนัง · ขนาดเหล็กประมาณ",
  },
];

/** Front elevation. */
const elevation: Shot[] = [
  {
    image: elevationDimensions,
    alt: "รูปด้านหน้าพร้อมระยะ ยาว 960 ซม. ผนังตรงกลางจั่วสูงราว 365 ซม. ประตูบานเลื่อน 4 บานกว้าง 280 ซม. กลางผนัง ห้องน้ำกว้าง 150 ซม. ตู้เย็นชิดผนังซ้าย โต๊ะกินข้าวกับเก้าอี้และม้านั่งหน้าประตู อาร์มแชร์และโซฟาสามตอนมีเชส 280 ซม. ด้านขวา บนพื้นยกบนตอม่อ โคมกล่องไม้ใต้แปส่องลงเดคตรงๆ และแสงจาก strip ใต้ขอบเดคกับขั้นบันได",
    caption: "รูปด้านหน้า — ยาว 960 ซม. ประตูบานเลื่อน 280 ซม. ห้องน้ำ 150 ซม. โซฟา 280 ซม.",
  },
];

/** Interior renders: the same room seen from each end. */
const interior: Shot[] = [
  {
    image: interiorLiving,
    alt: "ภาพเรนเดอร์ภายใน เห็นโซฟา ทีวีบนตู้ลอย มู่ลี่ไม้ โต๊ะกินข้าวใต้โคมห้อย ประตูกระจกบานเลื่อน และห้องน้ำด้านขวา",
    caption: "ภายใน — โซฟา ผนังทีวี โต๊ะกินข้าว ห้องน้ำ",
  },
  {
    image: interiorEngawa,
    alt: "ภาพเรนเดอร์มองจากระเบียงเข้าไปในห้อง เห็นครัว ตู้เย็น โต๊ะกินข้าว โซฟา และพื้นไม้ยกระดับจากพื้นปูน",
    caption: "มองจากระเบียง — ครัว โต๊ะกินข้าว พื้นยกระดับ",
  },
];

/** Engawa reference: the veranda seen from the garden, with the building
    around it, rather than the room. */
const engawa: Shot[] = [
  {
    image: engawaVeranda,
    alt: "ภาพเรนเดอร์มองจากสวนช่วงหัวค่ำ ระเบียงเอ็นกาวะไม้ยกพื้นพาดเต็มหน้าบ้าน เสาไม้สี่ต้นตั้งบนตอม่อคอนกรีตรับชายคาที่ยื่นคลุม ผนังฉาบสีครีม ประตูกระจกบานเลื่อนกรอบไม้ โคมไฟติดผนังสองดวง เก้าอี้กับโต๊ะเล็กบนระเบียง บันไดไม้ขั้นเดียวลงสวนกรวด และตะเกียงหิน",
    caption: "ระเบียงเอ็นกาวะ — พื้นไม้ยกพื้น เสารับชายคายื่น บันไดลงสวนหิน",
  },
  {
    image: engawaCenterSteps,
    alt: "ภาพเรนเดอร์บ้านชั้นเดียวช่วงเย็น หลังคาจั่วเมทัลชีทเทา ท้องชายคาไม้ จันทันและเสาเหล็กสีส้มอิฐ ผนังแผ่นซีเมนต์สีเทาอ่อน หน้าต่างบานเลื่อนสามช่องที่ผนังหน้าจั่ว ระเบียงยกพื้นยาวด้านข้างใต้ชายคา บันไดลอยสามขั้นแผ่นปูนไม่มีลูกตั้ง วางกลางหัวเดคเยื้องออกจากผนังหน้าจั่ว ลงหินกลมกับทางเดินแผ่นหินบนสนามหญ้า สวนกรวด หินก้อนใหญ่ ต้นไม้ดัด และรั้วไม้เตี้ย",
    caption: "บันไดลอย 3 ขั้น กลางหัวเดค — เยื้องออกจากผนังหน้าจั่ว ไม่มีลูกตั้ง",
  },
];

/** More engawa references. */
const engawaMore: Shot[] = [
  {
    image: engawaVerandaPlanted,
    alt: "ภาพเรนเดอร์หน้าบ้านหลังคาเมทัลชีทสีขาว เสาไม้สี่ต้นบนตอม่อคอนกรีต ผนังไม้ตีเกล็ดแนวตั้งสีขาว ประตูกระจกบานเลื่อนลูกฟักไม้ ระเบียงไม้ยกพื้น บันไดไม้สามขั้นลงสวนกรวด ตะเกียงหิน บอนไซ และไม้พุ่มรอบบ้าน",
    caption: "ระเบียงอีกแบบ — หลังคาขาว ประตูลูกฟัก บันไดไม้ สวนปลูกต้นไม้",
  },
  {
    image: engawaGardenPath,
    alt: "ภาพถ่ายบ้านญี่ปุ่น ระเบียงไม้ยาวใต้ชายคาไม้ เสาไม้ ผนังขาว ประตูกระจกกรอบไม้ มีคนนั่งริมระเบียง ทางเดินแผ่นหินผ่านสวนดอกไม้และต้นไม้",
    caption: "ระเบียงจริง — นั่งริมขอบ ทางเดินหินผ่านสวน",
  },
];

/** The building seen whole. */
const materials: Shot[] = [
  {
    image: exteriorFront,
    alt: "ภาพเรนเดอร์ตัวอาคาร หลังคาจั่วไม่สมมาตรชายคายื่นคลุม เสาไม้รับชายคา ประตูบานเลื่อนเปิดเต็มหน้า ระเบียงไม้ยกพื้น และไฟซ่อนใต้ชายคา",
    caption: "ตัวอาคาร — จั่วชายคายื่น เสาไม้รับ ประตูเปิดเต็มหน้า",
  },
  {
    image: exteriorCorner,
    alt: "ภาพเรนเดอร์บ้านมุมเฉียงกลางวัน หลังคาเมทัลชีทสีเทาเงินจั่วสองชั้น ชายคาต่ำคลุมระเบียงไม้ยกพื้น เสาไม้ ผนังฉาบสีขาว ประตูบานเลื่อนกรอบไม้ลายตาราง บันไดไม้ลงทางเดินกรวดกับแผ่นหิน สวนหินและไม้พุ่ม แอร์คอมเพรสเซอร์ข้างบ้าน มีภูเขาเป็นฉากหลัง",
    caption: "มุมเฉียง — หลังคาเมทัลชีทเทา ผนังขาว ระเบียงไม้ สวนหิน ภูเขาด้านหลัง",
  },
  {
    image: exteriorHipRoof,
    alt: "ภาพบ้านชั้นเดียวมองตรงจากสนามหญ้า หลังคาปั้นหยากระเบื้องสีเทาอ่อน ผนังฉาบสีขาว ประตูกระจกบานเลื่อนกรอบไม้สีส้มอ่อนหลายชุดกับผ้าม่านขาว ฉากไม้ระแนงข้างประตูกลาง ระเบียงไม้ยกพื้นยาวเต็มหน้าบ้าน ม้านั่งไม้ โต๊ะกับม้านั่งกินข้าว บันไดปูนลงทางเดินแผ่นหิน ไม้พุ่มรอบบ้าน และภูเขาป่าเขียวเป็นฉากหลัง",
    caption: "หลังคาปั้นหยา — กระเบื้องเทา กรอบไม้ ระเบียงยาวเต็มหน้า ภูเขาด้านหลัง",
  },
];

/** The measured drawings: plan, section, front elevation. */
export const planShots = [...overview, ...elevation];

/** Renders and photos the look is based on, in page order. */
export const referenceShots = [
  ...interior,
  ...engawa,
  ...engawaMore,
  ...materials,
];
