import { sql } from "@/lib/db";

// The gift draw at /gift: one shared row with the names and prizes. Anyone may read it; saving needs GIFT_KEY,
// which is the part after # in the edit link. Real names live only in the database: this repo is public.
export const dynamic = "force-dynamic";

const table = () => sql`
  create table if not exists gift_draw (
    id int primary key check (id = 1), names jsonb not null, prizes jsonb not null, rev int not null)`;

const read = async () => {
  await table();
  const rows = await sql`select names, prizes, rev from gift_draw where id = 1`;
  return rows[0] ?? { names: [], prizes: [], rev: 0 };
};

const list = (v: unknown, max: number) =>
  Array.isArray(v) && v.length <= max && v.every((s) => typeof s === "string" && s.trim() && s.length <= 80)
    ? JSON.stringify(v.map((s: string) => s.trim()))
    : null;

export async function GET() {
  return Response.json(await read(), { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}

export async function PUT(request: Request) {
  const key = process.env.GIFT_KEY;
  if (!key || request.headers.get("x-gift-key") !== key) return Response.json({ error: "key" }, { status: 403 });
  const body = await request.json().catch(() => null);
  const names = list(body?.names, 100), prizes = list(body?.prizes, 30), rev = body?.rev;
  if (!names || !prizes || !Number.isInteger(rev)) return Response.json({ error: "invalid" }, { status: 400 });
  await table();
  // rev is the version the editor started from, so two phones cannot silently overwrite each other
  const rows = await sql`
    insert into gift_draw (id, names, prizes, rev)
    select 1, ${names}::jsonb, ${prizes}::jsonb, 1 where ${rev}::int = 0 or exists (select 1 from gift_draw)
    on conflict (id) do update set names = excluded.names, prizes = excluded.prizes, rev = gift_draw.rev + 1
      where gift_draw.rev = ${rev}::int
    returning rev`;
  return rows[0] ? Response.json(rows[0]) : Response.json({ error: "changed", ...(await read()) }, { status: 409 });
}
