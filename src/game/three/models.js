import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const materials = new Map();
const signs = new Map();
const geometries = new Map();
const cube = new T.BoxGeometry();
const ball = new T.SphereGeometry(1, 18, 12);
const leaf = new T.IcosahedronGeometry(1, 2);
const foliage = new T.IcosahedronGeometry(1, 1);
const detail = new T.SphereGeometry(1, 10, 8);

export function paint(color, roughness = 0.83, metalness = 0) {
  const key = [color, roughness, metalness].join();
  if (!materials.has(key)) materials.set(key, new T.MeshStandardMaterial({ color, roughness, metalness }));
  return materials.get(key);
}

export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

function piece(parent, geo, material, x, y, z, sx = 1, sy = 1, sz = 1) {
  const mesh = new T.Mesh(geo, material.isMaterial ? material : paint(material));
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function box(parent, color, x, y, z, w, h, d) {
  return piece(parent, cube, color, x, y, z, w, h, d);
}

export function soft(parent, color, x, y, z, w, h, d, radius = 0.05) {
  const key = [w, h, d, radius].join();
  if (!geometries.has(key)) geometries.set(key, new RoundedBoxGeometry(w, h, d, 1, radius));
  return piece(parent, geometries.get(key), color, x, y, z);
}

export function oval(parent, color, x, y, z, w, h, d) {
  return piece(parent, w < .10 ? detail : ball, color, x, y, z, w, h, d);
}

export function tuft(parent, color, x, y, z, w, h, d) {
  return piece(parent, w < .4 ? foliage : leaf, color, x, y, z, w, h, d);
}

export function rod(parent, color, x, y, z, top, bottom, h, segments = 12) {
  const key = [top, bottom, segments].join();
  if (!geometries.has(key)) geometries.set(key, new T.CylinderGeometry(top, bottom, 1, segments));
  return piece(parent, geometries.get(key), color, x, y, z, 1, h, 1);
}

export function between(parent, color, from, to, radius, top = radius) {
  const a = new T.Vector3(...from);
  const b = new T.Vector3(...to);
  const middle = a.clone().lerp(b, .5);
  const mesh = rod(parent, color, ...middle, top, radius, a.distanceTo(b), 8);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize());
  return mesh;
}

export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function label(words, bg = '#31594f', ink = '#fff3c5') {
  const key = [words, bg, ink].join();
  if (signs.has(key)) return signs.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 104;
  const c = canvas.getContext('2d');
  c.fillStyle = bg;
  c.fillRect(0, 0, 384, 104);
  c.strokeStyle = ink;
  c.lineWidth = 2;
  c.strokeRect(8, 8, 368, 88);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold 44px sans-serif';
  c.fillStyle = ink;
  c.fillText(words, 192, 56, 348);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const material = new T.MeshStandardMaterial({ map: texture, roughness: .8 });
  signs.set(key, material);
  return material;
}

export function windowUnit(parent, x, y, z, w, h, trim, shutter = false) {
  soft(parent, trim, x, y, z, w + .15, h + .14, .10, .025);
  box(parent, '#436d72', x, y, z + .055, w, h, .035);
  box(parent, '#78aaa9', x - w * .24, y + h * .18, z + .078, w * .37, h * .29, .02);
  box(parent, trim, x, y, z + .095, .046, h, .026);
  box(parent, trim, x, y, z + .095, w, .046, .026);
  soft(parent, trim, x, y - h / 2 - .05, z + .08, w + .23, .08, .16, .02);
  if (shutter) {
    for (const side of [-1, 1]) {
      const center = x + side * w * .74;
      soft(parent, '#658b70', center, y, z + .02, w * .28, h, .065, .018);
      for (let i = 1; i < 5; i++) box(parent, '#adc18c', center, y + h * (i / 5 - .5), z + .062, w * .2, .015, .012);
    }
  }
}

function roof(parent, y, width, depth, rise, colors, hip = false) {
  const g = group(parent, 0, y, 0);
  for (const side of [-1, 1]) {
    const run = depth / 2;
    const length = Math.hypot(run, rise);
    const slope = group(g, 0, rise / 2, side * run / 2);
    slope.rotation.x = side * Math.atan2(rise, run);
    soft(slope, colors[0], 0, 0, 0, width, .14, length, .06);
    const rows = Math.max(5, Math.round(width * 6.5));
    for (let i = 0; i <= rows; i++) {
      const at = width * (i / rows - .5) * .984;
      soft(slope, colors[i % colors.length], at, .08, 0, .14, .105, length + .07, .045);
    }
    soft(g, colors[0], 0, -.04, side * (run + .02), width + .18, .14, .17, .06);
  }
  soft(g, colors[1], 0, rise + .055, 0, width + .29, .17, .22, .075);
  if (hip) {
    for (const side of [-1, 1]) {
      const finial = soft(g, colors[1], side * (width / 2 + .055), rise + .14, 0, .35, .12, .20, .05);
      finial.rotation.z = side * .30;
      for (const front of [-1, 1]) {
        const end = soft(g, colors[0], side * (width / 2 + .07), .01, front * (depth / 2 + .02), .37, .13, .22, .055);
        end.rotation.z = side * .24;
      }
    }
  }
  return g;
}

function gable(parent, color, x, y, w, d, rise) {
  const shape = new T.Shape();
  shape.moveTo(-d / 2, 0);
  shape.lineTo(d / 2, 0);
  shape.lineTo(0, rise);
  shape.closePath();
  const geo = new T.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
  const g = piece(parent, geo, color, x - w / 2, y, 0);
  g.rotation.y = -Math.PI / 2;
  g.position.x = x + w / 2;
}

const TILE = ['#345352', '#496b63', '#628279', '#405e59'];
const FIR = ['#a75842', '#bd6449', '#c67454', '#a14d3e'];
const BLUE = ['#4e737d', '#648e96', '#7ba2a0', '#587b80'];
const MUSTARD = ['#aa7543', '#c58c4b', '#cd9e62', '#cd9955'];
const SNOW = ['#d4dcda', '#e7ede8', '#eff2ec', '#dfe6e2'];

export function building(parent, x, z, options = {}) {
  const { w = 2.6, d = 2, h = 1.55, color = '#e8bb88', trim = '#724a3d', tiles = FIR, sign, angle = 0, stories = 1, hanok = false, awning } = options;
  const g = group(parent, x, 0, z);
  g.rotation.y = angle;
  soft(g, '#8d9a78', 0, .075, 0, w + .54, .15, d + .43, .05);
  soft(g, color, 0, h / 2 + .15, 0, w, h, d, .075);
  box(g, trim, 0, .24, 0, w + .09, .17, d + .07);
  box(g, trim, 0, h + .10, 0, w + .08, .16, d + .07);
  for (const side of [-1, 1]) {
    for (const front of [-1, 1]) {
      box(g, trim, side * (w / 2 - .04), h / 2 + .16, front * (d / 2 + .022), .11, h, .075);
    }
    const wall = group(g, side * (w / 2 + .003), 0, 0);
    wall.rotation.y = side * Math.PI / 2;
    windowUnit(wall, -.12, h * .63, .027, d * .32, .53, trim, false);
    if (stories === 2) windowUnit(wall, .16, h * .33, .027, d * .32, .50, trim, false);
  }
  const front = d / 2 + .025;
  soft(g, trim, 0, .73, front, .60, 1.0, .11, .04);
  soft(g, '#856343', 0, .74, front + .07, .45, .87, .05, .025);
  box(g, '#abc3ab', 0, .87, front + .103, .30, .30, .03);
  oval(g, '#f2c477', .14, .59, front + .114, .028, .028, .023);
  for (const side of [-1, 1]) {
    windowUnit(g, side * w * .30, .85, front, w * .17, .52, trim, !hanok);
    if (stories === 2) windowUnit(g, side * w * .23, h * .76, front, w * .23, .62, trim, true);
  }
  soft(g, '#c8b59a', 0, .16, front + .24, .87, .17, .45, .04);
  soft(g, '#ddc8a5', 0, .07, front + .42, 1.05, .11, .37, .035);
  const rise = hanok ? .54 : .64;
  gable(g, color, 0, h + .16, w, d, rise);
  roof(g, h + .20, w + .44, d + .55, rise, tiles, hanok);
  if (sign) {
    const plaque = soft(g, label(sign, hanok ? '#633f31' : '#31594f'), 0, stories === 2 ? h * .52 : h - .16, front + .11, Math.min(w * .69, 2.0), .32, .10, .025);
    plaque.castShadow = false;
  }
  if (awning) {
    const shade = group(g, 0, h * .62, front + .43);
    shade.rotation.x = -.18;
    const stripe = w * .9 / 10;
    for (let i = 0; i < 10; i++) {
      box(shade, i % 2 ? '#eee2bc' : awning, stripe * (i - 4.5), 0, 0, stripe + .004, .07, .69);
      soft(shade, i % 2 ? '#eee2bc' : awning, stripe * (i - 4.5), -.04, .345, stripe + .003, .17, .055, .022);
    }
    for (const s of [-1, 1]) rod(g, trim, s * w * .424, h * .31, front + .72, .024, .024, h * .62);
  }
  if (!hanok) {
    soft(g, trim, w * .29, h + .65, -d * .16, .29, .68, .32, .03);
    soft(g, '#d7b398', w * .29, h + 1, -d * .16, .39, .12, .38, .03);
  }
  return g;
}

export function pavilion(parent, x, z) {
  const g = group(parent, x, 0, z);
  soft(g, '#aaa28b', 0, .18, 0, 4.75, .36, 2.82, .07);
  soft(g, '#a7704f', 0, .43, 0, 4.38, .18, 2.49, .05);
  for (const s of [-1, 1]) {
    for (const u of [-1, 0, 1]) {
      const post = u * 1.85;
      rod(g, '#8d4a38', post, 1.29, s * .95, .095, .12, 1.70);
      rod(g, '#676855', post, .52, s * .95, .145, .15, .25);
      soft(g, '#416153', post, 2.07, s * .95, .34, .20, .34, .048);
    }
    box(g, '#456257', 0, 1.97, s * .98, 4.30, .18, .18);
    box(g, '#cb9363', 0, 2.09, s * 1.08, 4.17, .09, .12);
  }
  soft(g, '#aa9f82', 0, .08, 1.72, 1.38, .15, .54, .04);
  soft(g, '#cabb9b', 0, .22, 1.47, 1.22, .15, .49, .04);
  roof(g, 2.21, 5.14, 3.16, .84, TILE, true);
  soft(g, label('주선정', '#6a4537'), 0, 1.92, 1.12, 1.19, .33, .10, .035);
  return g;
}

const TREES = {
  green: ['#537d4e', '#719451', '#84a65b', '#628b53', '#97ad65'],
  pine: ['#315c51', '#457354', '#507e5b', '#628c62'],
  pink: ['#cf7d82', '#e09391', '#e9aa9d', '#eab2a6', '#d9898c'],
  yellow: ['#a58345', '#c39c4e', '#d9b159', '#e7c572']
};

export function tree(parent, x, z, size, type = 'green', seed = 10) {
  const g = group(parent, x, 0, z);
  g.scale.setScalar(size);
  const rng = random(seed);
  const colors = TREES[type === 'snowy' ? 'pine' : type];
  between(g, '#795743', [0, 0, 0], [.04, 1.45, .02], .13, .065);
  if (type === 'pine' || type === 'snowy') {
    for (let i = 0; i < 4; i++) {
      const width = 1 - i * .175;
      const crown = rod(g, colors[i], .05, .90 + i * .39, .02, .08, width, .83, 10);
      crown.rotation.y = i * .22;
      if (type === 'snowy') {
        const snow = rod(g, SNOW[i], .05, 1.03 + i * .39, .02, .087, width * .79, .64, 10);
        snow.rotation.y = crown.rotation.y;
      }
    }
  } else {
    tuft(g, colors[0], 0, 1.49, 0, .81, .77, .72);
    for (let i = 0; i < 9; i++) {
      const angle = i * 2.39996;
      const radius = i < 6 ? .48 + rng() * .28 : .19;
      const end = [Math.cos(angle) * radius, 1.4 + rng() * .44 + (i > 5 ? .46 : 0), Math.sin(angle) * radius];
      if (i < 6) between(g, '#80614d', [0, .88, 0], end, .048, .031);
      const s = .40 + rng() * .19;
      const cluster = tuft(g, colors[i % colors.length], ...end, s * 1.15, s, s);
      cluster.rotation.set(rng(), rng(), rng());
    }
  }
  return g;
}

export function shrub(parent, x, z, scale = 1, flower = false, seed = 11) {
  const g = group(parent, x, 0, z);
  g.scale.setScalar(scale);
  const rng = random(seed);
  for (let i = 0; i < 4; i++) {
    const angle = i * 2.4;
    const s = .20 + rng() * .16;
    tuft(g, ['#68874b','#76964e','#889c59','#9bab68'][i], Math.sin(angle) * .29, s * .56, Math.cos(angle) * .25, s * 1.2, s, s);
  }
  if (flower) {
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4;
      oval(g, i % 2 ? '#f5d48d' : '#efa99c', Math.cos(a) * .3, .25 + rng() * .10, Math.sin(a) * .24, .066, .054, .072);
    }
  }
}

export function bench(parent, x, z, angle = 0) {
  const g = group(parent, x, 0, z);
  g.rotation.y = angle;
  for (const s of [-1, 1]) {
    soft(g, '#505952', s * .46, .18, 0, .09, .35, .28, .025);
    soft(g, '#505952', s * .46, .36, -.13, .07, .49, .07, .022);
  }
  for (let i = 0; i < 3; i++) {
    soft(g, '#ab6d43', 0, .33, (i - 1) * .13, 1.25, .065, .12, .022);
    soft(g, '#b17c50', 0, .51 + i * .088, -.15, 1.25, .07, .045, .018);
  }
}

export function lantern(parent, x, z, tall = 1.32) {
  const g = group(parent, x, 0, z);
  rod(g, '#596356', 0, .11, 0, .12, .15, .22);
  rod(g, '#535f55', 0, tall / 2, 0, .033, .055, tall);
  soft(g, '#4b554b', 0, tall, 0, .21, .07, .21, .03);
  soft(g, paint('#f7dba2', .36), 0, tall + .135, 0, .18, .24, .18, .025);
  for (const a of [-1, 1]) for (const b of [-1, 1]) box(g, '#535747', a * .088, tall + .135, b * .088, .026, .24, .026);
  const cap = rod(g, '#525b4d', 0, tall + .29, 0, .07, .18, .12, 4);
  cap.rotation.y = Math.PI / 4;
}

export function crate(parent, x, z, fill = '#e2aa59', scale = 1) {
  const g = group(parent, x, 0, z);
  g.scale.setScalar(scale);
  soft(g, '#9b6340', 0, .12, 0, .56, .23, .42, .025);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) soft(g, '#bf8755', 0, .073 + i * .083, side * .218, .58, .056, .031, .01);
    soft(g, '#c2945d', side * .285, .14, 0, .06, .26, .45, .022);
  }
  for (let i = 0; i < 6; i++) oval(g, fill, (i % 3 - 1) * .136, .251, i < 3 ? -.09 : .09, .078, .063, .079);
}

export function market(parent, x, z, color, angle = 0, snowy = false) {
  const g = group(parent, x, 0, z);
  g.rotation.y = angle;
  for (const a of [-1, 1]) for (const b of [-1, 1]) soft(g, '#8a644b', a * .84, .72, b * .48, .075, 1.44, .075, .025);
  soft(g, '#a77b54', 0, .63, 0, 1.84, .14, 1.04, .035);
  for (let i = 0; i < 10; i++) {
    const stripe = soft(g, i % 2 ? '#f0dbaf' : color, (i - 4.5) * .189, 1.45, 0, .194, .06, 1.17, .02);
    stripe.rotation.x = .1;
    soft(g, i % 2 ? '#f0dbaf' : color, (i - 4.5) * .189, 1.34, .57, .194, .16, .055, .022);
  }
  if (snowy) soft(g, SNOW[1], 0, 1.52, -.12, 1.78, .10, .87, .072).rotation.x = .1;
  const goods = group(g, 0, .71, 0);
  crate(goods, -.52, 0, '#dc9865', .75);
  crate(goods, 0, .06, '#e5be65', .75);
  crate(goods, .51, -.02, '#809955', .75);
  crate(g, .91, .66, '#d4a451', .78);
}

export const ROOFS = { TILE, FIR, BLUE, MUSTARD, SNOW };
