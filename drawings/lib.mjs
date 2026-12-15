/** Shared helpers for the drawings. All coordinates are centimetres. */

// Leelawadee UI ships with Windows and stacks Thai vowels and tone marks correctly.
export const FONT = "Leelawadee UI, Tahoma, sans-serif";

const INK = "#3b3a36";

// Dimension figures are what people read off the plan, so they get the big type.
const DIM = { size: 20, weight: 500 };

const escape = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function text(x, y, value, { size = 14, weight = 400, anchor = "middle", fill = INK } = {}) {
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}">${escape(value)}</text>`;
}

/** Lines of text stacked around y. */
function lines(x, y, value, opts) {
  const list = Array.isArray(value) ? value : [value];
  const step = (opts.size ?? 14) * 1.25;
  const top = y - ((list.length - 1) * step) / 2;
  return list.map((line, i) => text(x, top + i * step, line, opts)).join("");
}

const tick = (x, y) => `<line x1="${x - 5}" y1="${y + 5}" x2="${x + 5}" y2="${y - 5}" stroke="${INK}" stroke-width="1.3"/>`;

/** Horizontal dimension from x0 to x1 at height y, label above the line. */
export function dimH(x0, x1, y, label) {
  return `<g><line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="${INK}" stroke-width="0.9"/>${tick(x0, y)}${tick(x1, y)}${lines((x0 + x1) / 2, y - 9, label, DIM)}</g>`;
}

/** Vertical dimension from y0 to y1 at x; label sits on the outer side. */
export function dimV(y0, y1, x, label) {
  const left = x < 0;
  const opts = { ...DIM, anchor: left ? "end" : "start" };
  return `<g><line x1="${x}" y1="${y0}" x2="${x}" y2="${y1}" stroke="${INK}" stroke-width="0.9"/>${tick(x, y0)}${tick(x, y1)}${lines(left ? x - 10 : x + 10, (y0 + y1) / 2 + DIM.size * 0.35, label, opts)}</g>`;
}

export function svgDoc({ x, y, w, h, defs = "", body, font = FONT }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}" font-family="${font}">
<defs>${defs}</defs>
${body}
</svg>
`;
}

/**
 * Underside of the rafters, shared by every drawing that shows the roof.
 *
 * As built, estimated from site photos (Nov 2026): the ridge came down from
 * 4.00 to about 3.65 and sits over the door wall; the deck post heads and the
 * sofa wall head stay at 2.40. Replace with measured figures when they come in.
 */
const RIDGE = 365;
const WALL_HEAD = 240;
const WIDTH = 400;
const DECK = 200;
export const ROOF = {
  ridge: RIDGE,
  wallHead: WALL_HEAD,
  width: WIDTH,
  deck: DECK,
  /** Underside of the rafters at x: 0 at the door wall, the room to 400, the deck negative. */
  under: (x) => (x >= 0 ? RIDGE - ((RIDGE - WALL_HEAD) * x) / WIDTH : RIDGE + ((RIDGE - WALL_HEAD) * x) / DECK),
};

/**
 * The room's ceiling, shared by the section and the wall elevations.
 *
 * It hangs a fixed drop under the rafters, so it runs parallel to the roof and
 * every hanger is the same length: 355 at the door wall down to 230 at the sofa
 * wall. As built (photos 15 Dec 2026) it runs right up to both long walls: the
 * floating edge and the down-light slot of the earlier design were dropped.
 * Along each long wall a cove trough hangs under it instead (CEILING.cove), and
 * the hidden strip in the trough lights the ceiling, not the wall (see
 * light-slot.mjs). The gable walls keep their shadow gaps. The toilet has its
 * own flat ceiling at 230.
 */
const DROP = 10;
export const CEILING = {
  drop: DROP,
  hi: RIDGE - DROP,
  lo: WALL_HEAD - DROP,
  /**
   * The cove trough on each long wall, in centimetres, estimated from the
   * 15 Dec photos and not yet measured. A floor `out` deep runs level from the
   * wall face, a plumb lip `lip` tall stands at its outer edge, and the lip's
   * top sits `gap` below the ceiling, measured plumb at the lip. The strip lies
   * on a 45° aluminium angle in the floor's back corner, against the wall,
   * facing out and up; its centre is `strip` from the wall face and above the
   * floor's top.
   */
  cove: { out: 15, lip: 10, gap: 10, strip: 1.8 },
  bath: 230,
  /** Ceiling height at x across the room, 0 at the door wall. */
  at: (x) => ROOF.under(x) - DROP,
};

/**
 * The cove at one wall, in u = distance from the wall face into the room.
 *
 * `board` is the trough's board thickness. Returns the ceiling height `ceil(u)`,
 * the lip's top and the trough's underside, the strip centre, and `hit`: where
 * the lowest ray from the strip over the lip's inner top lands on the ceiling.
 * Every ray steeper than that one lands between the wall and `hit`; the lip
 * hides the strip from anywhere in the room below the lip's top.
 */
export function coveAt(side, board = 0.9) {
  const { out, lip, gap, strip } = CEILING.cove;
  const gx = (u) => (side === "door" ? u : ROOF.width - u);
  const ceil = (u) => CEILING.at(gx(u));
  const top = ceil(out) - gap;
  const bottom = top - lip;
  const floor = bottom + board;
  const led = [strip, floor + strip];
  const corner = [out - board, top];
  const k = (corner[1] - led[1]) / (corner[0] - led[0]);
  const m = ceil(1) - ceil(0);
  const hitU = (ceil(0) - led[1] + k * led[0]) / (k - m);
  return { gx, ceil, top, bottom, floor, led, corner, hit: [hitU, ceil(hitU)], ray: k };
}

/**
 * Steps at each end of the engawa, shared by every drawing.
 *
 * Three treads, so four risers share the 45 drop from deck to ground. Each
 * tread is a slab that runs 8 back under the nosing above it, so the treads
 * nest and the flight stays short. The flight is open, as in the reference
 * photo: no risers and no solid support, only the slabs on two sloping steel
 * stringers set 20 in from each side, so you see through under every tread.
 * The flight is 120 wide, centred on the 200 deck: 40 clear of the gable wall
 * line (the front wall face) and 40 in from the deck's outer edge.
 */
export const STAIR = {
  count: 3,
  width: 120,
  inset: 40, // clear of the wall line, and of the deck's outer edge
  rise: 45 / 4, // 11.25
  going: 20, // nosing to nosing
  lap: 8, // each slab runs this far under the one above
  tread: 28, // going + lap
  slab: 5, // tread board thickness
  stringer: { inset: 20, w: 8, depth: 6 }, // two steel stringers under the slabs
};
STAIR.run = STAIR.count * STAIR.going; // 60 out from the deck end
/** Tread k (1 = top): height of its top below the deck, and its nosing distance from the deck end. */
STAIR.at = (k) => ({ drop: k * STAIR.rise, out: k * STAIR.going });
/**
 * A stringer seen side on, as [out from the deck end, height above ground]
 * points: a sloping bar under the middle of the top and bottom slabs, from the
 * deck's rim beam down to a footing on the ground.
 */
STAIR.stringerSide = (() => {
  const mid = (k) => {
    const { drop, out } = STAIR.at(k);
    return [(Math.max(out - STAIR.tread, 0) + out) / 2, 45 - drop - STAIR.slab];
  };
  const [x1, h1] = mid(1);
  const [x2, h2] = mid(STAIR.count);
  const slope = (h1 - h2) / (x2 - x1);
  const top = (x) => h1 - slope * (x - x1);
  const foot = x1 + h1 / slope; // where the top edge meets the ground
  const d = STAIR.stringer.depth;
  return [[0, top(0)], [foot, 0], [foot - d / slope, 0], [0, top(0) - d]];
})();
