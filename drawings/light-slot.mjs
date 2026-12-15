/**
 * Close-up of the cove trough along both long walls, at 15×.
 *
 * As built (photos 15 Dec 2026): the ceiling runs up to the wall and a trough
 * hangs under it, parallel to it: a floor that follows the slope out from the
 * wall and a lip square to the ceiling at its edge, with a gap between the
 * lip's top and the ceiling. So the door wall's lip leans out into the room and
 * the sofa wall's leans back towards the wall. A COB strip stuck on the wall
 * inside the trough faces out into the room; the upper half of its light
 * clears the lip and the rest bounces off the white trough, so the light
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
const BROWN = "#b86a0c";
const T = BOARD / Math.cos(Math.atan((ROOF.ridge - ROOF.wallHead) / ROOF.width)); // ceiling board depth, plumb
const m2 = (cm) => (cm / 100).toFixed(2);

function panel(side, ox, oy, title) {
  const c = coveAt(side, BOARD);
  const { ceil, top, bottom, outline, led, corner, hit } = c;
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
  g.push(`<polygon points="${P([led, corner, hit, [0, ceil(0)], [0, c.floorWall]])}" fill="url(#cove-glow)"/>`);
  g.push(`<polygon points="${P([[0, ceil(0)], [U1 + 2, ceil(U1 + 2)], [U1 + 2, ceil(U1 + 2) - 1.6], [0, ceil(0) - 1.6]])}" fill="url(#wash-${side})"/>`);
  // Roof steel, the ceiling board up to the wall, and the wall.
  g.push(`<polygon points="${P([...us.map((u) => [u, under(u)]), ...us.slice().reverse().map((u) => [u, under(u) + 12])])}" fill="${steel}" fill-opacity="0.55"/>`);
  g.push(`<polygon points="${P([[0, ceil(0)], [U1 + 2, ceil(U1 + 2)], [U1 + 2, ceil(U1 + 2) + T], [0, ceil(0) + T]])}" fill="${board}" stroke="${ink}" stroke-width="1.8"/>`);
  const wallTop = side === "door" ? under(0) : ROOF.wallHead;
  g.push(`<polygon points="${P([[U0 - 2, hmin - 2], [U0 - 2, wallTop], [0, wallTop], [0, hmin - 2]])}" fill="url(#hatch)" stroke="${ink}" stroke-width="1.4"/>`);
  // The trough, parallel to the ceiling: floor along the slope, lip square to it.
  g.push(`<polygon points="${P(outline)}" fill="${coveFill}" stroke="${ink}" stroke-width="1.8"/>`);
  // The strip flat on the wall inside the trough, on an aluminium bar, facing out.
  {
    const [, ch] = led;
    g.push(`<polygon points="${P([[0, ch - 1], [0.15, ch - 1], [0.15, ch + 1], [0, ch + 1]])}" fill="#9aa3ab" stroke="${ink}" stroke-width="0.6"/>`);
    g.push(`<polygon points="${P([[0.15, ch - 0.45], [0.45, ch - 0.45], [0.45, ch + 0.45], [0.15, ch + 0.45]])}" fill="${lamp}" stroke="${ink}" stroke-width="0.8"/>`);
    g.push(`<ellipse cx="${X(1.4)}" cy="${Y(ch)}" rx="${1.2 * K}" ry="${1.0 * K}" fill="${glow}" fill-opacity="0.55"/>`);
  }
  // The lowest ray over the lip.
  g.push(`<line x1="${X(led[0])}" y1="${Y(led[1])}" x2="${X(hit[0])}" y2="${Y(hit[1])}" stroke="${lamp}" stroke-width="1.6" stroke-dasharray="7 6" stroke-opacity="0.9"/>`);
  g.push(`<circle cx="${X(hit[0])}" cy="${Y(hit[1])}" r="5" fill="${lamp}"/>`);

  // Labels.
  const anchor = flip ? "end" : "start";
  const lab = (u, h, t, opts = {}) => o.push(text(X(u), Y(h), t, { size: 19, weight: 600, anchor, fill: ink, ...opts }));
  const lead = (a, b, color = ink) => o.push(`<line x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" stroke="${color}" stroke-width="1.1"/>`);
  const lx = c.reach + 8; // labels clear of the trough and its dimensions
  lead([led[0] + 0.8, led[1] - 0.6], [lx - 0.5, bottom - 5], BROWN);
  lab(lx, bottom - 5.5, `ไฟเส้นแปะผนังในราง สูงจากพื้นราง ${CEILING.cove.strip}`, { fill: BROWN });
  lab(lx, bottom - 7.3, "บนแผ่นอะลูมิเนียม หันออกหาห้อง", { size: 16, weight: 500, fill: BROWN });
  lead([(outline[0][0] + outline[1][0]) / 2, (outline[0][1] + outline[1][1]) / 2], [lx - 0.5, bottom - 10.5]);
  lab(lx, bottom - 11, "รางไฟ ยิปซัม ขนานฝ้า · ในรางทาขาวด้าน");
  // Below the ceiling, which falls away from the door wall and rises from the sofa wall.
  const drop = flip ? 7 : 11;
  lead([hit[0], hit[1] - 0.3], [hit[0] + 4, hit[1] - drop + 0.5], lamp);
  lab(hit[0] + 4.5, hit[1] - drop, `แสงต่ำสุดข้ามขอบราง ตกฝ้าห่างผนัง ~${Math.round(hit[0])}`, { size: 17, fill: BROWN });

  // Dimensions, aligned with the trough: its depth along the floor, the lip and
  // the gap square to the ceiling. off is the offset, in cm, of the dimension
  // line; the label goes a little further out the same way.
  const dimA = (p0, p1, off, label, labelAt = 2.6) => {
    const q0 = [p0[0] + off[0], p0[1] + off[1]];
    const q1 = [p1[0] + off[0], p1[1] + off[1]];
    const len = Math.hypot(...off);
    const mid = [(q0[0] + q1[0]) / 2 + (off[0] / len) * labelAt, (q0[1] + q1[1]) / 2 + (off[1] / len) * labelAt];
    const tick = ([u, h]) => `<line x1="${X(u) - 5}" y1="${Y(h) + 5}" x2="${X(u) + 5}" y2="${Y(h) - 5}" stroke="${ink}" stroke-width="1.4"/>`;
    o.push(
      `<line x1="${X(q0[0])}" y1="${Y(q0[1])}" x2="${X(q1[0])}" y2="${Y(q1[1])}" stroke="${ink}" stroke-width="1"/>` +
        tick(q0) +
        tick(q1) +
        text(X(mid[0]), Y(mid[1]) + 7, label, { size: 19, weight: 600, fill: ink }),
    );
  };
  const tn = c.P(1, 0)[0] - c.P(0, 0)[0]; // unit along the ceiling, u part
  const tv = [tn, c.P(1, 0)[1] - c.P(0, 0)[1]];
  const nv = [c.P(0, 1)[0] - c.P(0, 0)[0], c.P(0, 1)[1] - c.P(0, 0)[1]]; // square to it, down
  const sc = (v, k) => [v[0] * k, v[1] * k];
  dimA(outline[0], outline[1], sc(nv, 2.2), `ยื่น ${out}`, 1.6);
  dimA(outline[1], outline[2], sc(tv, 2.4), `ขอบ ${lip}`, 3.2);
  dimA(outline[2], [outline[2][0] - nv[0] * gap, outline[2][1] - nv[1] * gap], sc(tv, 2.4), `ช่อง ${gap}`, 3.2);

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
  level(outline[2][0], top, m2(top), "ขอบราง");
  level(0, c.bottomWall, m2(c.bottomWall), "ท้องรางที่ผนัง");
  level(outline[1][0], c.bottomLip, m2(c.bottomLip), "ท้องรางที่ขอบ");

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
  [`ไฟเส้นแปะผนังหันออกหาห้อง แสงครึ่งบนข้ามขอบรางขึ้นฝ้า ครึ่งล่างตกในราง ในรางต้องขาวด้านสะท้อนขึ้น · ไฟเส้นอยู่หลังขอบราง มองไม่เห็นจากทุกมุมในห้อง · เส้นประ = แสงตรงเส้นต่ำสุดที่ข้ามขอบราง ฝ้าระหว่างผนังถึงจุดนั้นได้แสงตรง เลยจากนั้นแสงจางลง`, soft],
  [`รางขนานฝ้า ขอบรางจึงตั้งฉากกับฝ้า: ฝั่งประตูขอบเอียงออกหาห้อง ช่องเปิดกว้าง แสงตรงถึง ~${Math.round(door.c.hit[0])} · ฝั่งโซฟาขอบเอียงเข้าหาผนัง บังแสงมากกว่า แสงตรงถึงแค่ ~${Math.round(sofa.c.hit[0])}`, soft],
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
