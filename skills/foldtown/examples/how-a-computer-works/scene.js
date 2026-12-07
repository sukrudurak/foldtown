// How a computer works — a 31-second Foldtown film (any shape: 9:16, 1:1, 16:9).
// Bit, a little paper robot, carries a data envelope from INPUT to the CPU, to MEMORY,
// to STORAGE and to the OUTPUT screen. Each part folds up from the page as Bit arrives,
// a narrator explains it, and the town turns from golden afternoon to dusk.
import { THREE, INK, paperArt, card, hinge, popBox, popHouse, spring, ease, timeline, stage, cameraPath,
         pullIn, walker, dust, expose, draw, loadFonts, rng } from '../../kit/popup-kit.js';
import * as P from '../../kit/parts.js';

const q = new URLSearchParams(location.search);
const W = +q.get('w') || 720, H = +q.get('h') || 1280, WIDE = W / H > 0.9;
const DURATION = 31;
await loadFonts('../../kit/');

// ------------------------------------------------------------ route on the page
const V = (x, z) => new THREE.Vector3(x, 0, z);
const STOP = { input: V(-2.0, 4.15), cpu: V(0.3, 1.6), ram: V(2.5, 2.8), storage: V(-2.35, 0.05), output: V(1.3, -1.5) };
const ROADS = [
  [STOP.input, V(-1.0, 2.8), STOP.cpu, V(1.5, 2.3), STOP.ram],
  [STOP.cpu, V(-1.2, 0.9), STOP.storage],
  [STOP.storage, V(-0.9, -1.0), V(0.4, -1.4), STOP.output]
];

// ------------------------------------------------------------ printed ground page
const G = 2048, SIZE = 28, toPx = (v) => [((v.x + SIZE / 2) / SIZE) * G, ((v.z + SIZE / 2) / SIZE) * G];
const ground = paperArt(G, G, (g, w, h) => {
  g.fillStyle = INK.paper; g.fillRect(-20, -20, w + 40, h + 40);
  const r = rng(11);
  for (let i = 0; i < 30; i++) draw.blob(g, r() * w, r() * h, 60 + r() * 120, 40 + r() * 80, 5, r() > 0.5 ? '#e6d4ae' : '#ecdcb9', i);
  for (const pts of ROADS) {
    const sp = new THREE.CatmullRomCurve3(pts).getPoints(80).map(toPx);
    const stroke = (lw, col, dash = []) => { g.setLineDash(dash); g.lineWidth = lw; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); sp.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    stroke(52, '#cdb58c'); stroke(42, '#f8efdc'); stroke(3, '#c79a62', [14, 12]);
  }
  g.setLineDash([]);
  for (let i = 0; i < 300; i++) {
    const x = r() * w, y = r() * h; g.strokeStyle = r() > 0.5 ? '#9aae6a' : '#b8b27a'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4, y - 9); g.moveTo(x, y); g.lineTo(x + 4, y - 10); g.stroke();
  }
}, { cut: false, grain: 0.7 });

// ------------------------------------------------------------ stage
const S = stage({ canvas: document.getElementById('c'), width: W, height: H, ground, groundSize: SIZE, fov: 36, mood: 'golden' });
const { scene } = S;
const tl = timeline();
const place = (obj, x, z, ry = 0) => { obj.position.set(x, 0, z); obj.rotation.y = ry; scene.add(obj); return obj; };
const standing = (c, x, z, ry = 0, fold = 'back') => place(hinge(c, { fold }), x, z, ry);
const motes = dust(scene, { n: 160, area: [11, 2.6, 13], centre: [0, 0, 1] });

// ------------------------------------------------------------ printed icons
const chipIcon = (g, W2, H2) => {
  const s = Math.min(W2, H2) * 0.34, x = W2 / 2 - s / 2, y = H2 * 0.16;
  g.fillStyle = INK.mustard; for (let i = 0; i < 5; i++) { g.fillRect(x - 14, y + 8 + i * s / 5, 14, 8); g.fillRect(x + s, y + 8 + i * s / 5, 14, 8); }
  draw.roundRect(g, x, y, s, s, 10, INK.navy); draw.roundRect(g, x + s * 0.18, y + s * 0.18, s * 0.64, s * 0.64, 6, INK.teal);
  draw.text(g, 'CPU', W2 / 2, y + s / 2, s * 0.26, INK.cream);
};
const keysIcon = (g, W2, H2) => {
  const x0 = W2 * 0.1, y0 = H2 * 0.5, kw = W2 * 0.8 / 10;
  draw.roundRect(g, x0 - 12, y0 - 12, W2 * 0.8 + 24 + kw * 0.5, kw * 2.7 + 24, 14, INK.navy);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 10 - r; k++) draw.roundRect(g, x0 + (k + r * 0.5) * kw + 3, y0 + r * kw * 0.9, kw - 6, kw * 0.75, 5, r === 1 && k === 4 ? INK.mustard : INK.cream);
};
const ramIcon = (g, W2, H2) => {
  g.fillStyle = INK.leafDark; g.fillRect(W2 * 0.05, H2 * 0.48, W2 * 0.9, H2 * 0.36);
  for (let i = 0; i < 6; i++) draw.roundRect(g, W2 * (0.09 + i * 0.145), H2 * 0.53, W2 * 0.11, H2 * 0.24, 4, INK.ink);
  g.fillStyle = INK.mustard; for (let i = 0; i < 22; i++) g.fillRect(W2 * (0.08 + i * 0.039), H2 * 0.8, W2 * 0.02, H2 * 0.04);
};
const shelfIcon = (g, W2, H2) => {
  g.fillStyle = INK.cocoa; g.fillRect(W2 * 0.08, H2 * 0.55, W2 * 0.84, 6);
  for (let k = 0; k < 10; k++) if (k < 4 || k > 5) draw.roundRect(g, W2 * (0.1 + k * 0.081), H2 * 0.45, W2 * 0.06, H2 * 0.1, 3, [INK.red, INK.teal, INK.mustard, INK.plum][k % 4]);
};

// ------------------------------------------------------------ the five parts of the computer
function boxBuilding(x, z, w, h, d, face, side, roof) {
  const sideTex = P.plain(d, h, side, face.trim, 1);
  const b = popBox(w, h, d, { front: P.facade(w, h, face), back: P.plain(w, h, side, face.trim), left: sideTex, right: sideTex, roof: P.roofTex(w + 0.1, d + 0.1, roof, INK.orange) });
  return place(b, x, z);
}
const B = {
  input: boxBuilding(-2.0, 3.0, 2.0, 1.15, 1.4, { wall: INK.cream, trim: INK.teal, label: 'INPUT', labelColor: INK.teal, icon: keysIcon, windows: 0, door: false }, '#d9ecea', INK.teal),
  cpu: boxBuilding(0.3, 0.2, 2.3, 1.45, 2.0, { wall: '#f3e3c3', trim: INK.navy, icon: chipIcon, windows: 2 }, '#e8d3ad', INK.red),
  ram: boxBuilding(2.5, 1.95, 1.8, 0.95, 1.1, { wall: '#e3efd6', trim: INK.leafDark, label: 'RAM', labelColor: INK.leafDark, icon: ramIcon, windows: 0, door: false }, '#d4e6c3', INK.leaf)
};
// STORAGE is a gable house (a little library)
const stoFace = { wall: '#efe0f0', trim: INK.plum, label: 'STORAGE', labelColor: INK.plum, icon: shelfIcon, windows: 0 };
B.storage = place(popHouse(1.7, 1.15, 1.4, 0.7, { front: P.gableFacade(1.7, 1.15, 0.7, stoFace), back: P.gableFacade(1.7, 1.15, 0.7, { ...stoFace, label: '', icon: null }),
  left: P.plain(1.4, 1.15, '#e4cfe3', INK.plum, 1), roof: P.tileRoof(1.7, 1.3, INK.plum) }), -2.35, -1.0);
// the CPU is a lab: an arched dome and a chimney with curly paper smoke on top
const dome = P.archDome(1.5, 1.3, { color: INK.orange, rib: INK.navy, n: 4 }); dome.position.set(-0.1, 0, -0.05); B.cpu.userData.top.add(dome);
const chim = hinge(P.chimney({ h: 0.6 })); chim.position.set(0.85, 0, -0.65); B.cpu.userData.top.add(chim);
const swirls = [0, 1, 2].map((i) => { const s = P.smokeSwirl(0.32 - i * 0.05, i * 2); s.position.set(0.85, 0.82 + i * 0.32, -0.62); s.visible = false; B.cpu.userData.top.add(s); return s; });

// OUTPUT monitor with a screen panel that flips up
const monTex = paperArt(560, 470, (g, w, h) => {
  draw.roundRect(g, 0, 0, w, h * 0.78, 18, INK.navy); draw.roundRect(g, w * 0.06, h * 0.06, w * 0.88, h * 0.62, 10, '#24384a');
  g.fillStyle = INK.navy; g.fillRect(w * 0.44, h * 0.76, w * 0.12, h * 0.16); draw.roundRect(g, w * 0.28, h * 0.9, w * 0.44, h * 0.1, 10, INK.navy);
  draw.circle(g, w * 0.5, h * 0.73, 6, INK.mustard);
}, { glow: (g, w, h) => draw.circle(g, w * 0.5, h * 0.73, 6, '#ffffff') });
const monitor = standing(card(monTex, 2.4, 2.0), 1.45, -2.55, -0.12);
const screenTex = paperArt(460, 260, (g, w, h) => {
  draw.roundRect(g, 0, 0, w, h, 12, INK.sky);
  draw.text(g, 'Hello!', w / 2, h * 0.42, h * 0.36, INK.navy);
  draw.circle(g, w * 0.2, h * 0.8, 10, INK.red); draw.circle(g, w * 0.3, h * 0.8, 10, INK.mustard); draw.circle(g, w * 0.4, h * 0.8, 10, INK.leaf);
  draw.roundRect(g, w * 0.5, h * 0.76, w * 0.32, 16, 8, INK.cream);
}, { edge: INK.navy, glow: (g, w, h) => draw.roundRect(g, 0, 0, w, h, 12, '#9fd4e0') });
screenTex.userData.glowGain = 0.5;
const screenH = hinge(card(screenTex, 1.95, 1.08, { thick: 0.02 }), { fold: 'front' }); screenH.position.set(0, 0.62, 0.06);
monitor.userData.pivot.children[0].add(screenH);

// ------------------------------------------------------------ Bit the robot and the data envelope
const bit = P.robot({ body: INK.teal, trim: INK.mustard, h: 0.78 });
const bitH = place(hinge(bit), STOP.input.x, STOP.input.z);
const envTex = paperArt(230, 180, (g, w, h) => {
  draw.roundRect(g, 0, h * 0.1, w, h * 0.85, 10, INK.cream);
  g.strokeStyle = INK.red; g.lineWidth = 7; g.beginPath(); g.moveTo(6, h * 0.14); g.lineTo(w / 2, h * 0.55); g.lineTo(w - 6, h * 0.14); g.stroke();
  draw.text(g, '0101', w / 2, h * 0.78, h * 0.24, INK.navy);
}, { edge: INK.red });
const envH = hinge(card(envTex, 0.3, 0.24, { thick: 0.02 })); envH.position.set(0, -0.2, 0.06); bit.userData.hand.add(envH);
const legs = [];
const walk = (pts, t0, t1) => { legs.push({ w: walker(pts), t0, t1 }); tl.cue(t0, 'whoosh'); };

// ------------------------------------------------------------ signs, banners and the town around
const sign = (txt, sub, num, color, x, z, ry) => standing(P.signpost(txt, sub, { num, color, w: 1.25 }), x, z, ry);
const S1 = sign('INPUT', 'keyboard & mouse', '1', INK.teal, -3.3, 4.3, 0.25);
const S2 = sign('PROCESS', 'the CPU thinks', '2', INK.navy, -0.95, 1.8, 0.15);
const S3 = sign('MEMORY', 'RAM: a quick desk', '3', INK.leafDark, 3.2, 3.2, -0.3);
const S4 = sign('STORAGE', 'keeps your files', '4', INK.plum, -3.4, 0.4, 0.3);
const S5 = sign('OUTPUT', 'screen & speakers', '5', INK.red, 0.0, -1.4, 0.1);
const title = standing(P.banner('How a computer works', { sub: 'a pop-up paper guide', color: INK.red, w: 3.2 }), 0.1, 7.2, 0);
const finale = standing(P.banner('Input  →  Process  →  Output', { sub: 'with memory and storage helping', color: INK.teal, w: 3.8 }), 0.1, 7.2, 0);

// a mouse beside INPUT
const mouse = standing(card(paperArt(200, 250, (g, w, h) => {
  draw.roundRect(g, w * 0.1, h * 0.1, w * 0.8, h * 0.85, w * 0.4, INK.cream);
  g.fillStyle = INK.navy; g.fillRect(w / 2 - 3, h * 0.12, 6, h * 0.32); g.fillRect(w * 0.12, h * 0.42, w * 0.76, 6);
  draw.roundRect(g, w * 0.44, h * 0.2, w * 0.12, h * 0.16, 8, INK.red);
}), 0.6, 0.75), -0.7, 3.8, -0.3);

// neighbourhood: gable houses, backdrop hills, orchard rows, trees and furniture
const houses = [[3.8, -0.6, INK.red, '#f6e7c8'], [-4.0, 2.1, INK.teal, '#e9f0e4'], [-0.9, -4.4, INK.orange, '#f3e2cc'], [3.3, -4.6, INK.plum, '#efe2ea']].map(([x, z, roof, wall], i) => {
  const f = { wall, trim: INK.navy, windows: 2, door: true };
  return { b: place(popHouse(1.1, 0.75, 0.9, 0.5, { front: P.gableFacade(1.1, 0.75, 0.5, f), back: P.gableFacade(1.1, 0.75, 0.5, { ...f, door: false }), left: P.plain(0.9, 0.75, wall, INK.navy, 1), roof: P.tileRoof(1.1, 0.8, roof) }), x, z, (i - 1.5) * 0.25), d: Math.hypot(x, z - 1) };
});
const backdrop = [
  [P.hillRow(26, { h: 3.4, color: '#bfa06c', seed: 3 }), 0, -11.5], [P.hillRow(24, { h: 2.6, color: '#cdb27f', seed: 7 }), 0.5, -9.5],
  [P.orchardRow(9, { h: 1.0, seed: 4 }), -3.2, -7.4], [P.orchardRow(8, { h: 1.0, seed: 9 }), 4.0, -7.0], [P.orchardRow(7, { h: 0.9, seed: 2 }), 0.5, -6.2]
].map(([c, x, z]) => ({ h: standing(c, x, z), d: Math.hypot(x, z - 1) }));

const decor = [];
const r = rng(21);
const spots = [
  ['tree', 4.6, 1.3], ['tree', -4.6, -2.6], ['tree', 4.4, -2.2], ['pine', -2.0, -3.6], ['pine', 1.2, -4.0], ['tree', -3.4, -4.6],
  ['pine', 4.6, 3.9], ['tree', 1.4, 4.5], ['bush', -0.2, 3.4], ['bush', 3.6, 1.0], ['bush', -3.5, -1.9], ['bush', 0.9, -2.1],
  ['flowers', 1.0, 3.2], ['flowers', -1.6, 0.0], ['flowers', 2.7, -0.9], ['lamp', -1.25, 3.3], ['lamp', 1.3, 1.65], ['lamp', -1.45, -0.6],
  ['lamp', 0.5, -1.95], ['lamp', 2.3, 2.95], ['person', -2.75, 4.3], ['person', 3.05, 2.6], ['person', 2.4, -1.9],
  ['fence', -3.0, 5.1], ['wall', 2.6, 4.7], ['wall', -0.2, -3.2], ['cloud', -2.4, -8.0], ['cloud', 2.8, -8.4], ['cloud', 0.2, -9.0],
  ['arrow', -1.6, 2.1], ['tree', -4.7, 4.6], ['pine', 4.8, -4.4]
];
const lamps = [];
spots.forEach(([kind, x, z], i) => {
  let c;
  if (kind === 'tree') c = P.tree(i + 1, { fruit: i % 3 ? INK.orange : INK.red, h: 1.3 + r() * 0.5 });
  else if (kind === 'pine') c = P.pine(i, 1.2 + r() * 0.5);
  else if (kind === 'bush') c = P.bush(i);
  else if (kind === 'flowers') c = P.flowers(i);
  else if (kind === 'lamp') { c = P.lamp(0.95); lamps.push(c); }
  else if (kind === 'person') c = P.person(i, { shirt: [INK.navy, INK.teal, INK.plum][i % 3], head: [INK.orange, INK.mustard, INK.cocoa][i % 3] });
  else if (kind === 'fence') c = P.fence(2.2);
  else if (kind === 'wall') c = P.stoneWall(2.0);
  else if (kind === 'cloud') c = P.cloud(i, 1.6 + r() * 0.6);
  else c = P.arrowSign(1);
  decor.push({ h: standing(c, x, z, (r() - 0.5) * 0.5), d: Math.hypot(x, z - 1) });
});

// ------------------------------------------------------------ the story (seconds)
tl.pop(0.35, title, 1.0, 'pop'); tl.say(0.7, 'This is how a computer works.');
tl.at(3.4, 0.7, (p) => { if (p > 0) title.userData.set(1 - ease.inOut(p)); }); tl.cue(3.4, 'fold');
decor.concat(backdrop).sort((a, b) => a.d - b.d).forEach((o, i) => tl.pop(1.0 + o.d * 0.22 + (i % 3) * 0.05, o.h, 0.8, i % 4 === 0 ? 'tick' : null));
houses.forEach((o) => tl.build(1.4 + o.d * 0.22, o.b, 1.3));

// 1 INPUT
tl.build(4.0, B.input); tl.pop(4.9, mouse, 0.9); tl.pop(5.3, S1, 0.9);
tl.pop(5.6, bitH, 0.9, 'pop'); tl.pop(6.4, envH, 0.7, 'tick');
tl.say(4.4, 'Input. You press a key and it turns into data.');
// 2 PROCESS
walk(ROADS[0].slice(0, 3), 8.3, 10.3);
tl.build(8.7, B.cpu, 1.6); tl.at(10.2, 1.0, (p) => dome.userData.set(p)); tl.cue(10.2, 'fold'); tl.cue(10.45, 'fold');
tl.pop(11.0, chim, 0.7, 'tick'); tl.pop(11.4, S2, 0.9);
tl.say(9.2, 'The CPU is the brain. It follows instructions, very fast.');
// 3 MEMORY
walk([STOP.cpu, V(1.5, 2.3), STOP.ram], 13.6, 15.0);
tl.build(13.7, B.ram, 1.3); tl.pop(15.0, S3, 0.9);
tl.say(14.0, 'Memory, or RAM, is its desk for the work it is doing now.');
// 4 STORAGE
walk([STOP.ram, V(1.5, 2.3), STOP.cpu, V(-1.2, 0.9), STOP.storage], 17.7, 19.8);
tl.build(18.2, B.storage, 1.5); tl.pop(19.9, S4, 0.9);
tl.say(18.6, 'Storage keeps your files safe, even when the power is off.');
// 5 OUTPUT
walk(ROADS[2], 22.0, 23.6);
tl.pop(22.6, monitor, 1.0, 'pop'); tl.pop(24.4, S5, 0.9);
tl.at(23.8, 1.0, (p) => { screenH.visible = p > 0; if (p > 0) screenH.userData.set(spring(p)); }); tl.cue(23.8, 'flip'); tl.cue(24.3, 'chime');
tl.say(23.0, 'Output. The answer comes back to you, on the screen.');
// finale
tl.pop(27.4, finale, 1.0, 'pop'); tl.cue(27.8, 'chime');
tl.say(27.5, 'Input, process, output. That is a computer!');
tl.at(0, DURATION, (p) => { const t = p * DURATION; title.visible = t < 4.3; finale.visible = t >= 27.35; });

// ------------------------------------------------------------ camera moves
const cam = cameraPath([
  { t: 0.0, pos: [0.0, 10.0, 16.5], look: [0, 0.4, 4.0], aperture: 1.0 },
  { t: 1.6, pos: [0.0, 5.0, 15.6], look: [0, 0.7, 6.8], aperture: 1.5 },
  { t: 3.4, pos: [0.0, 6.5, 14.0], look: [0, 0.6, 1.5], aperture: 0.9 },
  { t: 4.8, pos: [-0.9, 3.0, 8.6], look: [-2.0, 0.55, 3.4], aperture: 1.5 },
  { t: 7.6, pos: [-0.6, 2.6, 7.9], look: [-1.9, 0.5, 3.7], aperture: 1.6 },
  { t: 9.8, pos: [1.4, 3.9, 7.2], look: [0.2, 1.0, 1.2], aperture: 1.3 },
  { t: 12.4, pos: [1.9, 3.3, 6.4], look: [0.3, 1.2, 1.0], aperture: 1.5 },
  { t: 14.6, pos: [3.4, 2.6, 6.6], look: [2.3, 0.45, 2.4], aperture: 1.6 },
  { t: 16.8, pos: [3.1, 2.4, 6.2], look: [2.2, 0.45, 2.5], aperture: 1.6 },
  { t: 19.6, pos: [-1.0, 3.2, 4.4], look: [-2.4, 0.85, -0.5], aperture: 1.5 },
  { t: 21.4, pos: [-0.5, 3.4, 4.0], look: [-1.6, 0.8, -0.9], aperture: 1.4 },
  { t: 23.6, pos: [3.5, 2.6, 2.0], look: [1.45, 1.1, -2.4], aperture: 1.5 },
  { t: 25.6, pos: [3.2, 2.4, 1.6], look: [1.45, 1.2, -2.5], aperture: 1.6 },
  { t: 27.4, pos: [0.0, 6.5, 14.5], look: [0.1, 0.5, 2.0], aperture: 0.8 },
  { t: 29.0, pos: [0.15, 4.0, 18.0], look: [0.1, 1.0, 7.0], aperture: 1.0 },
  { t: 31.0, pos: [0.25, 3.8, 17.4], look: [0.1, 1.0, 7.0], aperture: 1.1 }
], { sway: 0.035 });

// ------------------------------------------------------------ draw one moment
const bitPos = new THREE.Vector3();
function renderAt(t) {
  tl.apply(t);
  // Bit walks the legs of the route; legs swing only while moving
  let leg = null; for (const l of legs) if (t >= l.t0) leg = l;
  let moving = 0;
  if (leg) {
    const p = ease.inOut((t - leg.t0) / (leg.t1 - leg.t0));
    leg.w.place(bitH, p);
    moving = t < leg.t1 ? Math.min(1, Math.sin(Math.PI * ease.clamp((t - leg.t0) / (leg.t1 - leg.t0))) * 2) : 0;
  }
  bit.userData.pose(t, moving);
  // smoke swirls spin once the chimney is up
  swirls.forEach((s, i) => { s.visible = t > 11.3 + i * 0.25; s.rotation.z = -(t - 11) * (1.2 + i * 0.4); });
  motes.userData.update(t);
  // golden afternoon to dusk
  const d = ease.inOut((t - 25.8) / 3.0);
  S.mood('golden', 'dusk', d);
  lamps.forEach((c) => (c.userData.light.intensity = d * 2.2));
  let view = cam(t, S.camera);
  if (WIDE) {   // square / landscape frames see more: pull the wide shots in
    const wide = 1 - ease.inOut((t - 3.4) / 1.4) + ease.inOut((t - 25.6) / 2.4);
    view = pullIn(S.camera, view, 1 - 0.3 * ease.clamp(wide));
  }
  bitH.rotation.y = Math.atan2(S.camera.position.x - bitH.position.x, S.camera.position.z - bitH.position.z);
  S.render({ ...view, time: t, warmth: 0.2 });
}

expose({ duration: DURATION, tl, renderAt });
if (!navigator.webdriver) {
  const t0 = performance.now();
  const loop = () => { renderAt(((performance.now() - t0) / 1000) % DURATION); requestAnimationFrame(loop); };
  loop();
}
