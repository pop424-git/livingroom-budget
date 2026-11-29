/**
 * Close-up of the hidden light slot along both long walls, at 20× and 80×.
 *
 * The board's edge return is plumb. A stock 135° aluminium angle sits near its
 * top: one leg hangs flat on the return's slot side and is screwed through,
 * the other rises towards the wall at 45°. A bare COB strip under that leg
 * aims 45° down at the wall, face down so dust does not settle on it.
 *
 * The light figures come from a 2D model of a long strip with a Lambertian
 * spread (wall irradiance ~ cos(beta - aim) * cos^2(beta) / d), so they compare
 * options rather than predict lux.
 */
import { CEILING, ROOF, svgDoc, text, dimH, dimV } from "./lib.mjs";

const ink = "#2f2e2b";
const soft = "#8a877f";
const lamp = "#d9931f";
const alu = "#8d949b";
const dark = "#4a4741";
const spacerC = "#3a6aa8";
const boardFill = "#f4f2ec";
const glow = "#ffc85a";

const K = 20;
const BOARD = 0.9;
const BAR = 2;
const BAR_T = 0.2;
const TILT = 45;
const EYE = 160;
const s = (ROOF.ridge - ROOF.wallHead) / ROOF.width;
const back = BOARD / Math.cos(Math.atan(s));
const under = ROOF.under;
const { slot, at } = CEILING;
const closure = (x) => under(x) - back;
const t = (TILT * Math.PI) / 180;

/** Where the angle and strip sit at one wall, and what the strip does. */
export function slotAngle(side) {
  const dir = side === "door" ? 1 : -1;
  const face = side === "door" ? 0 : ROOF.width;
  const edge = face + dir * slot;
  const sp = 0;
  const u = [-dir * Math.sin(t), Math.cos(t)]; // rising leg, from the joint towards the wall
  const n = [-dir * Math.cos(t), -Math.sin(t)]; // out of its underside
  const half = BAR_T / 2;
  const legX = edge - dir * half;
  const reachUp = BAR * Math.cos(t);
  const jH = Math.min(closure(edge), closure(edge - dir * BAR * Math.sin(t))) - 0.5 - reachUp;
  const joint = [legX, jH];
  const tip = [legX + u[0] * BAR, jH + u[1] * BAR];
  const foot = [legX, jH - BAR];
  const bot = foot;
  const top = tip;
  const mid = [joint[0] + u[0] * BAR * 0.55, joint[1] + u[1] * BAR * 0.55];
  const led = [mid[0] + n[0] * (half + 0.2), mid[1] + n[1] * (half + 0.2)];
  const d = Math.abs(led[0] - face);
  const E = (h) => {
    const b = Math.atan2(led[1] - h, d);
    const c = Math.cos(b - t);
    return c > 0 ? (c * Math.cos(b) ** 2) / d : 0;
  };
  const drop = led[1] - EYE;
  const dPlane = drop * Math.tan(t);
  const e = Math.abs(edge - led[0]);
  const dCorner = (drop * e) / (led[1] - at(edge));
  const reach = Math.min(dPlane, dCorner) + d;
  // The sightline that limits it: through the return's corner or along the strip's plane.
  const viaCorner = dCorner < dPlane;
  const bTop = -Math.atan2(closure(face) - led[1], d);
  const lost = (1 + Math.sin(bTop - t)) / 2;
  return { dir, face, edge, sp, bot, top, joint, foot, tip, u, n, led, d, E, reach, viaCorner, lost };
}

function panel({ side, ox, oy, xmin, xmax, hmin, hmax, title, Emax, k = 20, inset = false }) {
  const K = k;
  const X = (x) => ox + (x - xmin) * K;
  const Y = (h) => oy + (hmax - h) * K;
  const P = ([x, h]) => `${X(x).toFixed(1)},${Y(h).toFixed(1)}`;
  const poly = (pts, attrs) => `<polygon points="${pts.map(P).join(" ")}" ${attrs}/>`;
  const line = (a, b, attrs) => `<line x1="${X(a[0]).toFixed(1)}" y1="${Y(a[1]).toFixed(1)}" x2="${X(b[0]).toFixed(1)}" y2="${Y(b[1]).toFixed(1)}" ${attrs}/>`;
  const w = (xmax - xmin) * K;
  const h = (hmax - hmin) * K;
  const r = slotAngle(side);
  const { dir, face, edge, led } = r;
  const id = side;
  const g = [];
  const over = [];

  g.push(`<rect x="${ox}" y="${oy}" width="${w}" height="${h}" fill="#ffffff"/>`);
  const xs = [];
  for (let x = xmin - 1; x <= xmax + 1; x += 0.5) xs.push(x);
  g.push(poly([...xs.map((x) => [x, under(x)]), ...xs.slice().reverse().map((x) => [x, under(x) + 10])], `fill="#c8763a" fill-opacity="0.45" stroke="${ink}" stroke-width="1.5"`));
  const wallOut = face - dir * 10;
  g.push(poly([[face, hmin - 2], [face, under(face)], [wallOut, under(wallOut)], [wallOut, hmin - 2]], `fill="url(#hatch)" stroke="${ink}" stroke-width="1.5"`));
  g.push(poly([[face, hmin - 2], [face, under(face)], [face - dir * 0.8, under(face - dir * 0.8)], [face - dir * 0.8, hmin - 2]], `fill="#e9e6df" stroke="${ink}" stroke-width="1"`));

  // Light on the wall.
  const hw0 = closure(face);
  const stops = [];
  for (let i = 0; i <= 40; i++) {
    const hh = hw0 - ((hw0 - (hmin - 2)) * i) / 40;
    stops.push(`<stop offset="${(i / 40).toFixed(3)}" stop-color="${glow}" stop-opacity="${(0.95 * Math.cbrt(r.E(hh) / Emax)).toFixed(3)}"/>`);
  }
  const grad = `<linearGradient id="w-${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${Y(hw0)}" x2="0" y2="${Y(hmin - 2)}">${stops.join("")}</linearGradient>`;
  g.push(poly([[face, hw0], [face + dir * 1.2, hw0], [face + dir * 1.2, hmin - 2], [face, hmin - 2]], `fill="url(#w-${id})"`));
  const ray = (ang) => {
    const v = [-dir * Math.cos(ang), -Math.sin(ang)];
    const k = r.d / Math.cos(ang);
    return [led[0] + v[0] * k, led[1] + v[1] * k];
  };
  const lo = ray(Math.min(t + (60 * Math.PI) / 180, (85 * Math.PI) / 180));
  g.push(poly([led, [face, closure(face)], [face, lo[1]]], `fill="${glow}" fill-opacity="0.12"`));
  const hit = ray(t);
  g.push(line(led, hit, `stroke="${lamp}" stroke-width="1.4" stroke-dasharray="6 4"`));

  // Ceiling board, plumb return, closure, dark paint.
  const far = side === "door" ? xmax + 2 : xmin - 2;
  const [a, b] = [Math.min(edge, far), Math.max(edge, far)];
  g.push(poly([[a, at(a)], [b, at(b)], [b, at(b) + back], [a, at(a) + back]], `fill="${boardFill}" stroke="${ink}" stroke-width="2"`));
  const rx1 = edge + dir * BOARD;
  g.push(poly([[edge, at(edge)], [rx1, at(rx1)], [rx1, closure(rx1)], [edge, closure(edge)]], `fill="${boardFill}" stroke="${ink}" stroke-width="2"`));
  g.push(poly([[face, under(face)], [rx1, under(rx1)], [rx1, closure(rx1)], [face, closure(face)]], `fill="${boardFill}" stroke="${ink}" stroke-width="2"`));
  g.push(line([edge - dir * 0.08, closure(edge) - 0.1], [edge - dir * 0.08, at(edge) + 0.1], `stroke="${dark}" stroke-width="4"`));
  g.push(line([face, closure(face) - 0.08], [edge, closure(edge) - 0.08], `stroke="${dark}" stroke-width="4"`));

  // 135 degree angle, screw through the hanging leg, COB under the rising leg.
  g.push(`<polyline points="${[r.foot, r.joint, r.tip].map(P).join(" ")}" fill="none" stroke="${alu}" stroke-width="${BAR_T * K}" stroke-linejoin="miter" stroke-linecap="butt"/>`);
  const screwH = r.joint[1] - BAR * 0.6;
  g.push(line([edge + dir * 0.8, screwH], [r.joint[0] - dir * 0.25, screwH], `stroke="${ink}" stroke-width="2.5"`));
  g.push(line([edge + dir * 0.95, screwH - 0.25], [edge + dir * 0.95, screwH + 0.25], `stroke="${ink}" stroke-width="3"`));
  const m0 = [r.joint[0] + r.u[0] * BAR * 0.2 + r.n[0] * (BAR_T / 2 + 0.08), r.joint[1] + r.u[1] * BAR * 0.2 + r.n[1] * (BAR_T / 2 + 0.08)];
  const m1 = [r.joint[0] + r.u[0] * BAR * 0.9 + r.n[0] * (BAR_T / 2 + 0.08), r.joint[1] + r.u[1] * BAR * 0.9 + r.n[1] * (BAR_T / 2 + 0.08)];
  g.push(line(m0, m1, `stroke="#ffe9a8" stroke-width="${0.16 * K}" stroke-linecap="butt"`));
  g.push(`<circle cx="${X(led[0])}" cy="${Y(led[1])}" r="${inset ? 7 : 3.5}" fill="${lamp}"/>`);

  // Limiting sightline from the room.
  const corner = [edge, at(edge)];
  const sl = (led[1] - corner[1]) / (led[0] - corner[0]);
  const end = [corner[0] + (hmin - 2 - corner[1]) / sl, hmin - 2];
  if (!inset) g.push(line(led, end, `stroke="${soft}" stroke-width="1.4" stroke-dasharray="10 6"`));

  if (inset) {
    // The 135 degree bend between the hanging leg and the rising leg.
    const R = BAR * 0.4;
    const a0 = [r.joint[0], r.joint[1] - R];
    const a1 = [r.joint[0] + r.u[0] * R, r.joint[1] + r.u[1] * R];
    g.push(`<path d="M${X(a0[0])} ${Y(a0[1])} A${R * K} ${R * K} 0 0 ${dir > 0 ? 1 : 0} ${X(a1[0])} ${Y(a1[1])}" fill="none" stroke="${ink}" stroke-width="1.5"/>`);
    const lab = (str, x, y, color, anchor) => `<g style="paint-order:stroke;stroke:#ffffff;stroke-width:5px;stroke-linejoin:round">${text(x, y, str, { size: 15, anchor, fill: color })}</g>`;
    const an = dir > 0 ? "end" : "start";
    over.push(lab("135°", X(r.joint[0] - dir * R * 1.3), Y(r.joint[1] - R * 0.9), ink, an));
    over.push(lab("ฉากอะลูมิเนียม 135° ขา 20 มม.", X(r.tip[0] - dir * 0.3), Y(r.tip[1] + 0.25), ink, an));
    over.push(lab("COB ใต้ขาเงย → ยิงลง 45° เข้าผนัง", X(led[0] - dir * 0.6), Y(led[1] - 0.45), lamp, an));
    over.push(lab("สกรู", X(edge + dir * 1.15), Y(screwH + 0.35), ink, dir > 0 ? "start" : "end"));
    over.push(lab("ขอบฝ้า", X(edge + dir * 1.15), Y(r.foot[1] - 0.6), ink, dir > 0 ? "start" : "end"));
    const body =
      text(ox, oy - 12, title, { size: 17, weight: 600, anchor: "start", fill: ink }) +
      `<g clip-path="url(#clip-${id}i)">${g.join("")}</g>` +
      `<rect x="${ox}" y="${oy}" width="${w}" height="${h}" fill="none" stroke="${soft}" stroke-width="1"/>` +
      over.join("");
    return { defs: `<clipPath id="clip-${id}i"><rect x="${ox}" y="${oy}" width="${w}" height="${h}"/></clipPath>${grad.replace(`id="w-${id}"`, `id="w-${id}i"`).replace("", "")}`, body: body.replace(`url(#w-${id})`, `url(#w-${id}i)`), r };
  }
  // Dimensions.
  over.push(dimH(X(Math.min(face, edge)), X(Math.max(face, edge)), Y(at(edge)) + 50, `ร่อง ${slot}`));
  const rd = side === "door" ? X(edge) + 120 : X(edge) - 120;
  over.push(dimV(Y(under(edge)), Y(at(edge)), rd, "10"));

  const call = (lines, to, tx, th, color = ink) => {
    const anchor = side === "door" ? "start" : "end";
    return (
      `<line x1="${X(tx)}" y1="${Y(th) - 6}" x2="${X(to[0])}" y2="${Y(to[1])}" stroke="${color}" stroke-width="1"/>` +
      `<circle cx="${X(to[0])}" cy="${Y(to[1])}" r="3.5" fill="${color}"/>` +
      `<g style="paint-order:stroke;stroke:#ffffff;stroke-width:5px;stroke-linejoin:round">` +
      lines.map((tx2, i) => text(X(tx), Y(th) + i * 20, tx2, { size: 15, anchor, fill: color })).join("") +
      "</g>"
    );
  };
  const lx = edge + dir * 1.8;
  const base = at(edge);
  const legMid = [r.joint[0] + r.u[0] * BAR * 0.95, r.joint[1] + r.u[1] * BAR * 0.95];
  over.push(call(["สกรูขาห้อยเข้าขอบฝ้า", "ทุก ~30 ซม."], [edge + dir * 0.4, r.joint[1] - BAR * 0.6], lx, base - 3.5, ink));
  over.push(call(["ฉากอะลูมิเนียม 135° ขา 20 มม.", "ติดบนๆ ขาหนึ่งเงยเข้าผนัง"], legMid, lx, base - 7.5, ink));
  over.push(call(["ไฟเส้น COB 24V 2700K ≤10 W/ม.", `ไม่มีฝาครอบ · ยิงลง ${TILT}° เข้าผนัง`], led, lx, base - 11.5, lamp));
  over.push(call(["ขอบฝ้าตั้งดิ่ง สูง 10", "(ห้ามทำตั้งฉากกับแผ่นฝ้า)"], [edge + dir * 0.45, base + 2.5], lx, base - 15.5, ink));
  const onSight = [led[0] + (end[0] - led[0]) * 0.8, led[1] + (end[1] - led[1]) * 0.8];
  over.push(call([`ยืนห่างผนังเกิน ~${Math.round(r.reach / 5) * 5} ซม.`, "มองไม่เห็นเส้นไฟ"], onSight, lx, base - 19.5, soft));
  over.push(call(["ผนังทาสีด้าน"], [face + dir * 0.6, base - 6], face + dir * 1.6, base - 23, lamp));

  const body =
    text(ox, oy - 22, title, { size: 22, weight: 600, anchor: "start", fill: ink }) +
    `<g clip-path="url(#clip-${id})">${g.join("")}</g>` +
    `<rect x="${ox}" y="${oy}" width="${w}" height="${h}" fill="none" stroke="${soft}" stroke-width="1"/>` +
    over.join("");
  const defs = `<clipPath id="clip-${id}"><rect x="${ox}" y="${oy}" width="${w}" height="${h}"/></clipPath>${grad}`;
  return { defs, body, r };
}

let Emax = 0;
for (const side of ["door", "sofa"]) {
  const r = slotAngle(side);
  for (let hh = r.led[1] + 3; hh > r.led[1] - 40; hh -= 0.25) Emax = Math.max(Emax, r.E(hh));
}

const PW = 36;
const PH = 36;
const baseDoor = at(slot);
const baseSofa = at(ROOF.width - slot);
const door = panel({ side: "door", ox: 40, oy: 150, xmin: -6, xmax: -6 + PW, hmin: baseDoor - 25, hmax: baseDoor - 25 + PH, title: "① ผนังฝั่งประตู (ฝ้า 3.55)", Emax });
const sofa = panel({ side: "sofa", ox: 40 + PW * K + 80, oy: 150, xmin: ROOF.width + 6 - PW, xmax: ROOF.width + 6, hmin: baseSofa - 25, hmax: baseSofa - 25 + PH, title: "② ผนังฝั่งโซฟา (ฝ้า 2.30)", Emax });

const W = 40 + 2 * PW * K + 80 + 40;
const IY = 150 + PH * K + 70;
const IW = 7.5;
const IH = 5.4;
const IK = 80;
const insets = ["door", "sofa"].map((side, i) => {
  const r = slotAngle(side);
  const cx = r.edge - r.dir * 2.6;
  const xmin = cx - IW / 2;
  const hmin = r.foot[1] - 0.6;
  const ox = (i === 0 ? 40 : 40 + PW * K + 80) + (PW * K - IW * IK) / 2;
  return panel({ side, ox, oy: IY, xmin, xmax: xmin + IW, hmin, hmax: hmin + IH, title: `ขยาย 80 เท่า · ${side === "door" ? "ฝั่งประตู" : "ฝั่งโซฟา"}`, Emax, k: IK, inset: true });
});
const notes = [
  `ขอบฝ้าตั้งดิ่ง + ฉากอะลูมิเนียม 135° ติดบน · ไฟเส้น COB ไม่มีฝาครอบ · ขยาย 20 เท่า · หน่วย ซม. · เส้นประเทา = แนวสายตาที่เฉียดขอบฝ้า · เส้นประส้ม = กลางลำแสง`,
  "• ฉาก 135° แบบขายสำเร็จ: ขาหนึ่งห้อยแนบขอบฝ้าด้านในร่อง สกรูยึด อีกขาเงยเข้าผนัง 45° · แปะ COB ใต้ขาเงย หน้าไฟคว่ำ ฝุ่นไม่เกาะ · อะลูมิเนียมช่วยระบายความร้อน",
  `• แสงขึ้นไปโดนหลังร่องสีเข้ม: ฝั่งประตู ~${Math.round(door.r.lost * 100)}% · ฝั่งโซฟา ~${Math.round(sofa.r.lost * 100)}% · เลือก 45° แทนแผ่นหนุน 15°: แสงลงผนังลึกกว่า ~2 เท่า เสียแสงน้อยกว่า แลกกับเห็นเส้นไฟได้ไกลกว่าหน่อย`,
  "• COB ไม่มีเม็ด ถ้าเห็นจะเป็นเส้นสว่างเส้นเดียว · เลือก CRI 90+ · ยาว 9.6 ม. ที่ 24V ป้อนไฟกลางเส้น กันปลายเส้นหรี่ · ยึดฉากให้ตรงแนว ไม่งั้นแสงบนผนังเป็นคลื่น",
];
const NY = IY + IH * IK + 50;
const H = NY + (notes.length - 1) * 30 + 10;
const body = [
  `<rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>`,
  text(40, 50, notes[0], { size: 17, anchor: "start", fill: "#6d6a62" }),
  text(40, 80, "ตัวเลขแสงคิดจากภาพตัดสองมิติ ใช้เทียบทางเลือก ไม่ใช่ค่าวัดจริง · ระดับสายตายืน 1.60 ม.", { size: 15, anchor: "start", fill: "#9a968d" }),
  door.body,
  sofa.body,
  ...insets.map((p) => p.body),
  ...notes.slice(1).map((tx, i) => text(40, NY + i * 30, tx, { size: 16, anchor: "start", fill: ink })),
].join("\n");
const defs = `<pattern id="hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#f6f5f2"/><line x1="0" y1="0" x2="0" y2="12" stroke="#cfcbc2" stroke-width="2"/></pattern>` + door.defs + sofa.defs + insets.map((p) => p.defs).join("");
export const lightSlot = svgDoc({ x: 0, y: 0, w: W, h: H, defs, body });
