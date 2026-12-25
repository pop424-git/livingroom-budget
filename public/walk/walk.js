// Where you can stand, and how you get about. Plan metres: px west, py north.
const W = 4, L = 9.6, T = 0.1, GND = -0.45, R = 0.2;

// [px0, px1, py0, py1, z0, z1]: anything that stops a person.
const walls = [
  [-T, 0, -T, 3.45, -1, 4], [-T, 0, 3.45, 4.14, -1, 4], [-T, 0, 5.46, 6.2, -1, 4], [-T, 0, 6.2, L + T, -1, 4],
  [W, W + T, -T, L + T, -1, 4], [-T, W + T, -T, 0, -1, 4], [-T, W + T, L, L + T, -1, 4],
  [1.9, 2.0, 0, 1.6, -1, 4], [1.9, 2.05, 1.5, 1.6, -1, 4], [2.85, W, 1.5, 1.6, -1, 4],
];
const things = [
  [0.05, 1.9, 0, 0.61], [2.05, 2.89, 0, 0.47], [3.2, 4, 0.48, 0.96], [2.0, 2.09, 0.7, 1.5],
  [0, 0.39, 7.1, 9.1], [2.98, 4, 6.79, 9.6], [2.45, 4, 8.65, 9.6], [-1.02, -0.1, 2.13, 2.87], [3.57, 4, 6.05, 6.41], [1.38, 2.06, 8.7, 9.55],
  [1.98, 4, 3.23, 4.23], [1.98, 4, 4.29, 4.67], [2.2, 2.65, 2.74, 3.2], [2.76, 3.2, 2.74, 3.2], [3.32, 3.77, 2.74, 3.2],
  [0, 0.16, 2.95, 3.44], [0, 0.16, 6.18, 6.68],
  [1.69, 1.9, 0.6, 0.97], [2.93, 3.2, 0, 0.3], [0, 0.29, 6.77, 7.03], [-0.42, -0.1, 6.35, 6.95], [-0.46, -0.1, 7.05, 8.05],
].map((b) => [...b, 0, 1.2]);
for (const y of [-0.04, 2.4, 4.8, 7.2, L + 0.04]) things.push([-2.12, -1.96, y - 0.08, y + 0.08, -1, 3]);
things.push([3.0, 4.05, L + T, L + T + 0.46, -1, 1]);
const solid = walls.concat(things);

export function floorAt(x, y) {
  if (x > -2.12 && x < W + T && y > -T - 0.02 && y < L + T + 0.02) return 0;
  if (x > -1.7 && x < -0.5) {
    const o = y < 0 ? -T - y : y - L - T;
    if (o > 0 && o < 0.66) return -0.1125 * Math.min(3, Math.max(1, Math.ceil((o - 0.06) / 0.2)));
  }
  return GND;
}
const blocked = (x, y, z) => solid.some(([a, b, c, d, lo, hi]) => z + 1.5 > lo && z + 0.05 < hi && x > a - R && x < b + R && y > c - R && y < d + R);
const ok = (x, y, z) => {
  if (x < -15 || x > 14 || y < -11 || y > 15) return false;
  return floorAt(x, y) - z < 0.2 && !blocked(x, y, Math.max(z, floorAt(x, y)));
};
/** Move with sliding along whatever is in the way. */
export function step(p, dx, dy) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.08));
  for (let i = 0; i < n; i++) {
    const free = !ok(p.x, p.y, p.z);           // never trap someone who starts inside a box
    if (free || ok(p.x + dx / n, p.y, p.z)) p.x += dx / n;
    if (free || ok(p.x, p.y + dy / n, p.z)) p.y += dy / n;
    p.z = Math.max(floorAt(p.x, p.y), p.z - 0.05);
  }
}

// name, px, py, heading (degrees clockwise from north, as on a compass), pitch
export const PLACES = [
  ["หน้าบ้าน", -5.6, 12.4, 214, 2, "front"],
  ["บนเดค", -1.55, 9.0, 172, 2, "deck"],
  ["ในห้อง มองโซฟา", 0.9, 4.9, 325, -6, "sofa"],
  ["ในห้อง มองครัว", 1.3, 7.6, 188, -3, "kitchen"],
  ["โต๊ะกินข้าว", 1.2, 5.5, 222, -10, "dining"],
  ["มุมทีวี", 2.6, 6.6, 50, -5, "tv"],
  ["ห้องน้ำ", 2.42, 1.35, 214, -16, "bath"],
  ["หน้าจั่วทิศใต้", 0.6, -7, 356, 3, "south"],
  ["หลังบ้าน", 5.7, 12.6, 146, 3, "back"],
];
export const inRoom = (x, y) => x > 0 && x < W && y > 0 && y < L;
export { GND };
