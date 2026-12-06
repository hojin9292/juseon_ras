import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, soft, oval, rod, between, group, paint, building, tree, shrub, bench, lantern, market, random, windowUnit, ROOFS } from './models.js';

export const TILE = 2;
const plane = new T.PlaneGeometry(TILE, TILE).rotateX(-Math.PI / 2);
const dummy = new T.Object3D();
/** 챕터 계절별 바닥색·나무 종류 */
export const THEMES = {
  spring: {
    grass: ['#a3ad78', '#a8b27b', '#9fa975', '#a5af7a'],
    sand: ['#d8c19b', '#dfc9a5', '#d6c09a'],
    road: ['#92988f', '#979b92', '#91968d'],
    fleck: '#aab083', trees: ['green', 'pink', 'pine', 'yellow'],
    sky: '#d8e1d1', floor: '#cbd6bf', base: '#8d8264',
  },
  autumn: {
    grass: ['#b8a96f', '#bfae73', '#b2a46c', '#bcab71'],
    sand: ['#d7bc8f', '#ddc396', '#d3b98b'],
    road: ['#93918a', '#98958d', '#918e87'],
    fleck: '#c49a5a', trees: ['yellow', 'yellow', 'pink', 'pine'],
    sky: '#e6dac1', floor: '#d9cbb1', base: '#8a7559',
  },
  summer: {
    grass: ['#95b06a', '#9ab56e', '#90ab66', '#97b26c'],
    sand: ['#e8d6aa', '#eddcb2', '#e4d1a3'],
    road: ['#8f968f', '#949a93', '#8e948c'],
    fleck: '#a7c27b', trees: ['green', 'pine', 'green', 'green'],
    sky: '#cfe3df', floor: '#c3d7cc', base: '#86795d',
  },
  winter: {
    grass: ['#e6e9e4', '#eceee9', '#e1e5df', '#e9ebe6'],
    sand: ['#c9c1b2', '#cfc7b8', '#c5bdae'],
    road: ['#868b89', '#8b908d', '#848987'],
    fleck: '#d1d7d2', trees: ['snowy', 'snowy', 'pine', 'snowy'],
    sky: '#e1e8e7', floor: '#d5dfdc', base: '#7f7a72',
  },
};
export const themeOf = (city) => THEMES[city.theme] ?? THEMES.spring;

export function center(tile, city) {
  return [(tile.x + .5 - city.width / 2) * TILE, (tile.y + .5 - city.height / 2) * TILE];
}

export function bake(parent) {
  parent.updateMatrixWorld(true);
  const batches = new Map();
  parent.traverse((object) => {
    if (!object.isMesh) return;
    const { material, castShadow, receiveShadow } = object;
    const key = [material.uuid, castShadow, receiveShadow].join();
    if (!batches.has(key)) batches.set(key, { material, castShadow, receiveShadow, geometries: [] });
    const geometry = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
    geometry.applyMatrix4(object.matrixWorld);
    batches.get(key).geometries.push(geometry);
  });
  const result = new T.Group();
  for (const { material, castShadow, receiveShadow, geometries } of batches.values()) {
    const mesh = new T.Mesh(mergeGeometries(geometries), material);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    result.add(mesh);
    for (const geometry of geometries) geometry.dispose();
  }
  return result;
}

export function disposeBaked(parent) {
  parent.traverse((mesh) => { if (mesh.isMesh) mesh.geometry.dispose(); });
}

function tileInstances(tiles, material, height) {
  const mesh = new T.InstancedMesh(plane, material, tiles.length);
  for (let i = 0; i < tiles.length; i++) {
    const [x, z, color] = tiles[i];
    dummy.position.set(x, height, z);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    if (color) mesh.setColorAt(i, new T.Color(color));
  }
  mesh.receiveShadow = true;
  return mesh;
}

function waterMaterial(tiles, coastal) {
  const nearShore = (tiles[0]?.[1] ?? 0) - TILE / 2;
  // 바닷가는 북쪽 모래사장에만 포말을 표시한다.
  const farShore = coastal ? null : (tiles.at(-1)?.[1] ?? 0) + TILE / 2;
  return new T.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      shore: { value: new T.Vector2(nearShore, farShore ?? 1e4) },
    },
    vertexShader: `
      varying vec2 site;
      void main() {
        vec4 local = vec4(position, 1.);
        #ifdef USE_INSTANCING
          local = instanceMatrix * local;
        #endif
        site = (modelMatrix * local).xz;
        gl_Position = projectionMatrix * modelViewMatrix * local;
      }
    `,
    fragmentShader: `
      uniform float time;
      uniform vec2 shore;
      varying vec2 site;
      float hash(vec2 x) { return fract(sin(dot(x,vec2(27.17,47.55)))*33791.39); }
      float noise(vec2 x) {
        vec2 i=floor(x), f=fract(x);
        f=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
      }
      void main() {
        float x=site.x, z=site.y;
        float flow=noise(site*vec2(.65,2.3)-vec2(time*.14,0.));
        float wave=sin(z*16.+x*.77+sin(x*.9)*1.08+time*.88);
        float glint=smoothstep(.85,.997,wave)*smoothstep(.45,.84,flow);
        float shoreDistance=min(z-shore.x,shore.y-z);
        float bank=(1.-smoothstep(.03,.29,shoreDistance+sin(x*2.1+time)*.055))*smoothstep(.30,.74,noise(site*2.7));
        vec3 base=mix(vec3(.055,.283,.277),vec3(.133,.427,.353),abs(sin(z*.69))*.55);
        base+=.065*flow;
        base=mix(base,vec3(.39,.70,.61),glint*.64+bank*.48);
        gl_FragColor=vec4(base,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export function bridgeSection(parent, x, z, index, total) {
  const g = group(parent, x, 0, z);
  const peak = (local) => .10 + Math.sin(Math.PI * (index + local) / total) * .27;
  for (let i = 0; i < 10; i++) {
    const f = (i + .5) / 10;
    const h = peak(f);
    const wood = ['#9d694d', '#b07b54', '#be8c60', '#a97450'][i % 4];
    soft(g, wood, 0, h, (f - .5) * TILE, 1.91, .14, .207, .027);
  }
  for (const side of [-1, 1]) {
    const x0 = side * .90;
    for (const f of [.02, .50, .98]) {
      soft(g, '#875945', x0, peak(f) + .23, (f - .5) * TILE, .13, .55, .13, .026);
      soft(g, '#cd9664', x0, peak(f) + .52, (f - .5) * TILE, .185, .091, .185, .03);
    }
    for (const [a,b] of [[.02,.50],[.50,.98]]) {
      between(g, '#af7555', [x0, peak(a) + .44, (a - .5) * TILE], [x0, peak(b) + .44, (b - .5) * TILE], .050);
    }
  }
}

export function terrain(city) {
  const root = new T.Group();
  const scenery = new T.Group();
  const rng = random(512);
  const surfaces = { ground: [], water: [] };
  const grassDetails = [];
  const { width, height, tiles } = city;
  const palette = themeOf(city);
  const { theme } = city;
  const at = (x, y) => x >= 0 && y >= 0 && x < width && y < height ? tiles[y * width + x] : null;
  const school = theme === 'autumn' ? city.buildings.filter(({ type }) => type === 'school') : [];
  const schoolGate = school.length ? school[Math.floor(school.length / 2)] : null;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const type = at(x, y);
      const [wx, wz] = center({x,y}, city);
      const neighbors = [at(x,y-1), at(x+1,y), at(x,y+1), at(x-1,y)];
      if (type === 'river' || type === 'bridge') {
        surfaces.water.push([wx, wz]);
        if (type === 'bridge') {
          let first = y;
          let end = y;
          while (at(x, first - 1) === 'bridge') first--;
          while (at(x, end + 1) === 'bridge') end++;
          bridgeSection(scenery, wx, wz, y - first, end - first + 1);
        }
        if (type === 'river' && theme === 'summer' && at(x, y - 1) === 'sand' && [8, 14, 16].includes(x)) {
          const boat = rowboat(scenery, wx, wz, x === 14 ? '#c98350' : '#528a87');
          boat.rotation.y = x === 14 ? .36 : -.57;
        }
        continue;
      }
      const colors = palette[type] || palette.grass;
      surfaces.ground.push([wx, wz, colors[Math.floor(rng() * colors.length)]]);
      if (type === 'road') {
        const vertical = neighbors[0] === 'road' || neighbors[0] === 'bridge' || neighbors[2] === 'road' || neighbors[2] === 'bridge';
        const horizontal = neighbors[1] === 'road' || neighbors[3] === 'road';
        if (schoolGate && x === schoolGate.x && y === schoolGate.y + 2 && horizontal && !vertical) {
          for (let stripe = -2; stripe <= 2; stripe++) {
            const line = box(scenery, '#f6edcf', wx, .014, wz + stripe*.30, .83, .018, .16);
            line.castShadow = false;
          }
        } else if (!(vertical && horizontal)) {
          const line = box(scenery, '#e6ddbd', wx, .012, wz, vertical ? .049 : .82, .021, vertical ? .82 : .049);
          line.castShadow = false;
        }
        for (const [side, dx, dz] of [[0,0,-1],[1,1,0],[2,0,1],[3,-1,0]]) {
          if (neighbors[side] === 'road' || neighbors[side] === 'bridge') continue;
          const edge = box(scenery, '#cdc0a6', wx + dx*.94, .014, wz + dz*.94, dx ? .085 : TILE, .042, dz ? .085 : TILE);
          edge.castShadow = false;
        }
      }
      if (type === 'sand') {
        for (const side of [-1, 1]) {
          if (at(x, y + side) !== 'river') continue;
          for (let i = 0; i < 3; i++) {
            const stone = soft(scenery, ['#ad9980','#b4a286','#bda687'][i], wx + (i-1)*.65, -.025, wz + side*.94, .55, .23, .40, .07);
            stone.rotation.y = rng() * .34 - .17;
          }
          if ((x + y) % 3 === 0) shrub(scenery, wx - .62, wz + side * .72, .36, true, x*20+y);
          if ((x + y) % 5 === 0) lantern(scenery, wx + .73, wz - side * .73, .83);
          if ((x + y) % 7 === 0) {
            const seat = group(scenery, wx, 0, wz + side*.65);
            seat.scale.setScalar(.57);
            bench(seat, 0, 0, side > 0 ? 0 : Math.PI);
          }
        }
      }
      const isEdge = x === 0 || x === width - 1 || y === 0 || y === height - 1;
      if (type === 'grass') {
        const speckSeed = random(x*691+y*127+23);
        for (let i = 0; i < 4; i++) {
          grassDetails.push([wx + (speckSeed()-.5)*1.78, wz + (speckSeed()-.5)*1.78, .035+speckSeed()*.07]);
        }
      }
      if (type === 'grass' && isEdge && (x * 7 + y * 3) % 4 === 0) {
        const stepX = x === 0 ? -.83 : x === width - 1 ? .83 : -.65;
        const stepZ = y === 0 ? -.78 : y === height - 1 ? .78 : -.66;
        tree(scenery, wx + stepX, wz + stepZ, .48 + rng()*.19, palette.trees[Math.floor(rng()*4)], x*23+y);
      }
    }
  }
  soft(scenery, palette.base, 0, -.412, 0, width*TILE + .07, .55, height*TILE + .07, .14);
  root.add(tileInstances(surfaces.ground, paint('#ffffff'), .003));
  const water = waterMaterial(surfaces.water, theme === 'summer');
  root.add(tileInstances(surfaces.water, water, -.129));
  root.add(bake(scenery));
  const flecks = new T.InstancedMesh(plane, paint(palette.fleck), grassDetails.length);
  for (const [index, [x,z,scale]] of grassDetails.entries()) {
    dummy.position.set(x, .007, z);
    dummy.scale.set(scale*1.3, 1, scale*.66);
    dummy.updateMatrix();
    flecks.setMatrixAt(index, dummy.matrix);
  }
  dummy.scale.setScalar(1);
  root.add(flecks);
  return { root, water, dispose: () => {
    water.dispose();
    disposeBaked(root.children[2]);
    root.children[0].dispose();
    root.children[1].dispose();
    flecks.dispose();
  } };
}

function tower(parent) {
  const w = 1.53, d = 1.38, h = 2.65;
  soft(parent, '#c3b89e', 0, .08, 0, 1.79, .16, 1.63, .06);
  soft(parent, '#c6c5b4', 0, h/2+.15, 0, w, h, d, .07);
  soft(parent, '#637f85', 0, h+.16, 0, 1.62, .19, 1.48, .04);
  soft(parent, '#718b8b', .32, h+.29, -.19, .49, .24, .53, .045);
  for (let floor = 0; floor < 4; floor++) {
    const y = .48 + floor*.57;
    const front = d/2 + .01;
    soft(parent, '#ddd4b8', 0, y-.18, front, w+.02, .07, .15, .015);
    for (const x of [-.47, 0, .47]) windowUnit(parent, x, y, front, .23, .25, '#8b938a');
    for (const side of [-1, 1]) {
      const wall = group(parent, side*(w/2+.01), 0, 0);
      wall.rotation.y = side*Math.PI/2;
      for (const x of [-.31, .31]) windowUnit(wall, x, y, .016, .23, .25, '#8b938a');
    }
  }
  soft(parent, '#596f72', 0, .34, d/2+.09, .29, .47, .078, .02);
}

function industrial(parent, type) {
  const steel = '#526064';
  soft(parent, '#a49f86', 0, .07, 0, 1.83, .14, 1.68, .055);

  if (type === 'factory') {
    soft(parent, '#b25e48', 0, .48, .10, 1.56, .74, 1.11, .042);
    for (const z of [-.21, .25, .54]) {
      soft(parent, '#795447', 0, .86, z, 1.64, .19, .40, .039).rotation.x = -.23;
    }
    for (const [x, height] of [[-.48, 1.74], [.33, 1.43]]) {
      rod(parent, '#995340', x, height/2, -.53, .105, .16, height, 16);
      for (const h of [height-.34, height-.14]) rod(parent, '#eee0bb', x, h, -.53, .114, .119, .076, 16);
      rod(parent, '#613f37', x, height, -.53, .135, .139, .077, 16);
    }
    soft(parent, '#5d6562', 0, .37, .686, .66, .46, .076, .035);
    for (const x of [-.50, .50]) windowUnit(parent, x, .56, .674, .21, .23, '#dec09b');
    return;
  }

  if (type === 'power') {
    soft(parent, '#c78336', -.30, .45, .22, .81, .65, .84, .061);
    soft(parent, '#efb24e', -.30, .82, .22, .88, .14, .91, .054);
    for (let i = 0; i < 4; i++) {
      soft(parent, '#785b3e', -.57+i*.17, .48, .65, .082, .43, .09, .017);
      rod(parent, '#a46c44', -.54+i*.16, .91, .14, .046, .053, .14);
    }
    const towerX = .50, towerZ = -.34;
    for (const side of [-1, 1]) {
      between(parent, steel, [towerX+side*.25,.14,towerZ], [towerX+side*.053,1.88,towerZ], .031);
      between(parent, steel, [towerX+side*.19,.65,towerZ], [towerX-side*.13,1.23,towerZ], .023);
      for (const [height, span] of [[1.27,.45],[1.64,.34]]) {
        between(parent, steel, [towerX,height,towerZ], [towerX+side*span,height,towerZ], .026);
        rod(parent, '#eac996', towerX+side*span, height-.074,towerZ,.036,.037,.14);
      }
    }
    return;
  }

  if (type === 'water') {
    soft(parent, '#a6c1c6', -.41, .33, -.29, .75, .36, .64, .05);
    for (const x of [-.50,-.32]) between(parent, '#497386', [x,.44,-.31], [x,1.48,-.31], .04);
    rod(parent, '#3485a1', -.41, 1.40, -.31, .37, .32, .45, 20);
    oval(parent, '#65aebd', -.41, 1.63, -.31, .371, .116, .371);
    rod(parent, '#d0e6de', -.41, 1.46, -.31, .375, .354, .075, 20);
    soft(parent, '#547a83', .26, .22, .35, 1.01, .22, .70, .055);
    for (const x of [-.035,.26,.555]) soft(parent, '#78c3cf', x, .345, .35, .231, .046, .52, .037);
    return;
  }

  soft(parent, '#748071', 0, .44, -.48, 1.28, .60, .49, .049);
  soft(parent, '#4c6958', 0, .78, -.48, 1.39, .13, .58, .051);
  for (const x of [-.43,.43]) {
    rod(parent, '#5d7b63', x, .26, .28, .374, .348, .29, 24);
    rod(parent, '#b8ba91', x, .413, .28, .376, .376, .086, 24);
    rod(parent, '#568578', x, .463, .28, .303, .303, .024, 24);
    between(parent, steel, [x-.32,.51,.28], [x+.32,.51,.28], .036);
    rod(parent, '#d4ae70', x, .53, .28, .078, .078, .082, 12);
  }
  between(parent, '#c18755', [-.72,.22,.68], [.72,.22,.68], .049);
  for (const x of [-.51,.51]) between(parent, '#c18755', [x,.22,.68], [x,.22,.52], .049);
}

function sculpture(parent, spec, tint) {
  const [a,b,c] = tint;
  switch (spec.type) {
    case 'mural': {
      soft(parent, '#b5a78d', 0, .13, .13, 1.78, .23, .41, .06);
      soft(parent, a, 0, .64, 0, 1.62, .97, .20, .042);
      soft(parent, b, 0, 1.14, 0, 1.72, .125, .28, .04);
      if (!spec.art?.texture) for (const [i,color] of tint.entries()) {
        oval(parent, color, (i - 1)*.45, .70, .108, .25, .26, .025);
      }
      return { y: .64, z: .107, w: 1.49, h: .84 };
    }
    case 'green':
      soft(parent, '#9caa75', 0, .042, 0, 1.62, .084, 1.49, .05);
      [[-.42,-.15],[.43,-.34],[.30,.45]].forEach(([x,z],i) => {
        const stem = group(parent, x, 0, z);
        tree(stem, 0, 0, .43 + i%2*.09, 'green', i+56);
        stem.traverse((mesh) => {
          if (mesh.isMesh && mesh.geometry.type === 'IcosahedronGeometry') mesh.material = paint(tint[i]);
        });
      });
      return { y: .50, z: .72, w: .67, h: .42 };
    case 'shelter': {
      const shelter = group(parent);
      shelter.scale.setScalar(.55);
      building(shelter, 0, 0, { w: 2.35, d: 1.8, h: 1.45, color: b, trim: c, tiles: tint });
      return { y: .56, z: .584, w: 1.08, h: .64 };
    }
    case 'light': {
      const height = spec.art?.variant === 'bright' ? 1.63 : .97;
      const lamp = group(parent, 0, 0, -.25);
      lantern(lamp, 0, 0, height);
      const bulb = new T.MeshStandardMaterial({ color: a, emissive: b, emissiveIntensity: .45 });
      oval(lamp, bulb, 0, height+.15, .09, .12, .13, .07);
      if (spec.art?.variant === 'angled') lamp.rotation.z = -.14;
      return { y: .42, z: .61, w: .72, h: .36 };
    }
    case 'ramp': {
      soft(parent, c, 0, .065, 0, 1.68, .13, 1.52, .04);
      const ramp = soft(parent, a, 0, .37, 0, 1.33, .13, 1.55, .045);
      ramp.rotation.x = .32;
      for (const x of [-.69, .69]) {
        for (const [z, y] of [[.71, .29],[-.71,.73]]) between(parent, b, [x,y-.27,z], [x,y+.21,z], .036);
        between(parent, b, [x,.51,.71], [x,.95,-.71], .039);
      }
      return { x: -.52, y: .80, z: .65, w: .64, h: .32 };
    }
    case 'play':
      soft(parent, a, 0, .055, 0, 1.70, .11, 1.58, .05);
      for (const s of [-1,1]) {
        between(parent, c, [s*.50,.06,-.55], [s*.50,1.22,-.22], .052);
        between(parent, c, [s*.50,.06,.28], [s*.50,1.22,-.22], .052);
        between(parent, '#878173', [s*.43,1.13,-.13], [s*.43,.60,-.13], .022);
      }
      between(parent, c, [-.54,1.22,-.22], [.54,1.22,-.22], .059);
      soft(parent, b, 0, .55, -.13, .89, .10, .29, .038);
      return { y: .31, z: .74, w: .76, h: .45 };
    case 'board':
      for (const x of [-.43,.43]) soft(parent, b, x, .49, 0, .13, .97, .16, .035);
      soft(parent, c, 0, .82, .055, 1.30, .70, .18, .045);
      soft(parent, a, 0, .82, .131, 1.12, .53, .064, .033);
      if (!spec.art?.texture) for (const y of [.72,.82,.92]) box(parent, b, 0, y, .17, .61, .025, .02);
      return { y: .82, z: .171, w: 1.06, h: .50 };
    case 'planter': {
      soft(parent, a, 0, .21, 0, 1.63, .36, 1.26, .06);
      soft(parent, '#6e5a45', 0, .39, 0, 1.49, .09, 1.11, .03);
      for (const x of [-.80, .80]) {
        soft(parent, a, x, .43, 0, .12, .12, 1.26, .035);
      }
      for (const z of [-.58, .58]) {
        soft(parent, a, 0, .43, z, 1.63, .12, .12, .035);
      }
      const randomize = random(spec.x * 53 + spec.y * 71);
      for (let i = 0; i < 9; i++) {
        const x = (i % 3 - 1) * .44 + (randomize() - .5) * .16;
        const z = (Math.floor(i / 3) - 1) * .30 + (randomize() - .5) * .13;
        const height = .13 + randomize() * .16;
        rod(parent, b, x, .45 + height / 2, z, .021, .026, height, 8);
        oval(parent, i % 2 ? c : '#efd5a0', x, .45 + height, z, .075, .049, .069);
      }
      return { y: .27, z: .642, w: .76, h: .23 };
    }
    case 'deck': {
      soft(parent, '#b1a08b', 0, .055, 0, 1.73, .11, 1.65, .05);
      for (let plank = -4; plank <= 4; plank++) {
        soft(parent, a, plank * .18, .19, 0, .174, .16, 1.59, .025);
      }
      for (const x of [-.74, 0, .74]) rod(parent, b, x, .50, -.71, .038, .048, .66, 8);
      soft(parent, b, 0, .80, -.71, 1.63, .085, .12, .025);
      const seat = group(parent, 0, .26, -.20);
      seat.scale.setScalar(.56);
      bench(seat, 0, 0, 0);
      soft(parent, c, .49, .39, .68, .48, .22, .12, .024);
      return { x: .49, y: .39, z: .745, w: .43, h: .18 };
    }
    default:
      return null;
  }
}

const defaultTints = {
  mural: ['#e5cfaa','#ac8c65','#ca856d'],
  green: ['#86a45f','#668c64','#a7b578'],
  shelter: ['#bc8463','#e5c299','#7b5c49'],
  light: ['#fff0b1','#edbc64','#788074'],
  ramp: ['#c4b6a0','#64928d','#a9a08a'],
  play: ['#d8af7f','#bf7662','#658775'],
  board: ['#e6d3aa','#846457','#9d7b64'],
  planter: ['#bd845f','#5b8361','#d98d95'],
  deck: ['#c18c60','#658477','#e8d6a9'],
};

function drawLandmark(root, type) {
  switch (type) {
    case 'camp-tent': {
      soft(root, '#b59164', 0, .06, 0, 1.47, .12, 1.52, .05);
      const tent = new T.Mesh(new T.CylinderGeometry(.79, .79, 1.32, 3), paint('#e4a255'));
      tent.rotation.x = Math.PI / 2;
      tent.position.y = .5;
      tent.castShadow = true;
      root.add(tent);
      const door = new T.Mesh(new T.CircleGeometry(.46, 3), paint('#845135'));
      door.position.set(0, .35, .664);
      root.add(door);
      for (const side of [-1, 1]) between(root, '#e5d4b8', [0, 1.18, .56], [side * .83, .09, .76], .021);
      return true;
    }
    case 'greenhouse': {
      soft(root, '#ccb997', 0, .08, 0, 1.75, .16, 1.50, .04);
      soft(root, '#8fc8b5', 0, .51, 0, 1.40, .78, 1.26, .06);
      oval(root, '#a5d1bf', 0, .85, 0, 1.41, .72, 1.30);
      for (const z of [-.53, 0, .53]) {
        between(root, '#e9dcba', [-.72, .48, z], [0, 1.23, z], .035);
        between(root, '#e9dcba', [0, 1.23, z], [.72, .48, z], .035);
      }
      soft(root, '#597b6b', 0, .37, .65, .38, .55, .07, .02);
      for (const x of [-.58, .58]) shrub(root, x, .67, .31, true, x < 0 ? 6 : 7);
      return true;
    }
    case 'train': {
      soft(root, '#504944', 0, .21, 0, 1.78, .21, .84, .03);
      soft(root, '#c96c39', 0, .67, 0, 1.75, .71, .91, .10);
      soft(root, '#ffe2a6', 0, .9, 0, 1.78, .25, .94, .09);
      soft(root, '#625152', 0, 1.05, 0, 1.83, .15, 1, .06);
      for (const x of [-.57, 0, .57]) windowUnit(root, x, .78, .48, .25, .27, '#604a40');
      for (const x of [-.60, .60]) oval(root, '#342f30', x, .23, .41, .26, .26, .18);
      return true;
    }
    case 'observatory': {
      rod(root, '#cdc0bd', 0, .44, 0, .72, .86, .88, 24);
      oval(root, '#656f9d', 0, .84, 0, 1.47, 1.19, 1.47);
      const scope = group(root, .16, 1.19, .12);
      scope.rotation.z = -Math.PI / 4;
      rod(scope, '#bfa567', 0, .26, 0, .16, .15, .68);
      rod(scope, '#dab277', 0, .61, 0, .22, .21, .11);
      rod(scope, '#35536a', 0, .68, 0, .16, .16, .04);
      soft(root, '#614f66', 0, .28, .775, .32, .51, .06, .025);
      for (const x of [-.46, .46]) windowUnit(root, x, .46, .65, .18, .23, '#937764');
      return true;
    }
    default:
      return false;
  }
}

export function cityBuilding(parent, buildingData, city, textures, onTextureReady) {
  const { x, y, type, art } = buildingData;
  const [wx, wz] = center({x,y}, city);
  const root = group(parent, wx, 0, wz);
  if (drawLandmark(root, type)) return root;
  if (type === 'school') {
    const shell = group(root);
    shell.scale.setScalar(.58);
    building(shell, 0, -.05, { w: 2.9, h: 2.25, color: '#efd9b7', trim: '#7c5a46', tiles: ROOFS.TILE, sign: buildingData.label ?? '학교' });
    if ((x+y)%2 === 0) tree(root, .66, .52, .42, themeOf(city).trees[0], x*7+y);
  } else if (type === 'market') {
    const stall = group(root, 0, 0, 0);
    stall.scale.setScalar(.82);
    market(stall, 0, 0, ['#bc5b45', '#4f8a7e', '#d99a3a'][(x+y)%3], 0, city.theme === 'winter');
  } else if (type === 'house' || type === 'shop') {
    const shell = group(root);
    shell.scale.setScalar(.53);
    building(shell, 0, -.09, type === 'shop'
      ? { w: 2.68, h: 1.72, color: '#edd1a0', trim: '#75644d', tiles: ROOFS.TILE, awning: '#78a08a', sign: buildingData.label ?? '강변 상점' }
      : { w: 2.45, h: 1.54, color: '#e4bc97', trim: '#7b5947', tiles: city.theme === 'winter' ? ROOFS.SNOW : [ROOFS.FIR, ROOFS.MUSTARD, ROOFS.TILE][(x+y)%3] });
    if ((x+y)%3 !== 1) shrub(root, -.69, .50, .32, true, x*9+y);
  } else if (type === 'apartment') {
    tower(root);
  } else if (type in { factory: 1, power: 1, water: 1, sewage: 1 }) {
    industrial(root, type);
  } else if (type === 'park' || type === 'stairs-park') {
    const palette = themeOf(city);
    soft(root, palette.grass[1], 0, .056, 0, 1.78, .11, 1.70, .05);
    tree(root, -.39, -.29, .66, palette.trees[(x+y)%4], x*13+y);
    if (type === 'stairs-park') for (let i = 0; i < 4; i++) {
      soft(root, '#c7b69c', 0, .08 + i*.044, .79-i*.18, 1.12, .123, .27, .024);
    } else {
      const seat = group(root, .30, 0, .43);
      seat.scale.setScalar(.48);
      bench(seat, 0, 0);
    }
    shrub(root, .54, -.48, .46, true, x*3+y);
  } else if (type === 'dark-alley') {
    soft(root, '#6f7166', 0, .05, 0, 1.76, .10, 1.67, .055);
    for (const x of [-.63,.61]) soft(root, '#77776c', x, .27, -.11, .23, .48, 1.29, .034);
    soft(root, '#888478', -.53, .21, .51, .35, .32, .37, .04);
  } else {
    const base = defaultTints[type];
    if (base) {
      const tint = base.map((color, index) => art?.tint?.[index % art.tint.length] || color);
      const surface = sculpture(root, buildingData, tint);
      if (surface && art?.texture) {
        const texture = new T.TextureLoader().load(art.texture, onTextureReady);
        texture.colorSpace = T.SRGBColorSpace;
        const material = new T.MeshStandardMaterial({ map: texture, roughness: .85 });
        textures.push({ texture, material });
        const x = surface.x ?? 0;
        const z = art.target === 'sign' && type === 'shelter' ? .596 : surface.z;
        if (['green', 'play', 'light', 'ramp'].includes(type)) {
          const steel = '#5a6352';
          for (const edge of [-1,1]) rod(root, steel, x + edge*surface.w*.37, surface.y/2, z-.053, .025, .026, surface.y);
          soft(root, steel, x, surface.y, z-.032, surface.w+.060, surface.h+.054, .063, .018);
        }
        const panel = box(root, material, x, surface.y, z, surface.w, surface.h, .007);
        panel.castShadow = false;
      }
    }
  }
  return root;
}

function rowboat(parent, x, z, hull) {
  const boat = group(parent, x, -.17, z);
  oval(boat, hull, 0, .08, 0, .34, .17, .79);
  oval(boat, '#ca9b6d', 0, .196, 0, .31, .079, .74);
  oval(boat, '#665448', 0, .22, 0, .25, .053, .64);
  for (const z of [-.38, .04, .38]) soft(boat, '#b98861', 0, .257, z, .48, .059, .13, .025);
  return boat;
}

export function riverProps(scene, city) {
  const row = city.tiles.indexOf('river');
  if (row < 0) return;
  const y = Math.floor(row / city.width);
  const x = Math.max(0, city.width - 4);
  const [wx,wz] = center({x,y}, city);
  const boat = rowboat(scene, wx, wz+.32, '#885b47');
  boat.rotation.y = Math.PI*.46;
  // 왼쪽 아래 모서리가 물이면(바닷가 지도) 강변 노점은 놓지 않는다
  const corner = city.tiles[(city.height - 1) * city.width];
  const shore = group(scene, -city.width+1.78, 0, city.height-1.32);
  shore.visible = corner !== 'river';
  shore.scale.setScalar(.56);
  market(shore, 0, 0, '#bc8262', .15);
  return { boat, shore };
}
