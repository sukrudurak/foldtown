// popup-kit.js — Foldtown: a small three.js kit for pop-up paper dioramas.
// Plain ES module, no build step. Everything is deterministic: the scene is drawn at a
// time t that the page is given, so stills and video frames always match.
import * as THREE from './three.module.min.js';
export { THREE };

// ---------------------------------------------------------------- palette
// Keep each printed piece to 3–5 of these. Shadows are warm, never grey.
export const INK = {
  paper: '#f1e6cf', paperDark: '#e2d2b0', edge: '#6b4428', edgeLight: '#c9a574',
  red: '#d4583a', orange: '#e98a3c', mustard: '#e7b542', leaf: '#4f8a4b', leafDark: '#2f6a3c',
  teal: '#2f8582', sky: '#8fc3c7', navy: '#2c3e63', plum: '#7a4a6a', cocoa: '#8b5a3c',
  cream: '#fbf4e2', ink: '#3a2a1e', glow: '#ffd36b', stone: '#cdbfa8'
};

// ---------------------------------------------------------------- seeded random
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// ---------------------------------------------------------------- fonts
export async function loadFonts(base = './') {
  const faces = [
    new FontFace('PaperFont', `url(${base}fonts/fredoka-latin-600-normal.woff2)`, { weight: '600' }),
    new FontFace('PaperFont', `url(${base}fonts/fredoka-latin-700-normal.woff2)`, { weight: '700' })
  ];
  for (const f of faces) { await f.load(); document.fonts.add(f); }
}

// ---------------------------------------------------------------- paper grain
let _grain = null;
function grainCanvas() {
  if (_grain) return _grain;
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'), img = g.createImageData(n, n), r = rng(7);
  for (let i = 0; i < n * n; i++) {
    const v = 225 + r() * 30;
    img.data[i * 4] = v; img.data[i * 4 + 1] = v * 0.985; img.data[i * 4 + 2] = v * 0.95; img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  g.globalAlpha = 0.18; g.lineWidth = 0.6;
  for (let i = 0; i < 260; i++) {
    const x = r() * n, y = r() * n, a = r() * Math.PI, l = 4 + r() * 14;
    g.strokeStyle = r() > 0.5 ? '#8a7356' : '#ffffff';
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  return (_grain = c);
}

// ---------------------------------------------------------------- glowing paper (windows, screens, lamps)
// Every material made from a texture with a glow map is kept here, so one call
// (setGlow) lights all windows in the town at dusk.
export const GLOWS = [];
export function setGlow(v) { for (const m of GLOWS) m.emissiveIntensity = v * (m.userData.glowGain ?? 1); }

// ---------------------------------------------------------------- printed art -> texture
// draw(ctx, w, h) paints flat artwork onto a transparent canvas (use few colours).
// opt.glow(ctx, w, h) paints only the parts that light up at night (same coordinates).
// The kit adds: a thin brown cut line around the silhouette, a slight print
// mis-registration and paper grain. Returns a THREE.CanvasTexture.
export function paperArt(w, h, draw, opt = {}) {
  const { edge = INK.edge, edgeWidth = Math.max(2, Math.round(Math.min(w, h) * 0.012)),
          grain = 0.55, cut = true, offset = 1.2, glow = null } = opt;
  const pad = edgeWidth + 2;
  const art = document.createElement('canvas'); art.width = w; art.height = h;
  const a = art.getContext('2d');
  a.save(); a.translate(pad, pad); draw(a, w - 2 * pad, h - 2 * pad); a.restore();

  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const o = out.getContext('2d');
  if (cut) {
    const sil = document.createElement('canvas'); sil.width = w; sil.height = h;
    const s = sil.getContext('2d');
    for (let k = 0; k < 16; k++) {
      const an = (k / 16) * Math.PI * 2;
      s.drawImage(art, Math.cos(an) * edgeWidth, Math.sin(an) * edgeWidth);
    }
    s.globalCompositeOperation = 'source-in'; s.fillStyle = edge; s.fillRect(0, 0, w, h);
    o.drawImage(sil, 0, 0);
  }
  o.globalAlpha = 0.25; o.drawImage(art, offset, offset * 0.6); o.globalAlpha = 1;
  o.drawImage(art, 0, 0);
  const gr = document.createElement('canvas'); gr.width = w; gr.height = h;
  const gg = gr.getContext('2d');
  gg.fillStyle = gg.createPattern(grainCanvas(), 'repeat'); gg.fillRect(0, 0, w, h);
  gg.globalCompositeOperation = 'destination-in'; gg.drawImage(out, 0, 0);
  o.globalCompositeOperation = 'multiply'; o.globalAlpha = grain; o.drawImage(gr, 0, 0);
  o.globalCompositeOperation = 'source-over'; o.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(out);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  tex.userData.canvas = out;
  if (glow) {
    const gc = document.createElement('canvas'); gc.width = w; gc.height = h;
    const gx = gc.getContext('2d'); gx.fillStyle = '#000'; gx.fillRect(0, 0, w, h);
    gx.save(); gx.translate(pad, pad); glow(gx, w - 2 * pad, h - 2 * pad); gx.restore();
    const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace;
    tex.userData.glowTex = gt;
  }
  return tex;
}

// handy 2D helpers for drawing flat print shapes
export const draw = {
  roundRect(g, x, y, w, h, r, fill) { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } },
  circle(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); },
  text(g, str, x, y, size, fill, { weight = 700, align = 'center', base = 'middle', maxW } = {}) {
    g.font = `${weight} ${size}px PaperFont, sans-serif`; g.fillStyle = fill; g.textAlign = align; g.textBaseline = base;
    if (maxW) { let s = size; while (g.measureText(str).width > maxW && s > 8) { s -= 2; g.font = `${weight} ${s}px PaperFont, sans-serif`; } }
    g.fillText(str, x, y);
  },
  blob(g, cx, cy, rx, ry, bumps, fill, seed = 3) {
    const r = rng(seed); g.beginPath();
    for (let i = 0; i <= bumps * 6; i++) {
      const t = (i / (bumps * 6)) * Math.PI * 2;
      const k = 1 + 0.09 * Math.sin(t * bumps) + 0.03 * (r() - 0.5);
      const x = cx + Math.cos(t) * rx * k, y = cy + Math.sin(t) * ry * k;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.closePath(); g.fillStyle = fill; g.fill();
  },
  stripes(g, x, y, w, h, n, fill) { g.fillStyle = fill; for (let i = 0; i < n; i++) g.fillRect(x, y + (i + 0.5) * h / n - h / n * 0.12, w, h / n * 0.24); }
};

// ---------------------------------------------------------------- materials
function paperMat(tex, color = '#ffffff') {
  const m = new THREE.MeshStandardMaterial({ map: tex, color, roughness: 0.93, metalness: 0, alphaTest: 0.5, side: THREE.FrontSide });
  if (tex.userData.glowTex) {
    m.emissive = new THREE.Color('#ffc46a'); m.emissiveMap = tex.userData.glowTex; m.emissiveIntensity = 0;
    m.userData.glowGain = tex.userData.glowGain ?? 1; GLOWS.push(m);
  }
  return m;
}
function depthMat(tex) {
  return new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
}

// ---------------------------------------------------------------- a cardstock piece
export function card(tex, w, h, opt = {}) {
  const { thick = 0.035, back = INK.paperDark, layers = 4, anchor = 'bottom' } = opt;
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(w, h);
  if (anchor === 'bottom') geo.translate(0, h / 2, 0);
  const front = new THREE.Mesh(geo, paperMat(tex));
  front.position.z = thick / 2; front.castShadow = true; front.receiveShadow = true;
  front.customDepthMaterial = depthMat(tex);
  g.add(front);
  const backMat = new THREE.MeshStandardMaterial({ color: back, alphaMap: tex, alphaTest: 0.5, roughness: 0.95, side: THREE.BackSide });
  const backM = new THREE.Mesh(geo, backMat); backM.position.z = -thick / 2; backM.receiveShadow = true; g.add(backM);
  const edgeMat = new THREE.MeshStandardMaterial({ color: INK.edgeLight, alphaMap: tex, alphaTest: 0.5, roughness: 1, side: THREE.DoubleSide });
  for (let i = 1; i < layers; i++) {
    const m = new THREE.Mesh(geo, edgeMat); m.position.z = -thick / 2 + (thick * i) / layers; g.add(m);
  }
  g.userData = { w, h, tex, front };
  return g;
}

// ---------------------------------------------------------------- hinges & pop-ups
// set(p): p=0 lies flat on the page, p=1 stands up. 'back' lies face up.
export function hinge(child, { fold = 'back', axis = 'x', lift = 0.002 } = {}) {
  const pivot = new THREE.Group(); pivot.add(child);
  const holder = new THREE.Group(); holder.add(pivot);
  const flatAngle = fold === 'back' ? -Math.PI / 2 : Math.PI / 2;
  holder.userData.set = (p) => {
    pivot.rotation[axis] = flatAngle * (1 - p);
    pivot.position.y = lift * (1 - Math.min(1, p));
    holder.visible = true;
  };
  holder.userData.set(0);
  holder.userData.pivot = pivot;
  return holder;
}

export function spring(p, { k = 5.2, f = 9.5 } = {}) {
  if (p <= 0) return 0; if (p >= 1) return 1;
  return 1 - Math.exp(-k * p) * Math.cos(f * p) * (1 - p * 0.15);
}
export const ease = {
  inOut: (p) => (p <= 0 ? 0 : p >= 1 ? 1 : p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  out: (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.pow(1 - p, 3)),
  clamp: (p) => Math.min(1, Math.max(0, p))
};

// ---------------------------------------------------------------- timeline
// tl.at(t0, dur, fn) runs fn(p), p in 0..1. tl.cue(t, name) records a sound cue.
// tl.say(t, text) records a narrator line (voice + caption, see scripts/soundtrack.py).
export function timeline() {
  const tracks = [], cues = [], lines = [];
  return {
    tracks, cues, lines,
    at(t0, dur, fn) { tracks.push({ t0, dur, fn }); return this; },
    pop(t0, h, dur = 0.9, sound = 'pop') { this.at(t0, dur, (p) => h.userData.set(spring(p))); if (sound) cues.push({ t: t0, name: sound }); return this; },
    build(t0, b, dur = 1.5) { this.at(t0, dur, (p) => b.userData.set(p)); (b.userData.cues || [0, .12, .24, .36]).forEach((o) => cues.push({ t: t0 + o * dur, name: 'fold' })); cues.push({ t: t0 + 0.6 * dur, name: 'roof' }); return this; },
    cue(t, name, extra = {}) { cues.push({ t, name, ...extra }); return this; },
    say(t, text) { lines.push({ t, text }); return this; },
    apply(t) { for (const k of tracks) k.fn(Math.min(1, Math.max(0, (t - k.t0) / k.dur))); }
  };
}

// ---------------------------------------------------------------- pop-up buildings
// popBox: four walls fold up in turn, then a flat roof closes (hinged at the back).
// popHouse: the same with gable walls and two roof panels that swing in to meet at the ridge.
// faces: { front, back, left, right, roof } textures. For popHouse the front/back
// textures must be (h + ridge) tall with the triangle on top (parts.gableFacade makes them).
function wallSet(root, w, h, d, faces, thick, hf = h, hb = h) {
  const walls = [];
  const spec = [
    { tex: faces.front, len: w, hh: hf, rotY: 0, pos: [0, 0, d / 2] },
    { tex: faces.back || faces.front, len: w, hh: hb, rotY: Math.PI, pos: [0, 0, -d / 2] },
    { tex: faces.left || faces.front, len: d + 2 * thick, hh: h, rotY: -Math.PI / 2, pos: [-w / 2, 0, 0] },
    { tex: faces.right || faces.left || faces.front, len: d + 2 * thick, hh: h, rotY: Math.PI / 2, pos: [w / 2, 0, 0] }
  ];
  spec.forEach((s, i) => {
    const c = card(s.tex, s.len, s.hh, { thick });
    const hg = hinge(c, { fold: 'back', lift: 0.003 + i * 0.004 });
    const frame = new THREE.Group(); frame.rotation.y = s.rotY; frame.position.set(...s.pos);
    frame.add(hg); root.add(frame); walls.push(hg);
  });
  return walls;
}
function outline(root, w, h, d) {
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)),
    new THREE.LineBasicMaterial({ color: INK.edge, transparent: true, opacity: 0 }));
  edges.position.y = h / 2; root.add(edges); return edges;
}
export function popBox(w, h, d, faces, opt = {}) {
  const { thick = 0.035 } = opt;
  const root = new THREE.Group();
  const walls = wallSet(root, w, h, d, faces, thick);
  const roofGeo = new THREE.PlaneGeometry(w + 0.06, d + 0.06); roofGeo.rotateX(-Math.PI / 2); roofGeo.translate(0, 0, (d + 0.06) / 2);
  const roofTex = faces.roof || faces.front;
  const roof = new THREE.Mesh(roofGeo, paperMat(roofTex)); roof.castShadow = true; roof.receiveShadow = true;
  roof.customDepthMaterial = depthMat(roofTex);
  const roofPivot = new THREE.Group(); roofPivot.position.set(0, h + 0.01, -d / 2 - 0.03); roofPivot.add(roof);
  root.add(roofPivot);
  const top = new THREE.Group(); top.position.y = h + 0.012; root.add(top);   // put chimneys, gears, domes here
  const edges = outline(root, w, h, d);
  root.userData = {
    walls, top, roofY: h,
    set(p) {
      walls.forEach((wl, i) => wl.userData.set(spring((p - i * 0.12) / 0.55)));
      const r = spring((p - 0.55) / 0.45);
      roofPivot.visible = r > 0.001; roofPivot.rotation.x = -Math.PI / 2 * (1 - r);
      top.visible = r > 0.9;
      edges.material.opacity = p > 0.98 ? 0.55 : 0;
    }
  };
  root.userData.set(0);
  return root;
}
export function popHouse(w, h, d, ridge, faces, opt = {}) {
  const { thick = 0.035, overhang = 0.12 } = opt;
  const root = new THREE.Group();
  const walls = wallSet(root, w, h, d, faces, thick, h + ridge, h + ridge);
  const slope = Math.hypot(w / 2, ridge) + overhang;
  const lean = Math.atan2(w / 2, ridge);           // angle from vertical to the roof slope
  const roofTex = faces.roof;
  const panels = [-1, 1].map((side) => {
    const c = card(roofTex, d + overhang * 2, slope, { thick: 0.03 });
    const face = new THREE.Group(); face.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2; face.add(c);
    const pivot = new THREE.Group(); pivot.position.set(side * (w / 2 + 0.02), h - overhang * 0.4, 0); pivot.add(face);
    root.add(pivot); return { pivot, side };
  });
  const top = new THREE.Group(); top.position.y = h + ridge * 0.5; root.add(top);
  root.userData = {
    walls, top, roofY: h + ridge,
    set(p) {
      walls.forEach((wl, i) => wl.userData.set(spring((p - i * 0.12) / 0.55)));
      panels.forEach(({ pivot, side }, i) => {
        const r = spring((p - 0.55 - i * 0.08) / 0.37);
        pivot.visible = r > 0.001; pivot.rotation.z = side * lean * r;
      });
    }
  };
  root.userData.set(0);
  return root;
}

// ---------------------------------------------------------------- light moods
// Blend between moods with S.mood(a, b, p). Golden: low sun, long amber shadows.
export const MOODS = {
  day:    { sun: [-7, 6.5, 3.5], sunColor: '#ffe4bc', sunPower: 3.4, sky: '#f3c690', ground: '#b8682c', amb: 1.15, glow: 0, dusk: 0, exposure: 0.92, bloom: 0.35 },
  golden: { sun: [-8, 3.8, 2.4], sunColor: '#ffd8a6', sunPower: 4.0, sky: '#f0c08a', ground: '#a85a24', amb: 1.05, glow: 0.2, dusk: 0.04, exposure: 1.0, bloom: 0.5 },
  dusk:   { sun: [-8, 2.2, -1.5], sunColor: '#ff9a5e', sunPower: 1.8, sky: '#b48a98', ground: '#6e3c3a', amb: 0.85, glow: 1.6, dusk: 0.4, exposure: 1.15, bloom: 0.9 }
};

// ---------------------------------------------------------------- the stage
export function stage({ canvas, width = 720, height = 1280, ground, groundSize = 26, fov = 36, mood = 'golden' }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#efdfbf');
  scene.fog = new THREE.Fog('#efdfbf', 20, 44);
  const camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 80);

  const hemi = new THREE.HemisphereLight('#f3c690', '#b8682c', 1.15); scene.add(hemi);
  const key = new THREE.DirectionalLight('#ffe4bc', 3.4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
  const sc = key.shadow.camera; sc.left = -12; sc.right = 12; sc.top = 12; sc.bottom = -12; sc.near = 0.5; sc.far = 34;
  scene.add(key); scene.add(key.target);

  if (ground) {
    const gm = new THREE.Mesh(new THREE.PlaneGeometry(groundSize, groundSize),
      new THREE.MeshStandardMaterial({ map: ground, roughness: 0.97 }));
    gm.rotation.x = -Math.PI / 2; gm.receiveShadow = true; scene.add(gm);
  }

  // render targets: scene (with depth), and two quarter-size targets for bloom
  const rt = new THREE.WebGLRenderTarget(width, height, { samples: 4, type: THREE.HalfFloatType });
  rt.depthTexture = new THREE.DepthTexture(width, height); rt.depthTexture.type = THREE.UnsignedIntType;
  const bw = Math.max(64, width >> 2), bh = Math.max(64, height >> 2);
  const bA = new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType });
  const bB = new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType });
  const vs = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
  const brightMat = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: vs, depthTest: false,
    fragmentShader: `varying vec2 vUv; uniform sampler2D t; void main(){ vec3 c=texture2D(t,vUv).rgb; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.85,1.6,l),1.); }` });
  const blurMat = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: vs, depthTest: false,
    fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform vec2 dir; void main(){ vec3 c=vec3(0.); float w[5]; w[0]=.227;w[1]=.195;w[2]=.122;w[3]=.054;w[4]=.016;
      c+=texture2D(t,vUv).rgb*w[0]; for(int i=1;i<5;i++){ c+=texture2D(t,vUv+dir*float(i)).rgb*w[i]; c+=texture2D(t,vUv-dir*float(i)).rgb*w[i]; } gl_FragColor=vec4(c,1.); }` });

  const post = new THREE.ShaderMaterial({
    uniforms: {
      tColor: { value: null }, tDepth: { value: null }, tBloom: { value: bA.texture }, res: { value: new THREE.Vector2(width, height) },
      near: { value: camera.near }, far: { value: camera.far }, focus: { value: 8 }, aperture: { value: 1 },
      maxBlur: { value: 16 * width / 720 }, time: { value: 0 }, warmth: { value: 0 }, dusk: { value: 0 }, bloom: { value: 0.4 }
    },
    vertexShader: vs,
    fragmentShader: `
      precision highp float; varying vec2 vUv;
      uniform sampler2D tColor; uniform sampler2D tDepth; uniform sampler2D tBloom; uniform vec2 res;
      uniform float near, far, focus, aperture, maxBlur, time, warmth, dusk, bloom;
      float lin(float d){ float z=d*2.-1.; return 2.*near*far/(far+near-z*(far-near)); }
      float coc(vec2 uv){ float z=lin(texture2D(tDepth,uv).x); return clamp(abs(z-focus)/z*aperture*44.*(res.x/720.),0.,maxBlur); }
      float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+time*7.13)*43758.5453); }
      void main(){
        float c0=coc(vUv); vec3 acc=vec3(0.); float wsum=0.;
        const int N=40;
        for(int i=0;i<N;i++){
          float fi=float(i)+.5; float r=sqrt(fi/float(N)); float a=fi*2.39996;
          vec2 uv=vUv+vec2(cos(a),sin(a))*r*c0/res; float cs=coc(uv);
          vec3 s=texture2D(tColor,uv).rgb;
          float w=(smoothstep(0.,1.,cs-r*c0+1.)+0.15)*(1.+max(0.,dot(s,vec3(.33))-1.)*2.);  // bright bits make bokeh
          acc+=s*w; wsum+=w;
        }
        vec3 col=acc/wsum;
        col+=texture2D(tBloom,vUv).rgb*bloom;
        float l=dot(col,vec3(.299,.587,.114));
        col=mix(col, col*vec3(1.04,.99,.9)+vec3(.035,.012,-.01)*(1.-l), .5+warmth*.3);
        col=mix(vec3(l),col,1.22);
        col=mix(col, col*vec3(.78,.64,.74)+vec3(.05,.02,.06)*(1.-l), dusk);
        vec2 q=vUv-.5; col*=1.-dot(q*vec2(1.1,.8),q*vec2(1.1,.8))*.6;
        col+=(hash(vUv*res)-.5)*.035;
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post);
  const postScene = new THREE.Scene(); postScene.add(quad);
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(postScene, postCam); };

  const cur = { dusk: 0, bloom: 0.4 };
  const S = {
    THREE, renderer, scene, camera, key, hemi, post,
    // blend two moods (names from MOODS or your own objects): p=0 -> a, p=1 -> b
    mood(a, b = a, p = 0) {
      const A = typeof a === 'string' ? MOODS[a] : a, B = typeof b === 'string' ? MOODS[b] : b;
      const m = (x, y) => x + (y - x) * p, c = (x, y) => new THREE.Color(x).lerp(new THREE.Color(y), p);
      key.position.set(m(A.sun[0], B.sun[0]), m(A.sun[1], B.sun[1]), m(A.sun[2], B.sun[2]));
      key.color.copy(c(A.sunColor, B.sunColor)); key.intensity = m(A.sunPower, B.sunPower);
      hemi.color.copy(c(A.sky, B.sky)); hemi.groundColor.copy(c(A.ground, B.ground)); hemi.intensity = m(A.amb, B.amb);
      renderer.toneMappingExposure = m(A.exposure, B.exposure);
      setGlow(m(A.glow, B.glow)); cur.dusk = m(A.dusk, B.dusk); cur.bloom = m(A.bloom, B.bloom);
      return S;
    },
    render({ focus, aperture = 1, time = 0, warmth = 0.2 } = {}) {
      renderer.setRenderTarget(rt); renderer.render(scene, camera);
      brightMat.uniforms.t.value = rt.texture; pass(brightMat, bA);
      for (let i = 0; i < 2; i++) {
        blurMat.uniforms.t.value = bA.texture; blurMat.uniforms.dir.value.set(1.6 / bw, 0); pass(blurMat, bB);
        blurMat.uniforms.t.value = bB.texture; blurMat.uniforms.dir.value.set(0, 1.6 / bh); pass(blurMat, bA);
      }
      post.uniforms.tColor.value = rt.texture; post.uniforms.tDepth.value = rt.depthTexture;
      if (focus != null) post.uniforms.focus.value = focus;
      Object.assign(post.uniforms.aperture, { value: aperture }); post.uniforms.time.value = time;
      post.uniforms.warmth.value = warmth; post.uniforms.dusk.value = cur.dusk; post.uniforms.bloom.value = cur.bloom;
      pass(post, null);
    }
  };
  S.mood(mood);
  return S;
}

// ---------------------------------------------------------------- floating paper dust (atmosphere)
export function dust(scene, { n = 140, area = [10, 3, 12], centre = [0, 0, 1], seed = 5 } = {}) {
  const r = rng(seed), pos = new Float32Array(n * 3), base = [];
  for (let i = 0; i < n; i++) base.push([r() * area[0] - area[0] / 2 + centre[0], 0.2 + r() * area[1], r() * area[2] - area[2] / 2 + centre[2], r() * 6.28, 0.3 + r() * 0.7]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
  const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16); grd.addColorStop(0, 'rgba(255,236,190,1)'); grd.addColorStop(1, 'rgba(255,236,190,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 32, 32);
  const mat = new THREE.PointsMaterial({ size: 0.05, map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 });
  const pts = new THREE.Points(geo, mat); scene.add(pts);
  pts.userData.update = (t) => {
    base.forEach(([x, y, z, ph, sp], i) => {
      pos[i * 3] = x + Math.sin(t * 0.3 * sp + ph) * 0.25;
      pos[i * 3 + 1] = y + Math.sin(t * 0.21 * sp + ph * 2) * 0.18;
      pos[i * 3 + 2] = z + Math.cos(t * 0.25 * sp + ph) * 0.25;
    });
    geo.attributes.position.needsUpdate = true;
  };
  return pts;
}

// ---------------------------------------------------------------- camera path
// keys: [{t, pos, look, aperture?, fov?}]. Moves ease between keys.
// opt.sway adds a slow handheld drift (0.02–0.05 looks natural); opt.aspectFit pulls wide
// shots in when the frame is wider than tall (square or 16:9).
export function cameraPath(keys, { sway = 0.03 } = {}) {
  const v = (a) => new THREE.Vector3(...a);
  return (t, cam) => {
    let i = 0; while (i < keys.length - 1 && t > keys[i + 1].t) i++;
    const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
    const p = a === b ? 0 : ease.inOut((t - a.t) / (b.t - a.t));
    const pos = v(a.pos).lerp(v(b.pos), p), look = v(a.look).lerp(v(b.look), p);
    pos.x += Math.sin(t * 0.7) * sway + Math.sin(t * 1.9) * sway * 0.3;
    pos.y += Math.sin(t * 0.53 + 1) * sway * 0.6;
    cam.position.copy(pos); cam.lookAt(look);
    const fa = a.fov ?? cam.userData.baseFov ?? cam.fov, fb = b.fov ?? cam.userData.baseFov ?? cam.fov;
    cam.userData.baseFov ??= cam.fov;
    cam.fov = fa + (fb - fa) * p; cam.updateProjectionMatrix();
    const ap = (a.aperture ?? 1) + ((b.aperture ?? 1) - (a.aperture ?? 1)) * p;
    return { focus: pos.distanceTo(look), aperture: ap, look };
  };
}
// For frames wider than tall: move the camera toward its look point by factor k (0.7 = 30% closer).
export function pullIn(cam, view, k) {
  if (k >= 0.999) return view;
  cam.position.sub(view.look).multiplyScalar(k).add(view.look);
  return { ...view, focus: view.focus * k };
}

// ---------------------------------------------------------------- walking along a path
// Moves obj along points between t0 and t1 (eased). Returns the progress 0..1.
export function walker(points) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))));
  const len = curve.getLength(), tmp = new THREE.Vector3(), tan = new THREE.Vector3();
  return {
    curve, len,
    place(obj, p) { const q = ease.clamp(p); curve.getPointAt(q, tmp); curve.getTangentAt(q, tan); obj.position.x = tmp.x; obj.position.z = tmp.z; return Math.atan2(tan.x, tan.z); }
  };
}

// ---------------------------------------------------------------- page hooks
// window.__scene drives capture.py: duration, sound cues, narrator lines, setTime(t).
export function expose({ duration, tl, renderAt, fps = 24 }) {
  window.__scene = {
    duration, fps, cues: tl ? tl.cues : [], lines: tl ? tl.lines : [],
    setTime(t) { renderAt(t); return true; }
  };
  window.__ready = true;
}
