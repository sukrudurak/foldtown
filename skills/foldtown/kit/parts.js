// parts.js — Foldtown parts library: printed cardstock parts for popup-kit.js.
// Each function returns a standing card or group (anchored bottom-centre). Wrap it in
// hinge() so it folds up from the page. PX = texture pixels per scene unit.
import { THREE, INK, paperArt, card, hinge, draw, rng, spring } from './popup-kit.js';

const PX = 220;
const art = (w, h, fn, opt) => paperArt(Math.round(w * PX), Math.round(h * PX), fn, opt);

// ======================================================================= nature
export function tree(seed = 1, { fruit = INK.orange, leaf = INK.leaf, h = 1.5 } = {}) {
  const w = h * 0.8;
  const tex = art(w, h, (g, W, H) => {
    g.fillStyle = INK.cocoa; g.fillRect(W * 0.46, H * 0.5, W * 0.08, H * 0.5);
    draw.blob(g, W / 2, H * 0.38, W * 0.46, H * 0.36, 7, leaf, seed);
    draw.blob(g, W * 0.42, H * 0.32, W * 0.3, H * 0.22, 5, INK.leafDark + '55', seed + 2);
    const r = rng(seed * 13);
    for (let i = 0; i < 11; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.75;
      const x = W / 2 + Math.cos(a) * W * 0.36 * d, y = H * 0.38 + Math.sin(a) * H * 0.28 * d;
      draw.circle(g, x, y, W * 0.055, fruit); draw.circle(g, x - W * 0.015, y - W * 0.015, W * 0.016, '#ffe2b0');
    }
  });
  return card(tex, w, h);
}
export function pine(seed = 2, h = 1.4) {
  const w = h * 0.55;
  const tex = art(w, h, (g, W, H) => {
    g.fillStyle = INK.cocoa; g.fillRect(W * 0.45, H * 0.82, W * 0.1, H * 0.18);
    for (let i = 0; i < 3; i++) {
      const y0 = H * (0.05 + i * 0.25), y1 = y0 + H * 0.42, s = 0.32 + i * 0.09;
      g.beginPath(); g.moveTo(W / 2, y0); g.lineTo(W / 2 + W * s * 1.3, y1); g.lineTo(W / 2 - W * s * 1.3, y1); g.closePath();
      g.fillStyle = i % 2 ? INK.leafDark : INK.leaf; g.fill();
    }
  });
  return card(tex, w, h);
}
export function bush(seed = 3, { flowers = INK.red, w = 0.8 } = {}) {
  const h = w * 0.55;
  const tex = art(w, h, (g, W, H) => {
    draw.blob(g, W / 2, H * 0.6, W * 0.48, H * 0.42, 6, INK.leaf, seed);
    const r = rng(seed * 5);
    for (let i = 0; i < 6; i++) draw.circle(g, W * (0.15 + r() * 0.7), H * (0.35 + r() * 0.45), W * 0.035, flowers);
  });
  return card(tex, w, h);
}
export function cloud(seed = 4, w = 1.4) {
  const h = w * 0.9;
  const tex = art(w, h, (g, W, H) => {
    g.fillStyle = INK.edgeLight; g.fillRect(W * 0.48, H * 0.45, W * 0.04, H * 0.55);
    draw.blob(g, W / 2, H * 0.28, W * 0.46, H * 0.24, 5, INK.cream, seed);
  });
  return card(tex, w, h);
}
export function flowers(seed = 6, w = 0.6) {
  const h = w * 0.5;
  const tex = art(w, h, (g, W, H) => {
    const r = rng(seed);
    for (let i = 0; i < 6; i++) {
      const x = W * (0.1 + i * 0.16), top = H * (0.15 + r() * 0.3);
      g.fillStyle = INK.leaf; g.fillRect(x - 2, top, 4, H - top);
      draw.circle(g, x, top, W * 0.05, [INK.red, INK.mustard, INK.plum][i % 3]);
    }
  });
  return card(tex, w, h);
}
// a long backdrop strip of rolling hills with printed orchard dots — stand 2–4 rows far behind
export function hillRow(len = 14, { h = 1.6, color = '#c9b07c', dots = INK.orange, seed = 8 } = {}) {
  const tex = paperArt(Math.round(len * 90), Math.round(h * 90), (g, W, H) => {
    const r = rng(seed); g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += W / 60) g.lineTo(x, H * (0.35 + 0.22 * Math.sin(x / W * 9 + seed) + 0.1 * Math.sin(x / W * 23 + seed * 2)));
    g.lineTo(W, H); g.closePath(); g.fillStyle = color; g.fill();
    g.save(); g.clip();
    for (let i = 0; i < len * 9; i++) {
      const x = r() * W, y = H * (0.45 + r() * 0.5);
      draw.circle(g, x, y, H * 0.055, INK.leaf); draw.circle(g, x + 3, y - 2, H * 0.016, dots);
    }
    g.restore();
  }, { grain: 0.7 });
  return card(tex, len, h, { thick: 0.03 });
}
// a single card with a row of little fruit trees (cheap orchard)
export function orchardRow(len = 4, { h = 0.9, fruit = INK.orange, seed = 12 } = {}) {
  const tex = art(len, h, (g, W, H) => {
    const n = Math.round(len * 2.2), r = rng(seed);
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * W / n, s = 0.8 + r() * 0.25;
      g.fillStyle = INK.cocoa; g.fillRect(x - 3, H * 0.55, 6, H * 0.45);
      draw.blob(g, x, H * 0.38, W / n * 0.48 * s, H * 0.34 * s, 6, i % 2 ? INK.leaf : INK.leafDark, seed + i);
      for (let k = 0; k < 5; k++) draw.circle(g, x + (r() - 0.5) * W / n * 0.6, H * (0.25 + r() * 0.25), H * 0.045, fruit);
    }
  });
  return card(tex, len, h);
}

// ======================================================================= town furniture
export function signpost(title, sub = '', { color = INK.teal, num = '', w = 1.3 } = {}) {
  const h = w * 1.0;
  const tex = art(w, h, (g, W, H) => {
    g.fillStyle = INK.cocoa; g.fillRect(W * 0.47, H * 0.4, W * 0.06, H * 0.6);
    draw.roundRect(g, 0, 0, W, H * 0.5, W * 0.06, color);
    draw.roundRect(g, W * 0.04, H * 0.035, W * 0.92, H * 0.43, W * 0.045, INK.cream);
    if (num) { draw.circle(g, W * 0.15, H * 0.25, H * 0.13, color); draw.text(g, num, W * 0.15, H * 0.255, H * 0.17, INK.cream); }
    const x0 = num ? W * 0.58 : W / 2;
    draw.text(g, title, x0, sub ? H * 0.19 : H * 0.25, H * 0.15, INK.ink, { maxW: W * (num ? 0.66 : 0.86) });
    if (sub) draw.text(g, sub, x0, H * 0.35, H * 0.08, color, { weight: 600, maxW: W * (num ? 0.68 : 0.86) });
  });
  return card(tex, w, h);
}
export function banner(text, { color = INK.red, sub = '', w = 3.4 } = {}) {
  const h = w * 0.42;
  const tex = art(w, h, (g, W, H) => {
    g.fillStyle = INK.cocoa; g.fillRect(W * 0.04, H * 0.3, W * 0.025, H * 0.7); g.fillRect(W * 0.935, H * 0.3, W * 0.025, H * 0.7);
    draw.roundRect(g, 0, 0, W, H * 0.66, H * 0.06, color);
    draw.roundRect(g, W * 0.02, H * 0.05, W * 0.96, H * 0.56, H * 0.05, INK.cream);
    for (let i = 0; i < 18; i++) draw.circle(g, W * (0.04 + i * 0.054), H * 0.61, H * 0.03, color);
    draw.text(g, text, W / 2, sub ? H * 0.27 : H * 0.33, H * 0.2, INK.ink, { maxW: W * 0.9 });
    if (sub) draw.text(g, sub, W / 2, H * 0.47, H * 0.1, color, { weight: 600, maxW: W * 0.9 });
  }, { glow: (g, W, H) => { for (let i = 0; i < 18; i++) draw.circle(g, W * (0.04 + i * 0.054), H * 0.61, H * 0.03, '#a06a20'); } });
  return card(tex, w, h);
}
export function lamp(h = 1.0) {
  const w = h * 0.4;
  const tex = art(w, h, (g, W, H) => {
    g.fillStyle = INK.navy; g.fillRect(W * 0.45, H * 0.25, W * 0.1, H * 0.75);
    g.fillRect(W * 0.3, H * 0.94, W * 0.4, H * 0.06);
    draw.roundRect(g, W * 0.22, H * 0.04, W * 0.56, H * 0.22, W * 0.12, INK.navy);
    draw.roundRect(g, W * 0.3, H * 0.07, W * 0.4, H * 0.16, W * 0.08, INK.glow);
  }, { glow: (g, W, H) => draw.roundRect(g, W * 0.3, H * 0.07, W * 0.4, H * 0.16, W * 0.08, '#ffffff') });
  const c = card(tex, w, h);
  const light = new THREE.PointLight('#ffb35a', 0, 2.6, 1.6); light.position.set(0, h * 0.86, 0.15); c.add(light);
  c.userData.light = light;   // set light.intensity at dusk (about 2)
  return c;
}
export function fence(len = 2, h = 0.4) {
  const tex = art(len, h, (g, W, H) => {
    g.fillStyle = INK.cocoa; g.fillRect(0, H * 0.3, W, H * 0.12); g.fillRect(0, H * 0.62, W, H * 0.12);
    const n = Math.round(len * 4);
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * W / n; g.beginPath(); g.moveTo(x - W / n * 0.25, H); g.lineTo(x - W / n * 0.25, H * 0.12);
      g.lineTo(x, 0); g.lineTo(x + W / n * 0.25, H * 0.12); g.lineTo(x + W / n * 0.25, H); g.fillStyle = INK.cream; g.fill();
    }
  });
  return card(tex, len, h);
}
export function stoneWall(len = 2, h = 0.35, seed = 9) {
  const tex = art(len, h, (g, W, H) => {
    const r = rng(seed);
    for (let row = 0; row < 3; row++) {
      let x = -r() * 20;
      while (x < W) { const bw = 30 + r() * 40; draw.roundRect(g, x + 2, row * H / 3 + 2, bw - 4, H / 3 - 4, 6, r() > 0.5 ? '#b9a894' : INK.stone); x += bw; }
    }
    for (let i = 0; i < 8; i++) draw.blob(g, r() * W, 4, 14, 8, 4, INK.leaf, i);
  });
  return card(tex, len, h);
}
export function person(seed = 5, { shirt = INK.navy, head = INK.orange, h = 0.7 } = {}) {
  const w = h * 0.5;
  const tex = art(w, h, (g, W, H) => {
    g.fillStyle = INK.ink; g.fillRect(W * 0.34, H * 0.72, W * 0.12, H * 0.28); g.fillRect(W * 0.54, H * 0.72, W * 0.12, H * 0.28);
    draw.roundRect(g, W * 0.24, H * 0.36, W * 0.52, H * 0.4, W * 0.12, shirt);
    draw.circle(g, W / 2, H * 0.2, W * 0.26, head);
    draw.circle(g, W * 0.41, H * 0.19, W * 0.035, INK.ink); draw.circle(g, W * 0.59, H * 0.19, W * 0.035, INK.ink);
    g.strokeStyle = INK.ink; g.lineWidth = W * 0.03; g.beginPath(); g.arc(W / 2, H * 0.22, W * 0.09, 0.2, Math.PI - 0.2); g.stroke();
  });
  return card(tex, w, h);
}
export function arrowSign(dir = 1, color = INK.mustard, w = 0.7) {
  const h = w * 0.9;
  const tex = art(w, h, (g, W, H) => {
    g.fillStyle = INK.cocoa; g.fillRect(W * 0.46, H * 0.3, W * 0.08, H * 0.7);
    g.save(); if (dir < 0) { g.translate(W, 0); g.scale(-1, 1); }
    g.beginPath(); g.moveTo(0, H * 0.05); g.lineTo(W * 0.75, H * 0.05); g.lineTo(W, H * 0.2); g.lineTo(W * 0.75, H * 0.35); g.lineTo(0, H * 0.35); g.closePath();
    g.fillStyle = color; g.fill(); g.restore();
  });
  return card(tex, w, h);
}

// ======================================================================= characters
// A little paper robot. Legs and arms swing on hinges. robot.userData.pose(t, moving)
// animates the walk; robot.userData.hand is a group to hold things (an envelope, a box).
export function robot({ body = INK.teal, trim = INK.mustard, h = 0.75, name = '' } = {}) {
  const w = h * 0.62, root = new THREE.Group();
  const bodyTex = art(w, h * 0.72, (g, W, H) => {
    draw.roundRect(g, W * 0.12, H * 0.34, W * 0.76, H * 0.66, W * 0.12, body);          // body
    draw.roundRect(g, W * 0.1, 0 + H * 0.02, W * 0.8, H * 0.36, W * 0.14, INK.cream);   // head
    draw.circle(g, W * 0.36, H * 0.19, W * 0.07, INK.ink); draw.circle(g, W * 0.64, H * 0.19, W * 0.07, INK.ink);
    draw.circle(g, W * 0.38, H * 0.17, W * 0.02, '#fff'); draw.circle(g, W * 0.66, H * 0.17, W * 0.02, '#fff');
    g.strokeStyle = INK.ink; g.lineWidth = W * 0.025; g.beginPath(); g.arc(W / 2, H * 0.24, W * 0.08, 0.3, Math.PI - 0.3); g.stroke();
    draw.circle(g, W / 2, H * 0.62, W * 0.12, trim); draw.roundRect(g, W * 0.3, H * 0.8, W * 0.4, H * 0.07, 4, INK.cream);
    if (name) draw.text(g, name, W / 2, H * 0.62, W * 0.12, INK.ink);
  }, { glow: (g, W, H) => draw.circle(g, W / 2, H * 0.62, W * 0.12, '#ffffff') });
  const bodyC = card(bodyTex, w, h * 0.72, { thick: 0.025 }); bodyC.position.y = h * 0.26; root.add(bodyC);
  // antenna that bobs (rotates on its base)
  const antTex = art(w * 0.3, h * 0.24, (g, W, H) => { g.fillStyle = INK.ink; g.fillRect(W / 2 - 2, H * 0.3, 4, H * 0.7); draw.circle(g, W / 2, H * 0.22, W * 0.2, INK.red); });
  const ant = card(antTex, w * 0.3, h * 0.24, { thick: 0.02 }); ant.position.set(0, h * 0.97, 0.005); root.add(ant);
  const limb = (lw, lh, color) => card(art(lw, lh, (g, W, H) => { draw.roundRect(g, 0, 0, W, H, W * 0.45, color); draw.roundRect(g, -2, H * 0.78, W + 4, H * 0.22, W * 0.3, INK.ink); }), lw, lh, { thick: 0.02, anchor: 'center' });
  const mkLimb = (x, y, lw, lh, color) => { const piv = new THREE.Group(); piv.position.set(x, y, 0.02); const l = limb(lw, lh, color); l.position.y = -lh / 2; piv.add(l); root.add(piv); return piv; };
  const legL = mkLimb(-w * 0.18, h * 0.3, w * 0.16, h * 0.3, INK.navy), legR = mkLimb(w * 0.18, h * 0.3, w * 0.16, h * 0.3, INK.navy);
  const armL = mkLimb(-w * 0.43, h * 0.62, w * 0.13, h * 0.28, body), armR = mkLimb(w * 0.43, h * 0.62, w * 0.13, h * 0.28, body);
  const hand = new THREE.Group(); hand.position.set(0, h * 0.5, 0.12); root.add(hand);
  root.userData = {
    hand, h,
    // t: time in seconds, moving: 0..1 (how much it walks)
    pose(t, moving = 0) {
      const s = Math.sin(t * 11) * 0.55 * moving;
      legL.rotation.z = s; legR.rotation.z = -s;
      armL.rotation.z = 0.7 + s * 0.4; armR.rotation.z = -0.7 - s * 0.4;   // arms in to hold
      bodyC.position.y = h * 0.26 + Math.abs(Math.sin(t * 11)) * 0.03 * moving;
      ant.rotation.z = Math.sin(t * 7) * 0.25 * (0.3 + moving);
    }
  };
  root.userData.pose(0, 0);
  return root;
}

// ======================================================================= roof toppers
export function chimney({ h = 0.55, color = INK.red } = {}) {
  const w = h * 0.45;
  return card(art(w, h, (g, W, H) => { draw.roundRect(g, 0, H * 0.12, W, H * 0.88, 4, color); draw.roundRect(g, -4, 0, W + 8, H * 0.16, 4, INK.cocoa); draw.stripes(g, 0, H * 0.2, W, H * 0.8, 4, '#00000022'); }), w, h);
}
// a curly paper smoke swirl on a thin wire; spin it with swirl.rotation.z (anchor centre)
export function smokeSwirl(size = 0.5, seed = 1) {
  const tex = art(size, size, (g, W, H) => {
    g.strokeStyle = INK.cream; g.lineCap = 'round'; g.lineWidth = W * 0.13; g.beginPath();
    for (let a = 0; a < Math.PI * 3.2; a += 0.08) { const r = W * 0.05 + a * W * 0.042; const x = W / 2 + Math.cos(a + seed) * r, y = H / 2 + Math.sin(a + seed) * r; a ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  });
  return card(tex, size, size, { thick: 0.02, anchor: 'center' });
}
// arched dome: a row of nested arch cards that fold up one after another (a lab or observatory)
export function archDome(w = 1.6, d = 1.2, { color = INK.orange, rib = INK.navy, n = 4 } = {}) {
  const root = new THREE.Group(), hinges = [];
  for (let i = 0; i < n; i++) {
    const s = 1 - Math.abs(i - (n - 1) / 2) / n * 0.55, aw = w * s, ah = aw * 0.5;
    const tex = art(aw, ah, (g, W, H) => {
      g.beginPath(); g.arc(W / 2, H, W / 2, Math.PI, 0); g.closePath(); g.fillStyle = rib; g.fill();
      g.beginPath(); g.arc(W / 2, H, W / 2 - W * 0.04, Math.PI, 0); g.closePath(); g.fillStyle = color; g.fill();
      g.strokeStyle = rib + 'aa'; g.lineWidth = 3;
      for (let k = 1; k < 6; k++) { const a = Math.PI + k * Math.PI / 6; g.beginPath(); g.moveTo(W / 2, H); g.lineTo(W / 2 + Math.cos(a) * W / 2, H + Math.sin(a) * W / 2); g.stroke(); }
    });
    const hg = hinge(card(tex, aw, ah, { thick: 0.03 })); hg.position.z = -d / 2 + (i + 0.5) * d / n; root.add(hg); hinges.push(hg);
  }
  root.userData = { set(p) { hinges.forEach((hg, i) => hg.userData.set(spring((p - i * 0.12) / (1 - (n - 1) * 0.12)))); } };
  root.userData.set(0);
  return root;
}

// ======================================================================= building faces
// facadeDraw paints a wall. opt: { wall, trim, door, windows, label, labelColor, icon(g,W,H) }
function windowSpots(W, H, n) { const s = []; for (let i = 0; i < n; i++) s.push([i % 2 === 0 ? W * 0.12 : W * 0.7, H * 0.5]); return s; }
function facadeDraw(g, W, H, opt) {
  const { wall = INK.cream, trim = INK.navy, door = true, windows = 2, label = '', labelColor = INK.red, icon, roofBand = true } = opt;
  draw.roundRect(g, 0, 0, W, H, 6, wall);
  if (roofBand) { g.fillStyle = trim; g.fillRect(0, 0, W, H * 0.09); }
  g.setLineDash([6, 6]); g.strokeStyle = trim + 'aa'; g.lineWidth = 2; g.beginPath(); g.moveTo(6, H * 0.13); g.lineTo(W - 6, H * 0.13); g.stroke(); g.setLineDash([]);
  if (door) { draw.roundRect(g, W * 0.42, H * 0.55, W * 0.16, H * 0.45, [W * 0.08, W * 0.08, 0, 0], INK.cocoa); draw.circle(g, W * 0.54, H * 0.78, W * 0.012, INK.mustard); }
  for (const [x, y] of windowSpots(W, H, windows)) {
    draw.roundRect(g, x, y, W * 0.18, H * 0.22, 6, trim); draw.roundRect(g, x + 5, y + 5, W * 0.18 - 10, H * 0.22 - 10, 4, INK.glow);
    g.fillStyle = trim; g.fillRect(x + W * 0.09 - 2, y, 4, H * 0.22);
  }
  if (label) { draw.roundRect(g, W * 0.18, H * 0.18, W * 0.64, H * 0.24, 10, labelColor); draw.text(g, label, W / 2, H * 0.305, H * 0.16, INK.cream, { maxW: W * 0.58 }); }
  if (icon) icon(g, W, H);
}
function facadeGlow(g, W, H, opt) {
  const { windows = 2, door = true } = opt;
  for (const [x, y] of windowSpots(W, H, windows)) draw.roundRect(g, x + 5, y + 5, W * 0.18 - 10, H * 0.22 - 10, 4, '#ffffff');
  if (door) { g.fillStyle = '#5a3a10'; g.fillRect(W * 0.44, H * 0.57, W * 0.12, H * 0.43); }
  if (opt.glowIcon) opt.glowIcon(g, W, H);
}
export function facade(w, h, opt = {}) {
  return art(w, h, (g, W, H) => facadeDraw(g, W, H, opt), { glow: (g, W, H) => facadeGlow(g, W, H, opt) });
}
// front/back wall of a gable house: facade below, triangle gable with a round window on top
export function gableFacade(w, h, ridge, opt = {}) {
  const total = h + ridge;
  const gable = (g, W, H, fill, glowOnly) => {
    const gh = H * ridge / total;
    if (!glowOnly) { g.beginPath(); g.moveTo(0, gh + 1); g.lineTo(W / 2, 0); g.lineTo(W, gh + 1); g.closePath(); g.fillStyle = fill; g.fill(); draw.stripes(g, W * 0.3, gh * 0.45, W * 0.4, gh * 0.5, 3, '#00000014'); }
    draw.circle(g, W / 2, gh * 0.58, gh * 0.2, glowOnly ? '#ffffff' : (opt.trim || INK.navy));
    if (!glowOnly) draw.circle(g, W / 2, gh * 0.58, gh * 0.14, INK.glow);
    return gh;
  };
  return art(w, total, (g, W, H) => {
    const gh = gable(g, W, H, opt.wall || INK.cream, false);
    g.save(); g.translate(0, gh); facadeDraw(g, W, H - gh, { ...opt, roofBand: false }); g.restore();
  }, { glow: (g, W, H) => { const gh = gable(g, W, H, null, true); g.save(); g.translate(0, gh); facadeGlow(g, W, H - gh, opt); g.restore(); } });
}
export function plain(w, h, color = INK.cream, trim = INK.navy, windows = 0) {
  const opt = { wall: color, trim, door: false, windows };
  return art(w, h, (g, W, H) => facadeDraw(g, W, H, opt), { glow: (g, W, H) => facadeGlow(g, W, H, opt) });
}
export function roofTex(w, d, color = INK.red, stripe = INK.orange) {
  return art(w, d, (g, W, H) => { draw.roundRect(g, 0, 0, W, H, 8, color); draw.stripes(g, 0, 0, W, H, 7, stripe); }, { cut: false });
}
export function tileRoof(w, d, color = INK.red, line = '#00000030') {
  return art(w, d, (g, W, H) => {
    draw.roundRect(g, 0, 0, W, H, 6, color);
    const rows = Math.round(H / 24);
    for (let r = 0; r < rows; r++) for (let x = (r % 2) * 14; x < W; x += 28) { g.beginPath(); g.arc(x, (r + 1) * H / rows, 14, Math.PI, 0); g.strokeStyle = line; g.lineWidth = 3; g.stroke(); }
  }, { cut: false });
}
