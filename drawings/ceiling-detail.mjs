/**
 * Ceiling build-up at both long walls, cut across the room at 6× the section.
 *
 * Heights come from CEILING and the section's roof, so the detail moves with
 * them. What sits above the rafters' underside (rafter depth, purlins, PU
 * thickness) has not been measured: those figures are estimates and are
 * marked as such in red.
 */
import { CEILING, ROOF, svgDoc, text, dimH, dimV } from "./lib.mjs";

const ink = "#2f2e2b";
const soft = "#8a877f";
const red = "#c0453a";
const lamp = "#d9931f";
const steel = "#c8763a"; // the orange-painted roof steel
const board = "#f4f2ec";
const dark = "#4a4741";

// Estimates, to replace with site measurements.
const RAFTER = 10; // box section depth
const PURLIN = 5;
const SHEET = 3; // PU foam with its metal skin

const K = 6; // drawing units per centimetre
const BOARD = 0.9; // 9 mm gypsum
const CLINE = 2; // C-line profile depth
const CHANNEL = 1.7; // aluminium LED channel

const s = (ROOF.ridge - ROOF.wallHead) / ROOF.width; // room-side slope
const cos = Math.cos(Math.atan(s));
const cosDeck = Math.cos(Math.atan((ROOF.ridge - ROOF.wallHead) / ROOF.deck));
const under = ROOF.under;
const thick = (x, t) => t / (x >= 0 ? cos : cosDeck); // vertical depth of a layer t thick
const { hi, lo, slot, at } = CEILING;
const m = (cm) => (cm / 100).toFixed(2);

/** Centre of the LED channel on the slot side of the board's edge return. */
function ledAt(side) {
  const dir = side === "door" ? 1 : -1;
  const edge = side === "door" ? slot : ROOF.width - slot;
  return [edge - dir * (CHANNEL / 2 + 0.6), under(edge) - BOARD / cos - CHANNEL / 2 - 0.8];
}

function panel({ id, ox, oy, xmin, xmax, hmin, hmax, wall, side, clines, purlins, title, levels, notes, gapX }) {
  const X = (x) => ox + (x - xmin) * K;
  const Y = (h) => oy + (hmax - h) * K;
  const w = (xmax - xmin) * K;
  const h = (hmax - hmin) * K;
  const poly = (pts) => pts.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(" ");
  const g = [];
  const over = [];

  // Room air, then everything clipped to the panel.
  g.push(`<rect x="${ox}" y="${oy}" width="${w}" height="${h}" fill="#ffffff"/>`);

  // Roof: rafter band, purlins on it, PU sheet on top. Sampled along x so the
  // ridge kink at the door wall comes out right.
  const xs = [];
  for (let x = xmin; x <= xmax; x += 1) xs.push(x);
  if (xmin < 0 && xmax > 0 && !xs.includes(0)) xs.push(0);
  xs.sort((a, b) => a - b);
  const band = (from, to) =>
    poly([...xs.map((x) => [x, under(x) + thick(x, from)]), ...xs.slice().reverse().map((x) => [x, under(x) + thick(x, to)])]);
  g.push(`<polygon points="${band(RAFTER + PURLIN, RAFTER + PURLIN + SHEET)}" fill="#d8c39a" stroke="${ink}" stroke-width="1.2"/>`);
  g.push(`<polyline points="${poly(xs.map((x) => [x, under(x) + thick(x, RAFTER + PURLIN + SHEET)]))}" fill="none" stroke="${soft}" stroke-width="3"/>`);
  for (const px of purlins) {
    const b = under(px) + thick(px, RAFTER);
    g.push(`<rect x="${X(px - PURLIN / 2)}" y="${Y(b + PURLIN)}" width="${PURLIN * K}" height="${PURLIN * K}" fill="#e7b68e" stroke="${ink}" stroke-width="1"/>`);
  }
  g.push(`<polygon points="${band(0, RAFTER)}" fill="${steel}" fill-opacity="0.55" stroke="${ink}" stroke-width="1.2"/>`);

  // Wall: stud zone hatched between the outer and inner boards.
  {
    const [wx0, wx1] = wall; // outer face, inner face
    const top = (x) => Math.min(under(x), side === "door" ? Infinity : ROOF.wallHead);
    const pts = [[wx0, hmin - 5], [wx0, top(wx0)], [wx1, top(wx1)], [wx1, hmin - 5]];
    g.push(`<polygon points="${poly(pts)}" fill="url(#hatch-${id})" stroke="${ink}" stroke-width="1.2"/>`);
    const inner = side === "door" ? wx1 - 0.8 : wx0;
    const outer = side === "door" ? wx0 : wx1 - 1.2;
    g.push(`<rect x="${X(inner)}" y="${Y(top(inner))}" width="${0.8 * K}" height="${(top(inner) - hmin + 5) * K}" fill="#e9e6df" stroke="${ink}" stroke-width="0.8"/>`);
    g.push(`<rect x="${X(outer)}" y="${Y(top(outer))}" width="${1.2 * K}" height="${(top(outer) - hmin + 5) * K}" fill="#dcd8cf" stroke="${ink}" stroke-width="0.8"/>`);
  }

  // Ceiling board, from the slot edge into the room.
  const face = side === "door" ? 0 : ROOF.width; // room face of the wall
  const dir = side === "door" ? 1 : -1; // into the room
  const edge = face + dir * slot;
  const far = side === "door" ? xmax + 2 : xmin - 2;
  const top = under(edge); // slot back at the return, where the channel sits
  const back = BOARD / cos; // the closing board under the rafters, measured plumb
  const cx0 = Math.min(face, edge);
  const cx1 = Math.max(face, edge);
  {
    const a = Math.min(edge, far);
    const b = Math.max(edge, far);
    g.push(`<polygon points="${poly([[a, at(a)], [b, at(b)], [b, at(b) + BOARD / cos], [a, at(a) + BOARD / cos]])}" fill="${board}" stroke="${ink}" stroke-width="1.6"/>`);
    // Board closing the slot's back, straight under the rafters, and the edge
    // return up to it: as deep as the drop.
    g.push(`<polygon points="${poly([[cx0, under(cx0)], [cx1, under(cx1)], [cx1, under(cx1) - back], [cx0, under(cx0) - back]])}" fill="${board}" stroke="${ink}" stroke-width="1.4"/>`);
    const rx = side === "door" ? edge : edge - BOARD;
    g.push(`<rect x="${X(rx)}" y="${Y(top - back)}" width="${BOARD * K}" height="${(top - back - at(edge)) * K}" fill="${board}" stroke="${ink}" stroke-width="1.4"/>`);
    // Dark paint inside the slot.
    const ix = side === "door" ? edge : edge - BOARD;
    g.push(`<line x1="${X(ix) - dir * 1.5}" y1="${Y(top - back) + 1}" x2="${X(ix) - dir * 1.5}" y2="${Y(at(edge)) - 1}" stroke="${dark}" stroke-width="3"/>`);
    g.push(`<line x1="${X(cx0)}" y1="${Y(under(cx0) - back) + 1.5}" x2="${X(cx1)}" y2="${Y(under(cx1) - back) + 1.5}" stroke="${dark}" stroke-width="3"/>`);
  }

  // LED channel on the slot side of the return, tilted 45° to throw light
  // across the slot onto the wall and down it.
  {
    const [lx, lh] = ledAt(side);
    g.push(`<polygon points="${poly([[lx, lh], [face, lh - 6], [face, lh - 75], [face + dir * 2, lh - 75]])}" fill="url(#wash-${id})"/>`);
    const c = CHANNEL * K;
    const px = X(lx);
    const py = Y(lh);
    // Unrotated, the lit face is the one towards the wall; turning it 45° aims it down at the wall.
    const lit = dir > 0 ? `<rect x="${px - c / 2}" y="${py - c / 2 + 2}" width="3" height="${c - 4}" fill="${lamp}"/>` : `<rect x="${px + c / 2 - 3}" y="${py - c / 2 + 2}" width="3" height="${c - 4}" fill="${lamp}"/>`;
    g.push(`<g transform="rotate(${dir > 0 ? -45 : 45} ${px} ${py})"><rect x="${px - c / 2}" y="${py - c / 2}" width="${c}" height="${c}" fill="#e3e4e6" stroke="${ink}" stroke-width="1"/>${lit}</g>`);
  }

  // C-line profiles across the rafters, each on a hanger up to the rafter.
  for (const cx of clines) {
    const b = at(cx) + BOARD / cos;
    g.push(`<line x1="${X(cx)}" y1="${Y(b + CLINE)}" x2="${X(cx)}" y2="${Y(under(cx))}" stroke="${ink}" stroke-width="2"/>`);
    g.push(`<path d="M${X(cx - 1.75)} ${Y(b)} V${Y(b + CLINE)} H${X(cx + 1.75)} V${Y(b)}" fill="#eceef0" stroke="${ink}" stroke-width="1.4"/>`);
  }

  // Layer names written along the slope, inside or on their layer.
  {
    const rot = ((Math.atan(s) * 180) / Math.PI).toFixed(2);
    const along = (x, off, label) => {
      const tx = X(x);
      const ty = Y(under(x) + thick(x, off));
      return `<g transform="rotate(${rot} ${tx} ${ty})">${text(tx, ty, label, { size: 15, weight: 600, anchor: "start", fill: red })}</g>`;
    };
    const lx = side === "door" ? 4 : xmin + 4;
    over.push(along(lx, RAFTER / 2 - 1.2, `จันทันเหล็กกล่อง ลึก ~${RAFTER} (ประมาณ)`));
    over.push(along(lx + (side === "door" ? 38 : 44), RAFTER + PURLIN / 2 - 1.2, `แป ~${PURLIN}×${PURLIN} (ประมาณ)`));
    over.push(along(lx, RAFTER + PURLIN + SHEET + 1.2, `เมทัลชีท PU หนา ~${SHEET} (ประมาณ)`));
  }

  // The drop: ceiling to rafters' underside, the same everywhere.
  over.push(dimV(Y(under(gapX)), Y(at(gapX)), X(gapX) + 2, [`${CEILING.drop}`, "เท่ากันตลอด"]));

  // Slot width and depth.
  over.push(dimH(X(Math.min(face, edge)), X(Math.max(face, edge)), Y(at(edge)) + 40, `ร่อง ${slot}`));

  // Levels above the floor, carried out to the panel's outer side.
  const outerX = side === "door" ? ox : ox + w;
  for (const { h: lh, x: lx, label, color = ink } of levels) {
    over.push(`<line x1="${X(lx)}" y1="${Y(lh)}" x2="${outerX}" y2="${Y(lh)}" stroke="${color}" stroke-width="0.9" stroke-dasharray="5 4"/>`);
    over.push(text(side === "door" ? outerX - 10 : outerX + 10, Y(lh) + 6, label, { size: 17, weight: 600, anchor: side === "door" ? "end" : "start", fill: color }));
  }

  // Callouts.
  for (const { x: tx, h: th, to, label, color = ink, anchor = "start" } of notes) {
    const [fx, fh] = to;
    over.push(`<line x1="${X(tx)}" y1="${Y(th) - 6}" x2="${X(fx)}" y2="${Y(fh)}" stroke="${color}" stroke-width="0.9"/>`);
    over.push(`<circle cx="${X(fx)}" cy="${Y(fh)}" r="3" fill="${color}"/>`);
    const list = Array.isArray(label) ? label : [label];
    const tw = Math.max(...list.map((t) => t.length)) * 8.6 + 10;
    const bx = anchor === "end" ? X(tx) - tw + 4 : X(tx) - 6;
    over.push(`<rect x="${bx}" y="${Y(th) - 18}" width="${tw}" height="${list.length * 19 + 6}" fill="#ffffff" fill-opacity="0.9"/>`);
    list.forEach((t, i) => over.push(text(X(tx), Y(th) + i * 19, t, { size: 15, anchor, fill: color })));
  }

  const defs = `
  <clipPath id="clip-${id}"><rect x="${ox}" y="${oy}" width="${w}" height="${h}"/></clipPath>
  <pattern id="hatch-${id}" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <rect width="10" height="10" fill="#f6f5f2"/><line x1="0" y1="0" x2="0" y2="10" stroke="#cfcbc2" stroke-width="2"/>
  </pattern>
  <linearGradient id="wash-${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${Y(top - 4)}" x2="0" y2="${Y(top - 80)}">
    <stop offset="0" stop-color="#ffc85a" stop-opacity="0.85"/>
    <stop offset="1" stop-color="#ffc85a" stop-opacity="0"/>
  </linearGradient>`;

  const body =
    text(ox, oy - 22, title, { size: 22, weight: 600, anchor: "start", fill: ink }) +
    `<g clip-path="url(#clip-${id})">${g.join("")}</g>` +
    `<rect x="${ox}" y="${oy}" width="${w}" height="${h}" fill="none" stroke="${soft}" stroke-width="1"/>` +
    over.join("");
  return { defs, body };
}

const PW = 90; // panel width, cm
const PH = 115; // panel height, cm

const door = panel({
  id: "door",
  ox: 300,
  oy: 120,
  xmin: -22,
  xmax: -22 + PW,
  hmin: 395 - PH,
  hmax: 395,
  wall: [-10, 0],
  side: "door",
  clines: [22, 62],
  purlins: [-12, 28],
  gapX: 42,
  title: "① ผนังฝั่งประตูใหญ่ (ฝั่งสูง ใต้สันหลังคา)",
  levels: [
    { h: under(0), x: 0, label: `${m(under(0))} ใต้จันทันที่ผนัง` },
    { h: hi, x: slot, label: `${m(hi)} ระดับฝ้าที่แนวผนัง`, color: soft },
    { h: at(slot), x: slot + 1, label: `${m(at(slot))} ขอบฝ้า` },
  ],
  notes: [
    { x: 30, h: 312, to: [22, at(22) + BOARD + 1], label: ["C-line ห่าง ~60", "แขวนกับจันทัน ตัวแขวนยาวเท่ากัน"] },
    { x: 46, h: 325, to: [60, at(60)], label: "ยิปซัมกันชื้น 9 มม." },
    { x: 18, h: 296, to: ledAt("door"), label: ["LED COB 24V 2700K รางเอียง 45°", "ติดหลังขอบฝ้า ยิงเฉียงใส่ผนัง"], color: lamp },
    { x: -20, h: 288, to: [0.2, 330], label: ["ผนังสว่างเป็นแถบกว้าง", "รอยต่อแผ่นไม่ขึ้นเงา"], color: lamp },
  ],
});

const sofa = panel({
  id: "sofa",
  ox: 920,
  oy: 120,
  xmin: ROOF.width + 22 - PW,
  xmax: ROOF.width + 22,
  hmin: 300 - PH,
  hmax: 300,
  wall: [ROOF.width, ROOF.width + 10],
  side: "sofa",
  clines: [ROOF.width - 22, ROOF.width - 62],
  purlins: [ROOF.width - 30, ROOF.width + 18],
  gapX: ROOF.width - 42,
  title: "② ผนังฝั่งโซฟา (ฝั่งต่ำ จันทันวางบนหัวผนัง)",
  levels: [
    { h: ROOF.wallHead, x: ROOF.width, label: `${m(ROOF.wallHead)} หัวผนัง = ใต้จันทัน` },
    { h: at(ROOF.width - slot), x: ROOF.width - slot - 1, label: `${m(at(ROOF.width - slot))} ขอบฝ้า` },
    { h: lo, x: ROOF.width - slot, label: `${m(lo)} ระดับฝ้าที่แนวผนัง`, color: soft },
  ],
  notes: [
    { x: ROOF.width - 66, h: 222, to: [ROOF.width - 5, under(ROOF.width - 5) - 2], label: ["หลังร่องคือใต้จันทันพอดี", "ฝ้าฝั่งนี้เลยต้องลงมาที่ 2.30", "ทาสีเข้มด้านใน ปิดด้านหลังร่อง"] },
    { x: ROOF.width - 66, h: 198, to: ledAt("sofa"), label: ["LED รางเอียง 45° หลังขอบฝ้า", "ยิงเฉียงใส่ผนัง"], color: lamp },
  ],
});

const notes = [
  [`ฝ้าแขวนขนานกับจันทัน ต่ำกว่าใต้จันทัน ${CEILING.drop} ซม. เท่ากันตลอดแนว: ตัวแขวนยาวเท่ากันทุกตัว · เหนือแผ่นฝ้าเหลือ ~${Math.round(CEILING.drop - BOARD / cos)} พอแค่ C-line กับตัวแขวน`, ink],
  ["LED ติดด้านในขอบฝ้า ยิงเฉียงข้ามร่องใส่ผนัง: แสงเกลี่ยกว่าส่องเลียผนังลงตรงๆ รอยต่อแผ่นไม่ขึ้นเงา และมองไม่เห็นเม็ด LED จากในห้อง", lamp],
  ["ไม่ใส่ฉนวนบนฝ้า (29 พ.ย.) ใช้โฟม PU ของหลังคาแทน · ฉนวนม้วนที่มีเอาไปใส่หน้าจั่วฝั่งห้องน้ำ", ink],
  ["ตัวแดง = ยังไม่ได้วัด ประมาณจากรูป · ความสูงจากพื้นตามแบบฝ้า (CEILING) และหลังคาในรูปตัด", red],
  ["คานเหล็กเทาที่วิ่งตามยาวใต้จันทันยังไม่อยู่ในรูปนี้: วัดก่อนตีโครง ถ้าท้องคานต่ำกว่าหลังแผ่นฝ้า ต้องลดฝ้าหรือทำกล่องหุ้มคาน", red],
];

const W = 1800;
const H = 120 + PH * K + 120 + notes.length * 28;
const body = [
  `<rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>`,
  text(40, 50, "รายละเอียดฝ้าเฉียงกับร่องไฟซ่อน · ตัดขวางห้อง มองไปทางทิศเหนือ · ขยาย 6 เท่าของรูปตัด · หน่วย ซม.", { size: 19, anchor: "start", fill: "#6d6a62" }),
  door.body,
  sofa.body,
  ...notes.map(([t, fill], i) => text(40, 120 + PH * K + 90 + i * 28, t, { size: 16, anchor: "start", fill })),
].join("\n");

export const ceilingDetail = svgDoc({ x: 0, y: 0, w: W, h: H, defs: door.defs + sofa.defs, body });
