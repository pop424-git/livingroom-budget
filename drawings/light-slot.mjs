/**
 * Close-up of the hidden light slot along both long walls, at 26×.
 *
 * The board's edge return is plumb and runs up to the slot back under the
 * rafters. At its foot the board carries on into the slot as a ledge, stopping
 * CEILING.opening short of the wall, and turns up a lip CEILING.lip tall. A
 * COB strip lies on the ledge along the ceiling's slope, CEILING.strip from the
 * return, so the ledge and lip hide it from everywhere in the room. It lights
 * the slot back and the top of the wall; the inside is painted matt white and
 * throws the light back down the wall.
 *
 * The lip height is set by one ray: the lowest one from the strip that clears
 * the lip. If it lands on the wall, the wall shows a hard shadow line where
 * direct light starts; if it lands on the slot back, the wall gets only
 * reflected light and stays even. CEILING.lip puts it just onto the slot back.
 */
import { CEILING, ROOF, ceilingLip, svgDoc, text } from "./lib.mjs";

const ink = "#2f2e2b";
const soft = "#8a877f";
const steel = "#d9a27a";
const board = "#f7f5f0";
const lamp = "#e08a1e";
const glow = "#ffcf6b";
const ledgeFill = "#f6b98a";

const K = 26; // drawing units per centimetre
const BOARD = 0.9;
const STRIP_W = 1.2; // a strip 8 mm wide, drawn a little wider to read
const STRIP_T = 0.35;
const { slot, opening, lip, strip } = CEILING;
const T = BOARD / Math.cos(Math.atan((ROOF.ridge - ROOF.wallHead) / ROOF.width)); // board depth, plumb

/** Slot geometry at one wall, in u = distance from the wall face. */
export function slotLedge(side) {
  const gx = (u) => (side === "door" ? u : ROOF.width - u);
  const under = (u) => ROOF.under(gx(u));
  const at = (u) => CEILING.at(gx(u));
  const back = (u) => under(u) - T; // underside of the slot back
  const su = slot - strip;
  const led = [su, at(su) + T + 0.2];
  // The lowest ray over the lip, from the strip past the lip's strip-side top corner.
  const hitFor = (L) => {
    const c = ceilingLip(at, T, BOARD, L).Ti;
    return c[1] + ((c[1] - led[1]) / (led[0] - c[0])) * c[0];
  };
  const lipPts = ceilingLip(at, T, BOARD);
  const corner = lipPts.Ti;
  const wallHit = hitFor(lip);
  const shadow = wallHit < back(0) ? back(0) - wallHit : 0; // hard line this far below the slot top
  // Shortest lip whose lowest ray still lands on the slot back.
  let lo = 0;
  let hi = 10;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (hitFor(mid) >= back(0)) hi = mid;
    else lo = mid;
  }
  return { gx, under, at, back, lip: lipPts, led, corner, wallHit: Math.min(wallHit, back(0)), shadow, need: hi };
}

function panel(side, ox, oy, title) {
  const s = slotLedge(side);
  const { under, at, back, led } = s;
  const { Bo, Bi, Ti, To } = s.lip;
  const lipTop = Math.max(Ti[1], To[1]);
  const flip = side === "sofa"; // draw the wall on the right for the sofa side
  const U0 = -5;
  const U1 = slot + 12;
  const HS = 27;
  const hmax = Math.max(under(0), under(slot + BOARD)) + 2;
  const hmin = hmax - HS;
  const X = (u) => (flip ? ox + (U1 - u) * K : ox + (u - U0) * K);
  const Y = (h) => oy + (hmax - h) * K;
  const P = (pts) => pts.map(([u, h]) => `${X(u).toFixed(1)},${Y(h).toFixed(1)}`).join(" ");
  const W = (U1 - U0) * K;
  const H = HS * K;
  const g = [];
  const o = [];
  const us = [];
  for (let u = -8; u <= U1 + 2; u += 0.5) us.push(u);

  g.push(`<rect x="${ox}" y="${oy}" width="${W}" height="${H}" fill="#ffffff"/>`);
  // Light: the white slot glows, spills out of the opening and down the wall.
  g.push(`<polygon points="${P([[0, back(0)], [slot, back(slot)], [slot, at(slot) + T], Bi, Ti, To, Bo, [0, at(opening)]])}" fill="url(#slot-glow)"/>`);
  g.push(`<polygon points="${P([[0, at(opening)], [opening, at(opening)], [4, hmin - 1], [0, hmin - 1]])}" fill="url(#spill)"/>`);
  g.push(`<polygon points="${P([[0, back(0)], [1.1, back(0)], [1.1, hmin - 1], [0, hmin - 1]])}" fill="url(#wall-glow)"/>`);
  // Roof steel and wall.
  g.push(`<polygon points="${P([...us.map((u) => [u, under(u)]), ...us.slice().reverse().map((u) => [u, under(u) + 12])])}" fill="${steel}" fill-opacity="0.55"/>`);
  g.push(`<polygon points="${P([[-8, hmin - 2], [-8, under(-8)], [0, under(0)], [0, hmin - 2]])}" fill="url(#hatch)" stroke="${ink}" stroke-width="1.4"/>`);
  // Slot back, ceiling board, plumb return.
  g.push(`<polygon points="${P([[0, under(0)], [slot + BOARD, under(slot + BOARD)], [slot + BOARD, back(slot + BOARD)], [0, back(0)]])}" fill="${board}" stroke="${ink}" stroke-width="1.6"/>`);
  g.push(`<polygon points="${P([[slot, at(slot)], [U1 + 2, at(U1 + 2)], [U1 + 2, at(U1 + 2) + T], [slot, at(slot) + T]])}" fill="${board}" stroke="${ink}" stroke-width="1.8"/>`);
  g.push(`<polygon points="${P([[slot, at(slot)], [slot, back(slot)], [slot + BOARD, back(slot)], [slot + BOARD, at(slot)]])}" fill="${board}" stroke="${ink}" stroke-width="1.6"/>`);
  // Ledge and lip, the new part.
  g.push(`<polygon points="${P([Bo, [slot, at(slot)], [slot, at(slot) + T], Bi, Ti, To])}" fill="${ledgeFill}" stroke="${ink}" stroke-width="1.8"/>`);
  // The strip, lying along the ledge.
  {
    const a = led[0] - STRIP_W / 2;
    const b = led[0] + STRIP_W / 2;
    g.push(`<polygon points="${P([[a, at(a) + T], [b, at(b) + T], [b, at(b) + T + STRIP_T], [a, at(a) + T + STRIP_T]])}" fill="${lamp}" stroke="${ink}" stroke-width="0.8"/>`);
    g.push(`<ellipse cx="${X(led[0])}" cy="${Y(led[1] + 0.4)}" rx="${1.4 * K}" ry="${0.7 * K}" fill="${glow}" fill-opacity="0.55"/>`);
  }
  // The lowest ray over the lip.
  g.push(`<line x1="${X(led[0])}" y1="${Y(led[1])}" x2="${X(0)}" y2="${Y(s.wallHit)}" stroke="${lamp}" stroke-width="1.4" stroke-dasharray="5 5" stroke-opacity="0.8"/>`);

  // A few short labels.
  const anchor = flip ? "end" : "start";
  const lab = (u, h, t, opts = {}) => o.push(text(X(u), Y(h), t, { size: 19, weight: 600, anchor, fill: ink, ...opts }));
  const lead = (a, b) => o.push(`<line x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" stroke="${ink}" stroke-width="1.1"/>`);
  const ly = lipTop + (flip ? 5.5 : 3);
  const tipU = (Ti[0] + To[0]) / 2;
  lead([tipU, lipTop + 0.2], [tipU + 8.5, ly + 0.2]);
  lab(tipU + 9, ly, `ขอบพับ ${lip} เอียงหาผนัง ${Math.round(CEILING.lipLean)}°`);
  lead([led[0], at(led[0]) + T + 0.2], [slot + 5, at(slot) - 3.5]);
  lab(slot + 5.5, at(slot) - 3.9, "ไฟเส้น แนบพื้นราง", { fill: "#b86a0c" });
  lab(1.3, back(1.3) - 1.6, "ในร่องทาขาวด้าน", { size: 16, weight: 500, fill: soft });

  const dim = (u0, u1, y, label) => {
    const ya = Y(y);
    o.push(
      `<line x1="${X(u0)}" y1="${ya}" x2="${X(u1)}" y2="${ya}" stroke="${ink}" stroke-width="1"/>` +
        `<line x1="${X(u0) - 5}" y1="${ya + 5}" x2="${X(u0) + 5}" y2="${ya - 5}" stroke="${ink}" stroke-width="1.4"/>` +
        `<line x1="${X(u1) - 5}" y1="${ya + 5}" x2="${X(u1) + 5}" y2="${ya - 5}" stroke="${ink}" stroke-width="1.4"/>` +
        text((X(u0) + X(u1)) / 2, ya + 26, label, { size: 19, weight: 600, fill: ink }),
    );
  };
  const low = Math.min(at(0), at(slot + BOARD));
  dim(0, opening, low - 2.2, `ช่อง ${opening}`);
  dim(opening, slot, low - 2.2, `ยื่น ${slot - opening}`);
  dim(0, slot + BOARD, low - 5.2, `ร่อง ${slot}`);

  const ex = flip ? ox : ox + W;
  o.push(`<line x1="${X(slot + BOARD)}" y1="${Y(at(slot))}" x2="${ex}" y2="${Y(at(slot))}" stroke="${soft}" stroke-width="1" stroke-dasharray="5 4"/>`);
  o.push(text(flip ? ex - 10 : ex + 10, Y(at(slot)) + 7, (at(slot) / 100).toFixed(2), { size: 19, weight: 600, anchor: flip ? "end" : "start", fill: ink }));
  o.push(text(flip ? ex - 10 : ex + 10, Y(at(slot)) + 29, "ขอบฝ้า", { size: 15, anchor: flip ? "end" : "start", fill: soft }));

  const body =
    text(flip ? ox + W : ox, oy - 20, title, { size: 24, weight: 700, anchor: flip ? "end" : "start", fill: ink }) +
    `<g clip-path="url(#clip-${side})">${g.join("")}</g>` +
    `<rect x="${ox}" y="${oy}" width="${W}" height="${H}" fill="none" stroke="#d6d3cc"/>` +
    o.join("");
  return { W, H, s, body, defs: `<clipPath id="clip-${side}"><rect x="${ox}" y="${oy}" width="${W}" height="${H}"/></clipPath>` };
}

const L = 110;
const T0 = 110;
const GAP = 200;
const door = panel("door", L, T0, "ฝั่งประตู");
const sofa = panel("sofa", L + door.W + GAP, T0, "ฝั่งโซฟา");
const need = Math.max(door.s.need, sofa.s.need);
const W = L * 2 + door.W * 2 + GAP;
const notes = [
  `เส้นประ = แสงตรงเส้นต่ำสุดที่ข้ามขอบพับ ตกเข้ามุมบนพอดี ผนังจึงได้แต่แสงสะท้อน เรียบเสมอ ไม่มีเส้นเงาคม · ขอบพับต้องสูงอย่างน้อย ~${need.toFixed(1)} ใช้ ${lip} เผื่อคลาด`,
  `ไฟซ่อนมิดจากทุกมุมในห้อง · ไฟเส้นห่างขอบตั้งดิ่ง ${strip} เท่ากันตลอดแนว ถ้าขยับเข้าหาขอบพับ เส้นเงาจะเลื่อนลงมาบนผนัง`,
];
const H = T0 + door.H + 40 + notes.length * 30;
const body = [
  `<rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>`,
  text(W / 2, 56, `ร่องไฟซ่อน · ตัดขวาง · ขยาย ${K} เท่า · หน่วย ซม.`, { size: 28, weight: 700, fill: ink }),
  door.body,
  sofa.body,
  ...notes.map((t, i) => text(W / 2, T0 + door.H + 52 + i * 30, t, { size: 18, fill: soft })),
].join("\n");
const defs = `<pattern id="hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#f4f2ee"/><line x1="0" y1="0" x2="0" y2="12" stroke="#d6d2c9" stroke-width="2"/></pattern>
<linearGradient id="slot-glow" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${glow}" stop-opacity="0.6"/><stop offset="1" stop-color="${glow}" stop-opacity="0.4"/></linearGradient>
<linearGradient id="spill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${glow}" stop-opacity="0.55"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></linearGradient>
<linearGradient id="wall-glow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${glow}" stop-opacity="1"/><stop offset="0.55" stop-color="${glow}" stop-opacity="0.3"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></linearGradient>${door.defs}${sofa.defs}`;
export const lightSlot = svgDoc({ x: 0, y: 0, w: W, h: H, defs, body });
