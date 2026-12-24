import { AddCategoryForm } from "@/components/AddCategoryForm";
import { CategoryCard } from "@/components/CategoryCard";
import { ElectricalSection } from "@/components/Electrical";
import { FoldSection } from "@/components/FoldSection";
import { Icon } from "@/components/icons";
import { Openings } from "@/components/Openings";
import { Gallery } from "@/components/ReferenceShots";
import { openings } from "@/lib/openings";
import { planShots, referenceShots } from "@/lib/shots";
import { SummaryBar } from "@/components/SummaryBar";
import { labelClass } from "@/components/ui";
import { categoryTotal, grandTotal } from "@/lib/types";
import { getCategories } from "@/lib/queries";

export const dynamic = "force-dynamic";

/** The room's key dimensions, set out like the notes on a drawing. */
const specs = [
  ["ขนาดห้อง", "4 × 9.6 ม."],
  ["ยกพื้น", "45 ซม."],
  ["ฝ้าเฉียง", "3.55 → 2.30 ม."],
  ["ระเบียง", "ลึก 2 ม."],
  ["ชายคา", "ยื่น 2.50 ม."],
];

export default async function Page() {
  const categories = await getCategories();
  const grandMax = grandTotal(categories).max;

  return (
    <main className="min-h-dvh pb-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <header className="pt-10 pb-8 sm:pt-14">
          <h1 className="font-serif text-3xl leading-tight text-ink sm:text-4xl">
            สรุปยอดห้องนั่งเล่น
          </h1>

          <dl className="mt-6 flex flex-wrap gap-x-6 gap-y-3 border-t border-line pt-4">
            {specs.map(([label, value]) => (
              <div key={label}>
                <dt className={labelClass}>{label}</dt>
                <dd className="tnum mt-0.5 text-sm text-ink">{value}</dd>
              </div>
            ))}
          </dl>

          {/* A plain page of its own under public/walk, so not a next/link. */}
          <a
            href="/walk/index.html"
            className="mt-6 flex min-h-14 items-center gap-3 rounded-lg bg-ink px-4 py-3 text-paper transition hover:bg-ink/90"
          >
            <Icon name="cube" className="size-6 shrink-0" />
            <span>
              <span className="block text-base">เดินดูห้อง 3 มิติ</span>
              <span className="block text-xs text-paper/75">
                ทั้งนอกบ้านในบ้าน กลางวันและกลางคืน
              </span>
            </span>
            <Icon name="chevron" className="ml-auto size-5 shrink-0" />
          </a>
        </header>

        <SummaryBar categories={categories} />

        <div className="mt-12 mb-4 flex items-end justify-between gap-4">
          <h2 className="font-serif text-xl text-ink">รายการตามหมวด</h2>
          <span className={labelClass}>{categories.length} หมวด</span>
        </div>

        <details className="group mb-4 rounded-lg bg-wood-soft/50 text-xs leading-5 text-muted">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 select-none hover:text-ink">
            <Icon name="info" className="size-4" strokeWidth={1.8} />
            วิธีใช้
            <Icon
              name="chevron"
              className="ml-auto size-4 transition group-open:rotate-90"
            />
          </summary>
          <ul className="space-y-1 px-4 pb-3 pl-10">
            <li>กดหัวหมวดเพื่อกาง/ย่อ · กดค้าง 3 วินาทีเพื่อแก้ชื่อหมวด</li>
            <li>กดวงกลมหน้ารายการเพื่อทำเครื่องหมายว่าจ่ายแล้ว</li>
            <li>กดชื่อรายการเพื่อแก้ราคา เลื่อนลำดับ หรือลบ</li>
            <li>
              “PAM/POP” บอกว่าใครจ่าย — ตั้งที่หมวดจะเปลี่ยนทุกรายการในหมวด
              แล้วค่อยสลับทีละรายการได้
            </li>
          </ul>
        </details>

        {categories.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line py-12 text-center text-sm text-muted">
            ยังไม่มีหมวด — รัน <code className="text-wood">npm run db:setup</code>{" "}
            เพื่อใส่ข้อมูลตั้งต้น หรือเพิ่มหมวดเองด้านล่าง
          </p>
        ) : (
          <div className="space-y-2.5">
            {categories.map((category, index) => (
              <CategoryCard
                key={category.id}
                category={category}
                index={index}
                share={
                  grandMax > 0
                    ? categoryTotal(category).max / grandMax
                    : 0
                }
              />
            ))}
          </div>
        )}

        <div className="mt-2.5">
          <AddCategoryForm />
        </div>

        <FoldSection
          title="ภาพแปลน"
          meta={`ผังพื้น · รูปตัด · รูปด้าน ${planShots.length} รูป`}
          defaultOpen
        >
          <Gallery shots={planShots} />
        </FoldSection>

        <FoldSection title="ภาพอ้างอิง" meta={`เรนเดอร์ · ภาพถ่าย ${referenceShots.length} รูป`}>
          <Gallery shots={referenceShots} />
        </FoldSection>

        <FoldSection title="ประตู · หน้าต่าง" meta={`${openings.length} รายการ · ขนาด · สี · ราคา`}>
          <Openings />
        </FoldSection>

        <ElectricalSection />
      </div>
    </main>
  );
}
