/**
 * Close-up of the cove trough along both long walls, at 15×.
 *
 * As built (photos 15 Dec 2026): the ceiling runs up to the wall and a trough
 * hangs under it, a level floor out from the wall and a plumb lip at its edge,
 * with a gap between the lip's top and the ceiling. A COB strip on a 45°
 * aluminium angle in the trough's back corner faces out and up, so the light
 * leaves through the gap and washes the sloped ceiling. The lip stands well
 * above the strip, which hides it from everywhere in the room.
 *
 * The dashed line is the lowest ray over the lip: the ceiling between the wall
 * and where it lands takes the direct light, and past it the ceiling is lit
 * only by what the white trough and ceiling throw back, so the wash fades out.
 * Sizes are estimates from the photos (CEILING.cove) until measured.
 */
import { CEILING, ROOF, coveAt, svgDoc, text } from "./lib.mjs";

const ink = "#2f2e2b";
const soft = "#8a877f";
const red = "#c0453a";
const steel = "#d9a27a";
const board = "#f7f5f0";
const lamp = "#e08a1e";
const glow = "#ffcf6b";
const coveFill = "#f6b98a";

const K = 15; // drawing units per centimetre
const BOARD = 0.9;
const { out, lip, gap } = CEILING.cove;
const T = BOARD / Math.cos(Math.atan((ROOF.ridge - ROOF.wallHead) / ROOF.width)); // ceiling board depth, plumb
const m2 = (cm) => (cm / 100).toFixed(2);

function panel(side, ox, oy, title) {
  const c = coveAt(side, BOARD);
  const { ceil, top, bottom, floor, led, corner, hit } = c;
  const under = (u) => ROOF.under(c.gx(u));
  const flip = side === "sofa"; // the sofa wall is drawn on the right
  const U0 = -7;
  const U1 = 62;
  const HS = 64;
  const hmax = Math.max(under(0), under(U1)) + 2;
  const hmin = hmax - HS;
  const X = (u) => (flip ? ox + (U1 - u) * K : ox + (u - U0) * K);
  const Y = (h) => oy + (hmax - h) * K;
  const P = (pts) => pts.map(([u, h]) => `${X(u).toFixed(1)},${Y(h).toFixed(1)}`).join(" ");
  const W = (U1 - U0) * K;
  const H = HS * K;
  const g = [];
  const o = [];
  const us = [];
  for (let u = U0 - 2; u <= U1 + 2; u += 0.5) us.push(u);

  g.push(`<rect x="${ox}" y="${oy}" width="${W}" height="${H}" fill="#ffffff"/>`);
  // Light: the fan between the wall and the lowest ray over the lip, then a
  // wash along the ceiling's underside that fades past the ray's landing.
  g.push(`<polygon points="${P([led, corner, hit, [0, ceil(0)], [0, floor]])}" fill="url(#cove-glow)"/>`);
  g.push(`<polygon points="${P([[0, ceil(0)], [U1 + 2, ceil(U1 + 2)], [U1 + 2, ceil(U1 + 2) - 1.6], [0, ceil(0) - 1.6]])}" fill="url(#wash-${side})"/>`);
  // Roof steel, the ceiling board up to the wall, and the wall.
  g.push(`<polygon points="${P([...us.map((u) => [u, under(u)]), ...us.slice().reverse().map((u) => [u, under(u) + 12])])}" fill="${steel}" fill-opacity="0.55"/>`);
  g.push(`<polygon points="${P([[0, ceil(0)], [U1 + 2, ceil(U1 + 2)], [U1 + 2, ceil(U1 + 2) + T], [0, ceil(0) + T]])}" fill="${board}" stroke="${ink}" stroke-width="1.8"/>`);
  const wallTop = side === "door" ? under(0) : ROOF.wallHead;
  g.push(`<polygon points="${P([[U0 - 2, hmin - 2], [U0 - 2, wallTop], [0, wallTop], [0, hmin - 2]])}" fill="url(#hatch)" stroke="${ink}" stroke-width="1.4"/>`);
  // The trough: a level floor out from the wall and a plumb lip.
  g.push(`<polygon points="${P([[0, bottom], [out, bottom], [out, top], [out - BOARD, top], [out - BOARD, floor], [0, floor]])}" fill="${coveFill}" stroke="${ink}" stroke-width="1.8"/>`);
  // The strip on a 45° angle in the back corner, facing out and up.
  {
    const a = 3.2; // angle leg
    g.push(`<polyline points="${P([[0, floor + a], [a, floor]])}" fill="none" stroke="#9aa3ab" stroke-width="${0.35 * K}" stroke-linecap="round"/>`);
    const d = 0.55; // strip half-width along the angle
    const n = 0.3; // strip thickness, out from the angle
    const s = Math.SQRT1_2;
    const [cu, ch] = led;
    g.push(`<polygon points="${P([[cu - d * s, ch + d * s], [cu + d * s, ch - d * s], [cu + d * s + n * s, ch - d * s + n * s], [cu - d * s + n * s, ch + d * s + n * s]])}" fill="${lamp}" stroke="${ink}" stroke-width="0.8"/>`);
    g.push(`<ellipse cx="${X(cu + 0.6)}" cy="${Y(ch + 0.6)}" rx="${1.3 * K}" ry="${0.8 * K}" fill="${glow}" fill-opacity="0.55"/>`);
  }
  // The lowest ray over the lip.
  g.push(`<line x1="${X(led[0])}" y1="${Y(led[1])}" x2="${X(hit[0])}" y2="${Y(hit[1])}" stroke="${lamp}" stroke-width="1.6" stroke-dasharray="7 6" stroke-opacity="0.9"/>`);
  g.push(`<circle cx="${X(hit[0])}" cy="${Y(hit[1])}" r="5" fill="${lamp}"/>`);

  // Labels.
  const anchor = flip ? "end" : "start";
  const lab = (u, h, t, opts = {}) => o.push(text(X(u), Y(h), t, { size: 19, weight: 600, anchor, fill: ink, ...opts }));
  const lead = (a, b, color = ink) => o.push(`<line x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" stroke="${color}" stroke-width="1.1"/>`);
  lead([led[0] + 0.8, led[1] - 0.6], [out + 6, bottom - 5], "#b86a0c");
  lab(out + 6.5, bottom - 5.5, "ไฟเส้นบนฉากอะลูมิเนียม 45° ชิดผนัง", { fill: "#b86a0c" });
  lab(out + 6.5, bottom - 7.3, "หันออกหาห้อง ส่องขึ้นฝ้า", { size: 16, weight: 500, fill: "#b86a0c" });
  lead([out - BOARD / 2, bottom + 0.5], [out + 6, bottom - 10.5]);
  lab(out + 6.5, bottom - 11, "รางไฟ ยิปซัม · ในรางทาขาวด้าน");
  // Below the ceiling, which falls away from the door wall and rises from the sofa wall.
  const drop = flip ? 7 : 11;
  lead([hit[0], hit[1] - 0.3], [hit[0] + 4, hit[1] - drop + 0.5], lamp);
  lab(hit[0] + 4.5, hit[1] - drop, `แสงต่ำสุดข้ามขอบราง ตกฝ้าห่างผนัง ~${Math.round(hit[0])}`, { size: 17, fill: "#b86a0c" });

  // Dimensions: the trough's depth below it, the lip and the gap beside it.
  const dimH = (u0, u1, h, label) => {
    const y = Y(h);
    o.push(
      `<line x1="${X(u0)}" y1="${y}" x2="${X(u1)}" y2="${y}" stroke="${ink}" stroke-width="1"/>` +
        [u0, u1].map((u) => `<line x1="${X(u) - 5}" y1="${y + 5}" x2="${X(u) + 5}" y2="${y - 5}" stroke="${ink}" stroke-width="1.4"/>`).join("") +
        text((X(u0) + X(u1)) / 2, y + 26, label, { size: 19, weight: 600, fill: ink }),
    );
  };
  const dimV = (u, h0, h1, label) => {
    const x = X(u);
    o.push(
      `<line x1="${x}" y1="${Y(h0)}" x2="${x}" y2="${Y(h1)}" stroke="${ink}" stroke-width="1"/>` +
        [h0, h1].map((h) => `<line x1="${x - 5}" y1="${Y(h) + 5}" x2="${x + 5}" y2="${Y(h) - 5}" stroke="${ink}" stroke-width="1.4"/>`).join("") +
        text(flip ? x - 10 : x + 10, (Y(h0) + Y(h1)) / 2 + 7, label, { size: 19, weight: 600, anchor, fill: ink }),
    );
  };
  dimH(0, out, bottom - 2.2, `ยื่น ${out}`);
  dimV(out + 2.2, bottom, top, `ขอบ ${lip}`);
  dimV(out + 2.2, top, ceil(out), `ช่อง ${gap}`);

  // Levels carried out to the panel's outer side.
  const ex = flip ? ox + W : ox;
  const level = (u, h, value, name, color = ink) => {
    o.push(`<line x1="${X(u)}" y1="${Y(h)}" x2="${ex}" y2="${Y(h)}" stroke="${soft}" stroke-width="1" stroke-dasharray="5 4"/>`);
    const tx = flip ? ex + 10 : ex - 10;
    const ta = flip ? "start" : "end";
    o.push(text(tx, Y(h) + 7, value, { size: 19, weight: 600, anchor: ta, fill: color }));
    o.push(text(tx, Y(h) + 27, name, { size: 15, anchor: ta, fill: soft }));
  };
  level(0, ceil(0), m2(ceil(0)), "ฝ้าที่ผนัง");
  level(out, top, m2(top), "ขอบราง");
  level(0, bottom, m2(bottom), "ท้องราง");

  const body =
    text(flip ? ox + W : ox, oy - 20, title, { size: 24, weight: 700, anchor: flip ? "end" : "start", fill: ink }) +
    `<g clip-path="url(#clip-${side})">${g.join("")}</g>` +
    `<rect x="${ox}" y="${oy}" width="${W}" height="${H}" fill="none" stroke="#d6d3cc"/>` +
    o.join("");
  const fade = flip ? `x1="1" y1="0" x2="0" y2="0"` : `x1="0" y1="0" x2="1" y2="0"`;
  const defs =
    `<clipPath id="clip-${side}"><rect x="${ox}" y="${oy}" width="${W}" height="${H}"/></clipPath>` +
    `<linearGradient id="wash-${side}" ${fade}><stop offset="0" stop-color="${glow}" stop-opacity="0.95"/><stop offset="${(hit[0] / (U1 + 2)).toFixed(2)}" stop-color="${glow}" stop-opacity="0.6"/><stop offset="1" stop-color="${glow}" stop-opacity="0.05"/></linearGradient>`;
  return { W, H, c, body, defs };
}

const L = 150;
const T0 = 110;
const GAP = 330;
const door = panel("door", L, T0, "ฝั่งประตู (ฝ้าเอียงลงหน้าราง)");
const sofa = panel("sofa", L + door.W + GAP, T0, "ฝั่งโซฟา (ฝ้าเชิดหนีราง)");
const W = L * 2 + door.W * 2 + GAP;
const notes = [
  [`ไฟส่องขึ้นฝ้า · ขอบรางสูงกว่าไฟเส้น ~${Math.round(door.c.top - door.c.led[1])} จึงมองไม่เห็นไฟเส้นจากทุกมุมในห้อง · เส้นประ = แสงตรงเส้นต่ำสุดที่ข้ามขอบราง ฝ้าระหว่างผนังถึงจุดนั้นได้แสงตรง เลยจากนั้นแสงจางลง`, soft],
  [`ฝั่งประตูฝ้าเอียงลงมาหาราง แสงตกฝ้าตรงกว่า ได้แสงตรงถึง ~${Math.round(door.c.hit[0])} · ฝั่งโซฟาฝ้าเชิดหนีราง แสงกวาดเฉียงไปได้ไกลถึง ~${Math.round(sofa.c.hit[0])} แต่จางกว่า`, soft],
  [`ตัวแดง: ยื่น ${out} ขอบ ${lip} ช่อง ${gap} ประเมินจากรูป 15 ธ.ค. ยังไม่ได้วัด · ช่องถึงฝ้ายิ่งกว้าง แสงยิ่งนวลและไปไกล ถ้าแคบกว่า ~8 จะเป็นแถบจ้าชิดผนัง · ขอบรางต้องตรงตลอดแนว ไม่งั้นเส้นตัดแสงบนฝ้าจะคด`, red],
];
const H = T0 + door.H + 40 + notes.length * 30;
const body = [
  `<rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>`,
  text(W / 2, 56, `รางไฟหลืบ ส่องขึ้นฝ้า · ตัดขวาง · ขยาย ${K} เท่า · หน่วย ซม.`, { size: 28, weight: 700, fill: ink }),
  door.body,
  sofa.body,
  ...notes.map(([t, fill], i) => text(W / 2, T0 + door.H + 52 + i * 30, t, { size: 18, fill })),
].join("\n");
const defs = `<pattern id="hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#f4f2ee"/><line x1="0" y1="0" x2="0" y2="12" stroke="#d6d2c9" stroke-width="2"/></pattern>
<linearGradient id="cove-glow" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${glow}" stop-opacity="0.65"/><stop offset="1" stop-color="${glow}" stop-opacity="0.3"/></linearGradient>${door.defs}${sofa.defs}`;
export const lightSlot = svgDoc({ x: 0, y: 0, w: W, h: H, defs, body });
