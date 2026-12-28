// Can you walk from the drive to every place, only by taking real steps? node tools/walk_test.mjs
import { step, floorAt, PLACES, SEATS, seatNear } from "../web/walk.js";
const G = 0.1, key = (x, y) => `${Math.round(x / G)},${Math.round(y / G)}`;
const start = { x: -5.6, y: 12.4, z: floorAt(-5.6, 12.4) }, seen = new Map([[key(start.x, start.y), start]]), queue = [start];
while (queue.length) {
  const p = queue.shift();
  for (const [dx, dy] of [[G, 0], [-G, 0], [0, G], [0, -G]]) {
    const q = { ...p }; step(q, dx, dy); for (let i = 0; i < 5; i++) step(q, 0, 0);
    if (Math.hypot(q.x - p.x, q.y - p.y) < G * 0.6) continue;
    const k = key(q.x, q.y); if (!seen.has(k)) { seen.set(k, q); queue.push(q); }
  }
}
let bad = 0;
const check = (name, ok) => { console.log(ok ? "ok  " : "FAIL", name); bad += !ok; };
for (const [n, x, y] of PLACES) check(n, [...seen.values()].some((p) => Math.hypot(p.x - x, p.y - y) < 0.15));
const offered = new Set([...seen.values()].map(seatNear));
for (const s of SEATS) check(`seat offered: ${s[1]}, ${s[2]}`, offered.has(s));
const at = (x, y) => [...seen.values()].some((p) => Math.hypot(p.x - x, p.y - y) < 0.15);
check("by the toilet", at(2.9, 1.0)); check("kitchen counter", at(1.2, 0.95)); check("between sofa and TV", at(1.6, 7.6));
check("not inside a wall", !at(-0.05, 1.5)); check("not through the west wall", !at(4.05, 5)); check("not on the dining table", !at(3, 3.7)); check("not on the sofa", !at(3.6, 7.5));
for (const [n, s] of [["south stairs", -1], ["north stairs", 1]]) {
  const p = { x: -1.1, y: s < 0 ? -1.6 : 11.2, z: -0.45 }; for (let i = 0; i < 60; i++) step(p, 0, -s * 0.04);
  check(`${n} climb to the deck (z ${p.z.toFixed(2)})`, p.z === 0);
  const q = { x: -0.35, y: s < 0 ? -1.6 : 11.2, z: -0.45 }; for (let i = 0; i < 60; i++) step(q, 0, -s * 0.04);
  check(`${n}: no climbing beside them`, q.z < -0.4);
}
console.log(seen.size, "spots reached"); process.exit(bad ? 1 : 0);
