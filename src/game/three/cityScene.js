import * as T from 'three';
import { TILE, bake, center, cityBuilding, disposeBaked, riverProps, terrain, themeOf } from './cityAssets.js';
import { paint } from './models.js';
import { idle, people, residentModel } from './residents.js';

const reducedSystemMotion = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;

function isLowPowerDevice() {
  if (typeof window === 'undefined') return false;
  const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const cores = typeof navigator !== 'undefined' && typeof navigator.hardwareConcurrency === 'number'
    ? navigator.hardwareConcurrency
    : 8;
  const mem = typeof navigator !== 'undefined' && 'deviceMemory' in navigator
    ? Number((navigator).deviceMemory)
    : 8;
  return coarse || cores <= 4 || (Number.isFinite(mem) && mem > 0 && mem <= 4);
}
const cursorGeometry = new T.BufferGeometry().setFromPoints([
  new T.Vector3(-.91, 0, -.91), new T.Vector3(.91, 0, -.91),
  new T.Vector3(.91, 0, .91), new T.Vector3(-.91, 0, .91),
]);
const tileOverlay = new T.PlaneGeometry(1.80, 1.80).rotateX(-Math.PI / 2);

/** 놓을 수 있는 칸 표시: 금빛 바탕 + 굵은 테두리 + 가운데 반짝이 (밝은 잔디 위에서도 또렷하게) */
function sparkleTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d');
  if (!g) return null;
  g.fillStyle = 'rgba(255, 196, 40, .55)';
  g.fillRect(8, 8, size - 16, size - 16);
  g.lineWidth = 12;
  g.strokeStyle = '#ffffff';
  g.strokeRect(14, 14, size - 28, size - 28);
  g.lineWidth = 5;
  g.strokeStyle = '#e08a00';
  g.strokeRect(8, 8, size - 16, size - 16);
  const c = size / 2;
  g.fillStyle = '#ffffff';
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 26 : 8;
    const a = (Math.PI / 4) * i - Math.PI / 2;
    g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
  }
  g.closePath();
  g.fill();
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
const floorGeometry = new T.PlaneGeometry(250, 250).rotateX(-Math.PI / 2);
const point = new T.Vector3();
const rayPoint = new T.Vector3();

export function setCityLights(scene, shadows = true, shadowSize = 2048) {
  scene.add(new T.HemisphereLight('#fff4d6', '#728881', 2.0));
  const sun = new T.DirectionalLight('#ffe5c4', 2.35);
  sun.position.set(-14, 26, 13);
  if (shadows) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 25, bottom: -25, near: .5, far: 74 });
    sun.shadow.normalBias = .04;
    sun.shadow.bias = -.00032;
  }
  scene.add(sun);
  const fill = new T.DirectionalLight('#c5e2db', .80);
  fill.position.set(9, 11, -10);
  scene.add(fill);
}

export function makeCityScene(canvas, onContextLost, onContextRestored) {
  if (!canvas.getContext('webgl2', { antialias: true, alpha: false })) return null;
  const lowPower = isLowPowerDevice();
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: !lowPower || (window.devicePixelRatio || 1) < 2,
    powerPreference: lowPower ? 'default' : 'high-performance',
  });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const maxTex = renderer.capabilities?.maxTextureSize ?? 2048;
  const shadowSize = lowPower || maxTex < 2048 ? 1024 : 2048;
  const maxDpr = lowPower ? 1.4 : 1.7;

  const scene = new T.Scene();
  scene.background = new T.Color('#d8e1d1');
  setCityLights(scene, true, shadowSize);
  // 챕터마다 바닥색이 바뀌므로 공유 재질(paint) 대신 전용 재질을 쓴다
  const floor = new T.Mesh(floorGeometry, new T.MeshStandardMaterial({ color: '#cbd6bf', roughness: .83 }));
  floor.position.y = -.70;
  floor.receiveShadow = true;
  scene.add(floor);

  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 140);
  const aim = new T.Vector3();
  const caster = new T.Raycaster();
  const ndc = new T.Vector2();
  const groundPlane = new T.Plane(new T.Vector3(0, 1, 0), -.004);
  const gridMatrix = new T.Matrix4();
  const actors = new Map();
  const handles = new Map();
  const modelBounds = [];
  const roofs = new Map();
  let terrainModel, scenery, architecture, fill, currentCity, architectureData;
  let residentKey = '';
  let width = 1, height = 1, dpr = 0;
  let palette = [];
  let previousAllowed;
  let cameraReady = false;
  let lastStaticFrame = '';
  const invalidate = () => { lastStaticFrame = ''; };
  const reducedDevice = reducedSystemMotion();
  const cameraPose = { x: 0, z: 0, azimuth: .14, elevation: .83, zoom: 1 };
  const cursor = new T.LineLoop(cursorGeometry, new T.LineBasicMaterial({ color: '#fff5d9' }));
  const spotlight = new T.LineLoop(cursorGeometry, new T.LineBasicMaterial({ color: '#e9965c' }));
  scene.add(cursor, spotlight);

  function clearArchitecture() {
    if (!architecture) return;
    scene.remove(architecture);
    disposeBaked(architecture);
    for (const { texture, material } of palette) {
      texture.dispose();
      material.dispose();
    }
    palette = [];
    architecture = undefined;
  }

  function buildMap(city) {
    if (terrainModel) {
      terrainModel.dispose();
      scene.remove(terrainModel.root);
      if (scenery) scene.remove(scenery.boat, scenery.shore);
      fill.material.map?.dispose();
      fill.material.dispose();
      fill.dispose();
      scene.remove(fill);
    }
    terrainModel = terrain(city);
    scene.add(terrainModel.root);
    const theme = themeOf(city);
    scene.background = new T.Color(theme.sky);
    floor.material.color.set(theme.floor);
    scenery = riverProps(scene, city);
    fill = new T.InstancedMesh(tileOverlay, new T.MeshBasicMaterial({
      map: sparkleTexture(), color: '#ffffff', opacity: .9, transparent: true, depthWrite: false, side: T.DoubleSide,
    }), city.width * city.height);
    fill.count = 0;
    fill.renderOrder = 2;
    scene.add(fill);
    currentCity = city;
    previousAllowed = undefined;
    architectureData = undefined;
    invalidate();
  }

  function buildArchitecture(city) {
    clearArchitecture();
    handles.clear();
    roofs.clear();
    modelBounds.length = 0;
    const models = new T.Group();
    for (const spec of city.buildings) {
      const root = cityBuilding(models, spec, city, palette, invalidate);
      handles.set(spec.id, spec);
      const bounds = new T.Box3().setFromObject(root);
      if (!bounds.isEmpty() && bounds.max.y > .52) {
        modelBounds.push({ tile: { x: spec.x, y: spec.y }, bounds });
        roofs.set(spec.id, bounds.max.y);
      }
    }
    architecture = bake(models);
    scene.add(architecture);
    architectureData = city.buildings;
    invalidate();
    renderer.shadowMap.needsUpdate = true;
  }

  function reconcileActors(characters, city) {
    const key = characters.map(({ id, tile, active }) => `${id}:${tile.x},${tile.y},${active ? 1 : 0}`).join('|');
    if (key === residentKey) return;
    residentKey = key;
    invalidate();
    const ids = new Set();
    for (const { id, tile, active } of characters) {
      ids.add(id);
      let actor = actors.get(id);
      if (!actor) {
        const holder = new T.Group();
        const profile = people[id] ?? people.neighbor;
        actor = { ...residentModel(holder, profile), holder };
        holder.rotation.y = .13;
        const pedestal = new T.Mesh(new T.CircleGeometry(.44, 28), paint(profile.outfit));
        pedestal.rotation.x = -Math.PI / 2;
        pedestal.position.y = .014;
        holder.add(pedestal);
        actors.set(id, actor);
        scene.add(holder);
      }
      const [x, z] = center(tile, city);
      const bridge = city.tiles[tile.y * city.width + tile.x] === 'bridge';
      const height = bridge ? .34 : 0;
      actor.holder.position.set(x, height, z + (bridge ? 0 : .79));
      actor.active = active;
    }
    for (const [id, actor] of actors) {
      if (ids.has(id)) continue;
      scene.remove(actor.holder);
      actors.delete(id);
    }
    renderer.shadowMap.needsUpdate = true;
  }

  function render(size, city, view, options) {
    const nextDpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    if (width !== size.width || height !== size.height || dpr !== nextDpr) {
      width = size.width;
      height = size.height;
      dpr = nextDpr;
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
    }
    if (!currentCity || currentCity.tiles !== city.tiles || currentCity.width !== city.width || currentCity.height !== city.height) {
      buildMap(city);
      residentKey = null;
    }
    if (architectureData !== city.buildings) buildArchitecture(city);
    reconcileActors(options.characters, city);
    const reduced = options.reducedMotion || reducedDevice;
    const time = reduced ? 0 : options.time / 1000;
    const focus = options.focus ? center(options.focus, city) : [0, 0];
    const easing = !cameraReady || reduced || options.dragging ? 1 : .11;
    cameraReady = true;
    const target = {
      x: options.ending ? Math.cos(time * .24) * 1.3 : (view.center ? view.center.x * TILE : focus[0] * .71),
      z: options.ending ? Math.sin(time * .24) * .65 : (view.center ? view.center.y * TILE : focus[1] * .62),
      azimuth: .14 + view.angle + (options.ending ? Math.sin(time*.15)*.15 : 0),
      elevation: .83,
      zoom: view.zoom * (options.ending ? .92 : options.focus ? 1.48 : 1),
    };
    for (const key of Object.keys(cameraPose)) cameraPose[key] = T.MathUtils.lerp(cameraPose[key], target[key], easing);
    const { azimuth, elevation, zoom } = cameraPose;
    const c = Math.abs(Math.cos(azimuth));
    const s = Math.abs(Math.sin(azimuth));
    const aspect = width / Math.max(1, height);
    const spanX = (city.width*c + city.height*s) * TILE / 2;
    const spanZ = (city.width*s + city.height*c) * TILE / 2;
    const halfHeight = Math.max(spanX / aspect, spanZ * Math.sin(elevation) + 1.35) * 1.045;
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.zoom = zoom;
    aim.set(cameraPose.x, .54, cameraPose.z);
    const horizontal = Math.cos(elevation) * 47;
    camera.position.set(Math.sin(azimuth) * horizontal, Math.sin(elevation) * 47, Math.cos(azimuth) * horizontal).add(aim);
    camera.lookAt(aim);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    terrainModel.water.uniforms.time.value = time;
    if (scenery) {
      scenery.boat.position.y = -.17 + Math.sin(time*1.18)*.035;
      scenery.boat.rotation.z = Math.sin(time*1.43)*.038;
    }
    let i = 0;
    for (const actor of actors.values()) idle(actor, time, actor.active, i++);
    if (options.allowed !== previousAllowed) {
      let count = 0;
      for (const key of options.allowed ?? []) {
        const [x,y] = key.split(',').map(Number);
        const [wx,wz] = center({x,y}, city);
        fill.setMatrixAt(count++, gridMatrix.makeTranslation(wx, .029, wz));
      }
      fill.count = count;
      fill.instanceMatrix.needsUpdate = true;
      fill.computeBoundingSphere();
      previousAllowed = options.allowed;
      invalidate();
    }
    fill.material.opacity = reduced ? .92 : .78 + Math.sin(time*4)*.2;
    const tile = options.photo ? null : options.cursor ?? options.hover;
    cursor.visible = !!tile;
    if (tile) {
      const [x,z] = center(tile, city);
      cursor.position.set(x, city.tiles[tile.y * city.width + tile.x] === 'bridge' ? .46 : .043, z);
      cursor.material.color.set(options.cursor ? '#263f36' : options.allowed && !options.allowed.has(`${tile.x},${tile.y}`) ? '#a84d49' : '#fff8dc');
    }
    const highlight = !options.photo && options.highlightId && handles.get(options.highlightId);
    spotlight.visible = !!highlight;
    if (highlight) {
      const [x,z] = center(highlight, city);
      spotlight.position.set(x, .049, z);
      spotlight.scale.setScalar(reduced ? .97 : .93 + Math.sin(time * 4)*.055);
    }
    if (reduced) {
      const frame = [width, height, dpr, cameraPose.x, cameraPose.z, azimuth, zoom,
        tile?.x, tile?.y, Boolean(options.cursor), options.highlightId].join('|');
      if (!options.photo && frame === lastStaticFrame) return;
      lastStaticFrame = options.photo ? null : frame;
    } else {
      invalidate();
    }
    renderer.render(scene, camera);
  }

  function groundAt(x, y) {
    if (!currentCity || !cameraReady) return null;
    ndc.set(x / width * 2 - 1, 1 - y / height * 2);
    caster.setFromCamera(ndc, camera);
    return caster.ray.intersectPlane(groundPlane, point);
  }

  function panBy(dx, dy, previous) {
    const start = groundAt(0, 0);
    if (!start) return null;
    const { x, z } = start;
    const end = groundAt(dx, dy);
    if (!end) return null;
    const halfWidth = currentCity.width / 2;
    const halfHeight = currentCity.height / 2;
    return {
      x: T.MathUtils.clamp((previous?.x ?? cameraPose.x / TILE) + (x - end.x) / TILE, -halfWidth, halfWidth),
      y: T.MathUtils.clamp((previous?.y ?? cameraPose.z / TILE) + (z - end.z) / TILE, -halfHeight, halfHeight),
    };
  }

  function tileAt(x, y) {
    const ground = groundAt(x, y);
    if (!ground) return null;
    const { ray } = caster;
    let nearest = ray.origin.distanceToSquared(ground);
    let picked;
    for (const { tile, bounds } of modelBounds) {
      if (!ray.intersectBox(bounds, rayPoint)) continue;
      const length = ray.origin.distanceToSquared(rayPoint);
      if (length >= nearest) continue;
      nearest = length;
      picked = tile;
    }
    if (picked) return picked;
    const tx = Math.floor(ground.x / TILE + currentCity.width / 2);
    const ty = Math.floor(ground.z / TILE + currentCity.height / 2);
    return tx >= 0 && ty >= 0 && tx < currentCity.width && ty < currentCity.height ? {x: tx, y: ty} : null;
  }

  function project(tile, dx, dy, id, buildingId) {
    const actor = id ? actors.get(id) : undefined;
    if (actor) {
      point.copy(actor.holder.position);
      point.y += 1.94;
    } else {
      const [x,z] = center(tile, currentCity);
      point.set(x, buildingId ? (roofs.get(buildingId) ?? .34) + .22 : .34, z);
    }
    point.project(camera);
    return { x: (1 + point.x) * width / 2 + dx, y: (1 - point.y) * height / 2 + dy, visible: point.z <= 1 };
  }

  function contextLost(event) {
    event.preventDefault();
    onContextLost();
  }
  function contextRestored() {
    invalidate();
    renderer.shadowMap.needsUpdate = true;
    onContextRestored?.();
  }
  canvas.addEventListener('webglcontextlost', contextLost);
  canvas.addEventListener('webglcontextrestored', contextRestored);

  return { render, tileAt, panBy, project, dispose() {
    canvas.removeEventListener('webglcontextlost', contextLost);
    canvas.removeEventListener('webglcontextrestored', contextRestored);
    clearArchitecture();
    terrainModel?.dispose();
    fill?.material.map?.dispose();
    fill?.material.dispose();
    fill?.dispose();
    cursor.material.dispose();
    spotlight.material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  } };
}
