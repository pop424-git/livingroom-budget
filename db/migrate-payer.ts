/**
 * Replaces "counted / not counted" with who pays: PAM or POP (Dec 2026).
 *
 *   npm run db:migrate-payer                 add payer, copy the old flags over
 *   npm run db:migrate-payer -- --drop-old   then drop is_included for good
 *
 * "Not counted" had quietly come to mean "POP pays": every item switched off,
 * and both categories switched off whole (furniture, air conditioning), were
 * things POP paid for. Leaving them out of the total hid what had been spent,
 * so instead every item now counts and carries a payer.
 *
 * Step one adds a payer column to categories and items (default PAM) and sets
 * POP on everything that was not counted — an item switched off, or any item
 * in a category switched off. It leaves is_included in place, so the site
 * still running the old code keeps working until the new code is deployed.
 * Only rows still at the default are touched, so it is safe to re-run.
 *
 * Step two, --drop-old, removes is_included once the new code is live.
 */
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error(
    "DATABASE_URL is not set.\n" +
      "Copy .env.local.example to .env.local and paste the Neon connection string."
  );
  process.exit(1);
}

const sql = neon(url);
const dropOld = process.argv.includes("--drop-old");

async function hasColumn(table: string, column: string): Promise<boolean> {
  const rows = await sql`
    select 1 from information_schema.columns
    where table_name = ${table} and column_name = ${column}`;
  return rows.length > 0;
}

async function addPayer() {
  for (const table of ["categories", "items"]) {
    await sql.query(
      `alter table ${table} add column if not exists payer text not null default 'PAM'
       check (payer in ('PAM', 'POP'))`
    );
  }
  console.log("payer columns ready");

  if (!(await hasColumn("items", "is_included"))) {
    console.log("is_included already gone — nothing to copy");
    return;
  }

  const categories = await sql`
    update categories set payer = 'POP'
    where not is_included and payer = 'PAM'
    returning name`;
  for (const row of categories) console.log(`category → POP: ${row.name}`);

  const items = await sql`
    update items i set payer = 'POP'
    from categories c
    where c.id = i.category_id
      and (not i.is_included or not c.is_included)
      and i.payer = 'PAM'
    returning i.name`;
  for (const row of items) console.log(`item → POP: ${row.name}`);

  console.log(
    `done — ${categories.length} categor(ies), ${items.length} item(s) set to POP`
  );
}

async function dropIncluded() {
  await sql`alter table items drop column if exists is_included`;
  await sql`alter table categories drop column if exists is_included`;
  console.log("is_included dropped from categories and items");
}

(dropOld ? dropIncluded() : addPayer()).catch((error) => {
  console.error(error);
  process.exit(1);
});
