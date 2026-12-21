// Snowman queueing for hot coffee — wordless 1024x1024 PNG.
// Dependency-free Node: own PNG encoder (node:zlib deflate + CRC32).
// Scene: a large snowman waits at the back of a diagonal cafe queue,
// coin raised, melt puddle spreading, eyes on one steaming red cup.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 1024, H = 1024;
const px = new Uint8Array(W * H * 4);

type C = [number, number, number, number?];
const col = (hex: string, a = 255): C => [
  parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16), a,
];

function set(x: number, y: number, c: C) {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4, a = (c[3] ?? 255) / 255;
  px[i] = px[i] * (1 - a) + c[0] * a;
  px[i + 1] = px[i + 1] * (1 - a) + c[1] * a;
  px[i + 2] = px[i + 2] * (1 - a) + c[2] * a;
  px[i + 3] = 255;
}
function rect(x: number, y: number, w: number, h: number, c: C) {
  for (let j = Math.floor(y); j < y + h; j++)
    for (let i = Math.floor(x); i < x + w; i++) set(i, j, c);
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: C) {
  for (let j = Math.floor(cy - ry); j <= cy + ry; j++)
    for (let i = Math.floor(cx - rx); i <= cx + rx; i++) {
      const dx = (i - cx) / rx, dy = (j - cy) / ry;
      if (dx * dx + dy * dy <= 1) set(i, j, c);
    }
}
const circle = (cx: number, cy: number, r: number, c: C) => ellipse(cx, cy, r, r, c);
function ring(cx: number, cy: number, rx: number, ry: number, t: number, c: C) {
  for (let j = Math.floor(cy - ry - t); j <= cy + ry + t; j++)
    for (let i = Math.floor(cx - rx - t); i <= cx + rx + t; i++) {
      const d = Math.sqrt(((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2);
      if (Math.abs(d - 1) * Math.min(rx, ry) <= t) set(i, j, c);
    }
}
function arc(cx: number, cy: number, r: number, a0: number, a1: number, t: number, c: C) {
  const n = Math.max(8, Math.ceil(Math.abs(a1 - a0) * r));
  for (let s = 0; s <= n; s++) {
    const a = a0 + (a1 - a0) * s / n;
    circle(cx + Math.cos(a) * r, cy + Math.sin(a) * r, t / 2, c);
  }
}
function line(x1: number, y1: number, x2: number, y2: number, t: number, c: C) {
  const n = Math.max(2, Math.ceil(Math.hypot(x2 - x1, y2 - y1)));
  for (let s = 0; s <= n; s++)
    circle(x1 + (x2 - x1) * s / n, y1 + (y2 - y1) * s / n, t / 2, c);
}
function triangle(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, c: C) {
  const minX = Math.floor(Math.min(x1, x2, x3)), maxX = Math.ceil(Math.max(x1, x2, x3));
  const minY = Math.floor(Math.min(y1, y2, y3)), maxY = Math.ceil(Math.max(y1, y2, y3));
  const area = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3);
  for (let j = minY; j <= maxY; j++) for (let i = minX; i <= maxX; i++) {
    const a = ((y2 - y3) * (i - x3) + (x3 - x2) * (j - y3)) / area;
    const b = ((y3 - y1) * (i - x3) + (x1 - x3) * (j - y3)) / area;
    if (a >= 0 && b >= 0 && a + b <= 1) set(i, j, c);
  }
}
function rrect(x: number, y: number, w: number, h: number, r: number, c: C) {
  rect(x + r, y, w - 2 * r, h, c); rect(x, y + r, w, h - 2 * r, c);
  circle(x + r, y + r, r, c); circle(x + w - r, y + r, r, c);
  circle(x + r, y + h - r, r, c); circle(x + w - r, y + h - r, r, c);
}
function gradient(c1: C, c2: C) {
  for (let j = 0; j < H; j++) {
    const t = j / H;
    rect(0, j, W, 1, [c1[0] + (c2[0] - c1[0]) * t, c1[1] + (c2[1] - c1[1]) * t, c1[2] + (c2[2] - c1[2]) * t]);
  }
}
function glow(cx: number, cy: number, r: number, c: C) {
  for (let i = 6; i >= 1; i--) circle(cx, cy, r * i / 6, [c[0], c[1], c[2], 16]);
}
const shadow = (x: number, y: number, rx: number) => ellipse(x, y, rx, rx * 0.22, col("#1c1208", 80));

// Deterministic pseudo-random for snow / sparkle placement.
let seed = 20261221;
const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

// ---------- palette ----------
const ink = col("#20303f"), snow = col("#f8fcff");
const warmWall = col("#f3d9ae"), wood = col("#8a5a33"), woodDark = col("#5f3d22");
const red = col("#c93b3b"), teal = col("#2e7d7b"), mustard = col("#e0a83c");
const cream = col("#fff6e8"), gold = col("#f2c14e");

// ---------- background: cold left, warm cafe right ----------
gradient(col("#1d3a5f"), col("#7fa8c9"));
rect(560, 0, 464, 760, warmWall);                       // warm cafe wall
for (let i = 0; i < 9; i++) rect(560, 84 * i, 464, 3, col("#e6c48f", 120));
glow(880, 300, 330, col("#ffca7a"));                    // cafe warmth
// floor
rect(0, 760, W, 264, col("#6b4a2f"));
for (let i = 0; i < 12; i++) line(i * 96 - 120, 1024, i * 96 + 60, 760, 4, col("#54381f", 160));
rect(0, 756, W, 8, col("#3f2a18"));
// rug under the queue, pointing at the counter
triangle(120, 1006, 700, 792, 760, 1006, col("#7d3b47"));
triangle(180, 992, 688, 818, 716, 992, col("#96505c"));

// big frosty window, left
rrect(48, 70, 400, 470, 26, col("#dcefff"));
rrect(66, 88, 364, 434, 18, col("#a9cdea"));
rect(238, 88, 14, 434, col("#dcefff")); rect(66, 292, 364, 14, col("#dcefff"));
ellipse(150, 470, 150, 60, snow); ellipse(350, 486, 140, 52, snow); // drifts
triangle(96, 440, 150, 300, 204, 440, col("#2e6b5e"));              // pines
triangle(112, 372, 150, 272, 188, 372, col("#35755f"));
triangle(310, 452, 362, 322, 414, 452, col("#35755f"));
triangle(328, 388, 362, 300, 396, 388, col("#2e6b5e"));
circle(150, 268, 7, gold); circle(362, 296, 7, gold);
for (let i = 0; i < 130; i++) circle(70 + rnd() * 356, 92 + rnd() * 420, 2 + rnd() * 4, col("#ffffff", 220));
circle(372, 140, 34, col("#fff3c4"));                               // pale moon
circle(360, 132, 30, col("#a9cdea"));                               // crescent bite
// frost creeping into the window corners
for (const [fx, fy] of [[78, 100], [418, 100], [78, 510], [418, 510]] as const)
  for (let i = 0; i < 26; i++)
    circle(fx + (rnd() - 0.5) * 90, fy + (rnd() - 0.5) * 70, 4 + rnd() * 13, col("#ffffff", 90));
// wreath on the window frame
ring(470, 150, 34, 34, 13, col("#2e6b5e"));
for (let i = 0; i < 8; i++) {
  const a = i / 8 * Math.PI * 2;
  circle(470 + Math.cos(a) * 34, 150 + Math.sin(a) * 34, 6, i % 2 ? red : gold);
}
triangle(458, 190, 482, 190, 470, 210, red);

// string lights across the warm wall
for (let s = 0; s <= 60; s++) {
  const x = 560 + s * 7.7, y = 66 + Math.sin(s / 60 * Math.PI) * 46;
  circle(x, y, 3, ink);
  if (s % 5 === 0) { circle(x, y + 14, 17, col("#ffd98a", 70)); circle(x, y + 14, 8, gold); }
}

// menu board: shapes only, no letters or numbers
rrect(638, 142, 346, 226, 16, woodDark);
rrect(650, 154, 322, 202, 12, col("#2c3e3a"));
ring(732, 228, 34, 26, 5, cream);                                   // cup icon
rect(702, 205, 60, 6, cream); ring(774, 227, 13, 15, 5, cream);
line(718, 182, 724, 164, 5, col("#bfe3dd")); line(744, 182, 750, 164, 5, col("#bfe3dd"));
circle(854, 210, 26, mustard); circle(854, 210, 12, col("#b97a1e")); // pastry icon
triangle(830, 302, 878, 264, 926, 302, col("#e8b4b8"));             // cake slice
rect(830, 302, 96, 12, cream); circle(878, 260, 9, red);
for (let i = 0; i < 3; i++) { circle(692 + i * 34, 326, 7, cream); circle(858 + i * 34, 326, 7, col("#bfe3dd")); }

// wall clock, hands only — still no numerals
circle(606, 452, 34, cream); ring(606, 452, 34, 34, 6, woodDark);
line(606, 452, 606, 430, 6, ink); line(606, 452, 624, 462, 6, ink); circle(606, 452, 5, red);

// shelves with mugs and jars above the counter's left end
rect(640, 424, 190, 10, woodDark);
for (let i = 0; i < 4; i++) {
  const mx = 656 + i * 46;
  rrect(mx, 396, 28, 28, 6, [red, teal, mustard, col("#7a4a8c")][i]);
  ring(mx + 32, 410, 7, 9, 4, [red, teal, mustard, col("#7a4a8c")][i]);
}
rect(640, 486, 120, 9, woodDark);
for (let i = 0; i < 3; i++) {
  rrect(650 + i * 40, 452, 30, 34, 6, col("#cfe8ef", 170));
  ellipse(665 + i * 40, 476, 12, 9, col("#6b4226"));
  rect(650 + i * 40, 448, 30, 8, woodDark);
}

// pendant lamps over counter
for (const lx of [700, 850, 985]) {
  line(lx, 0, lx, 96, 5, ink);
  triangle(lx - 42, 140, lx + 42, 140, lx, 92, col("#b3543f"));
  circle(lx, 150, 34, col("#ffd98a", 80)); circle(lx, 146, 12, col("#ffe9b0"));
}

// ---------- barista bear (drawn before counter, so he stands behind it) ----------
circle(838, 428, 46, col("#9a6a44")); circle(802, 392, 17, col("#9a6a44")); circle(874, 392, 17, col("#9a6a44"));
circle(802, 392, 8, col("#e8c39a")); circle(874, 392, 8, col("#e8c39a"));
ellipse(838, 448, 24, 17, col("#e8c39a")); circle(838, 440, 7, ink);
circle(820, 420, 6, ink); circle(856, 420, 6, ink);
ellipse(808, 436, 9, 6, col("#e8a08a", 170)); ellipse(868, 436, 9, 6, col("#e8a08a", 170));
rect(782, 462, 112, 90, teal); rect(812, 462, 52, 90, cream);       // apron
line(884, 492, 928, 520, 24, col("#9a6a44"));                       // paw reaching out
circle(934, 524, 15, col("#9a6a44"));

// ---------- counter (right) ----------
rect(716, 560, 308, 300, wood);
for (let i = 0; i < 5; i++) rect(736 + i * 58, 584, 40, 252, col("#7a4e2a"));
for (let i = 0; i < 5; i++) ring(756 + i * 58, 710, 15, 15, 4, col("#6b4226", 150));
rrect(692, 528, 332, 44, 12, woodDark);                             // counter top
rect(716, 824, 308, 36, woodDark);
// espresso machine behind the pastry case
rrect(902, 408, 104, 122, 12, col("#9aa7b1"));
rect(902, 408, 104, 22, col("#77828c"));
circle(928, 462, 10, ink); circle(964, 462, 10, red);
rect(938, 486, 34, 16, col("#5c666f")); line(1000, 470, 1012, 512, 7, col("#5c666f"));
// pastry case
rrect(742, 452, 150, 78, 14, col("#cfe8ef", 140));
circle(782, 500, 22, mustard); circle(838, 502, 20, col("#e8b4b8")); circle(812, 478, 16, col("#a9744f"));
circle(782, 500, 9, col("#b97a1e")); circle(838, 502, 8, red);
line(756, 462, 800, 516, 7, col("#ffffff", 120));                   // glass shine
rect(742, 522, 150, 8, woodDark);
// the prize: steaming cup on the counter, warm halo
glow(950, 500, 96, col("#ffb45e"));
ellipse(948, 540, 52, 12, cream);
rrect(912, 478, 72, 56, 12, red); rect(912, 478, 72, 14, col("#7a3b1e"));
ellipse(948, 484, 26, 7, col("#a9744f"));
ring(992, 506, 16, 18, 7, red);
for (const sx of [932, 954, 972]) {
  for (let s = 0; s <= 24; s++) {
    const t = s / 24;
    circle(sx + Math.sin(t * 5.2) * 9, 462 - t * 74, 5.5 - t * 2, col("#ffffff", 205 - t * 130));
  }
}
// little heart in the steam — he loves this place
circle(941, 372, 9, col("#f2a0a8", 220)); circle(959, 372, 9, col("#f2a0a8", 220));
triangle(933, 376, 967, 376, 950, 398, col("#f2a0a8", 220));

// ---------- queue: diagonal from snowman up to counter ----------
// queue rope on stanchions guiding the line
for (const [qx, qy] of [[612, 820], [486, 900]] as const) {
  shadow(qx, qy + 66, 30);
  line(qx, qy, qx, qy + 62, 8, col("#8a94a0")); circle(qx, qy - 4, 10, gold);
  ellipse(qx, qy + 64, 26, 8, col("#5c666f"));
}
for (let s = 0; s <= 40; s++) {
  const t = s / 40;
  circle(612 - 126 * t, 824 + 76 * t + Math.sin(t * Math.PI) * 22, 6, red);
}
// wet footprints trailing in from the cold
for (let i = 0; i < 7; i++) {
  const fx = 96 + i * 44, fy = 986 - i * 17;
  ellipse(fx, fy, 15, 8, col("#bfe0f2", 120 - i * 12));
  ellipse(fx + 20, fy - 12, 15, 8, col("#bfe0f2", 105 - i * 12));
}

function penguin(x: number, y: number, s: number) {
  shadow(x, y + 52 * s, 40 * s);
  ellipse(x, y, 34 * s, 46 * s, col("#33475e"));
  ellipse(x + 6 * s, y + 10 * s, 22 * s, 32 * s, cream);
  circle(x + 12 * s, y - 30 * s, 5 * s, ink);
  triangle(x + 24 * s, y - 24 * s, x + 44 * s, y - 18 * s, x + 24 * s, y - 12 * s, mustard);
  ellipse(x - 34 * s, y + 4 * s, 10 * s, 26 * s, col("#2a3c50"));
  ellipse(x - 14 * s, y + 48 * s, 16 * s, 7 * s, mustard);
  ellipse(x + 20 * s, y + 48 * s, 16 * s, 7 * s, mustard);
  rrect(x - 30 * s, y - 44 * s, 62 * s, 14 * s, 7 * s, red);        // scarf band
  rrect(x + 14 * s, y - 32 * s, 13 * s, 34 * s, 6 * s, col("#a82e2e"));
}
function bundledKid(x: number, y: number, s: number, coat: C, hat: C) {
  shadow(x, y + 118 * s, 50 * s);
  rrect(x - 38 * s, y - 6 * s, 76 * s, 96 * s, 30 * s, coat);       // puffy coat
  line(x, y + 2 * s, x, y + 86 * s, 5 * s, col("#000000", 70));
  for (let i = 0; i < 3; i++) circle(x, y + (22 + i * 26) * s, 5 * s, cream);
  circle(x, y - 34 * s, 30 * s, col("#f2c49b"));                     // face
  ellipse(x, y - 52 * s, 34 * s, 20 * s, hat);                       // hat
  circle(x, y - 74 * s, 11 * s, cream);                              // pompom
  circle(x + 12 * s, y - 34 * s, 4.5 * s, ink);
  arc(x + 12 * s, y - 26 * s, 9 * s, 0.3, 2.2, 4 * s, col("#8a4a33"));
  ellipse(x + 20 * s, y - 22 * s, 8 * s, 5 * s, col("#f0a08a", 200));
  rrect(x - 32 * s, y - 14 * s, 64 * s, 16 * s, 8 * s, hat);         // scarf
  line(x + 30 * s, y + 26 * s, x + 58 * s, y + 48 * s, 17 * s, coat); // arm
  circle(x + 60 * s, y + 50 * s, 10 * s, col("#f2c49b"));
  rrect(x + 52 * s, y + 28 * s, 26 * s, 30 * s, 5 * s, cream);       // held cup
  rect(x + 52 * s, y + 28 * s, 26 * s, 8 * s, red);
  rect(x - 30 * s, y + 88 * s, 20 * s, 26 * s, ink); rect(x + 10 * s, y + 88 * s, 20 * s, 26 * s, ink);
  ellipse(x - 20 * s, y + 116 * s, 17 * s, 7 * s, col("#3a2a1c"));   // boots
  ellipse(x + 20 * s, y + 116 * s, 17 * s, 7 * s, col("#3a2a1c"));
}
penguin(640, 700, 0.95);
bundledKid(548, 742, 0.92, teal, mustard);
// fox in a coat
shadow(452, 884, 56);
triangle(414, 860, 366, 908, 430, 898, col("#e07b39"));              // tail first
triangle(414, 860, 392, 892, 430, 898, cream);
rrect(414, 782, 78, 92, 30, col("#7a4a8c"));
for (let i = 0; i < 3; i++) circle(452, 806 + i * 26, 5, gold);
circle(452, 752, 34, col("#e07b39"));
triangle(424, 730, 432, 692, 452, 722, col("#e07b39"));
triangle(462, 722, 484, 692, 490, 732, col("#e07b39"));
triangle(431, 724, 436, 704, 447, 720, col("#5f3d22"));
triangle(468, 720, 480, 704, 483, 726, col("#5f3d22"));
ellipse(474, 766, 18, 13, cream); circle(490, 760, 6, ink); circle(462, 744, 5, ink);
ellipse(452, 772, 10, 6, col("#f0a08a", 180));
rrect(420, 776, 66, 16, 8, teal);
line(484, 812, 522, 842, 16, col("#7a4a8c")); circle(526, 846, 10, col("#e07b39"));

// ---------- hero snowman, back of the queue ----------
ellipse(252, 946, 176, 32, col("#9fd0e8", 190));                    // melt puddle
ellipse(252, 940, 128, 21, col("#c4e6f5", 205));
ellipse(196, 936, 44, 9, col("#ffffff", 150));                      // puddle shine
circle(356, 954, 12, col("#9fd0e8", 170)); circle(140, 958, 9, col("#9fd0e8", 170));
const outline = col("#8fb8d8", 200);
circle(252, 806, 128, snow); ring(252, 806, 128, 128, 4, outline);  // base
ellipse(302, 858, 78, 60, col("#dceef9", 130));                     // shading
ellipse(196, 752, 52, 34, col("#ffffff", 160));                     // highlight
circle(252, 636, 94, snow); ring(252, 636, 94, 94, 4, outline);     // belly
ellipse(294, 674, 56, 46, col("#dceef9", 130));
circle(252, 478, 72, snow); ring(252, 478, 72, 72, 4, outline);     // head
ellipse(286, 508, 40, 34, col("#dceef9", 120));
ellipse(222, 444, 30, 20, col("#ffffff", 170));
circle(252, 560, 9, ink); circle(252, 606, 9, ink); circle(252, 652, 9, ink); // buttons
circle(249, 557, 3, cream); circle(249, 603, 3, cream); circle(249, 649, 3, cream);
// stick arms: one raised holding a coin toward the counter
line(176, 620, 84, 540, 11, woodDark);
line(84, 540, 58, 506, 7, woodDark); line(84, 540, 104, 502, 7, woodDark);
line(330, 618, 448, 556, 11, woodDark);
line(448, 556, 478, 524, 7, woodDark); line(448, 556, 486, 562, 7, woodDark);
glow(492, 548, 44, col("#ffd98a"));
circle(492, 548, 26, gold); circle(492, 548, 19, col("#d99a26")); circle(492, 548, 12, gold); // coin
circle(484, 540, 5, col("#fff3c4"));
// face: hopeful, looking right at the coffee
circle(272, 462, 8, ink); circle(232, 462, 8, ink);
circle(275, 459, 3, cream); circle(235, 459, 3, cream);
arc(232, 448, 13, 3.6, 5.6, 5, col("#5a7a96"));                     // brows, raised
arc(272, 448, 13, 3.6, 5.6, 5, col("#5a7a96"));
triangle(252, 478, 352, 494, 252, 502, col("#ef7d2d"));             // carrot nose
line(262, 486, 300, 490, 4, col("#c95d18")); line(300, 490, 332, 493, 4, col("#c95d18"));
for (let i = 0; i < 5; i++) circle(226 + i * 15, 516 + Math.sin(i / 4 * Math.PI) * 7, 4.5, ink); // smile
ellipse(206, 500, 15, 9, col("#f4a9a0", 190)); ellipse(300, 502, 14, 9, col("#f4a9a0", 160));
// scarf
rrect(188, 532, 132, 30, 15, red);
for (let i = 0; i < 4; i++) rect(206 + i * 30, 532, 13, 30, col("#a82e2e"));
rrect(292, 552, 34, 96, 12, red);
for (let i = 0; i < 3; i++) rect(292, 578 + i * 26, 34, 11, col("#a82e2e"));
for (let i = 0; i < 4; i++) line(296 + i * 9, 648, 296 + i * 9, 668, 5, red);
// earmuffs
ring(252, 462, 74, 70, 7, teal);
circle(180, 478, 22, teal); circle(324, 478, 22, teal);
circle(180, 478, 12, col("#57a8a4")); circle(324, 478, 12, col("#57a8a4"));
// drips of meltwater, for the joke
ellipse(196, 560, 6, 12, col("#9fd0e8", 220)); circle(196, 584, 5, col("#9fd0e8", 220));
ellipse(320, 700, 5, 10, col("#9fd0e8", 200)); circle(320, 720, 4, col("#9fd0e8", 200));

// foreground snow sparkles on the floor edge
for (let i = 0; i < 40; i++) circle(rnd() * W, 960 + rnd() * 56, 2 + rnd() * 3, col("#ffffff", 110));

// ---------- PNG encoder ----------
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const raw = Buffer.alloc(H * (1 + W * 4));
for (let j = 0; j < H; j++) {
  raw[j * (1 + W * 4)] = 0; // filter: none
  Buffer.from(px.buffer, j * W * 4, W * 4).copy(raw, j * (1 + W * 4) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), png);
console.log(`entry.png ${W}x${H} ${png.length} bytes -> ${join(outDir, "entry.png")}`);
