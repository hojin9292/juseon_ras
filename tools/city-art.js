import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { canBuild, createCity } from '../src/game/city.ts';
import { makeCityScene, setCityLights } from '../src/game/three/cityScene.js';
import { bridgeSection, cityBuilding, riverProps } from '../src/game/three/cityAssets.js';
import { oval, pavilion, rod, soft, tuft } from '../src/game/three/models.js';
import { people, residentModel } from '../src/game/three/residents.js';

const list = document.querySelector('#renders');
function add(name, url) {
  const link = document.createElement('a');
  link.download = name;
  link.href = url;
  link.textContent = name;
  const li = document.createElement('li');
  li.append(link);
  list.append(li);
}

const portrait = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
portrait.setSize(256, 256, false);
portrait.outputColorSpace = T.SRGBColorSpace;
portrait.toneMapping = T.ACESFilmicToneMapping;
const studio = new T.Scene();
setCityLights(studio, false);
const lens = new T.PerspectiveCamera(32, 1, .1, 20);

for (const [id, person] of Object.entries(people)) {
  const { model } = residentModel(studio, person);
  const showAccessory = id === 'wheelchair' || id === 'stroller';
  lens.position.set(showAccessory ? 1.65 : .67, showAccessory ? 1.56 : 1.47, showAccessory ? 2.92 : 2.45);
  lens.lookAt(id === 'stroller' ? .20 : 0, showAccessory ? .77 : 1.18 * (person.size ?? 1), 0);
  studio.background = new T.Color(person.background);
  portrait.render(studio, lens);
  add(id + '.webp', portrait.domElement.toDataURL('image/webp', .92));
  studio.remove(model);
}

const guide = new T.Group();
oval(guide, '#edb64d', 0, .59, 0, .40, .48, .33);
oval(guide, '#f4c564', 0, .91, .068, .35, .338, .316);
for (const side of [-1, 1]) {
  const wing = oval(guide, '#d9a244', side*.33, .54, -.016, .126, .25, .136);
  wing.rotation.z = side*.30;
  oval(guide, '#dd8244', side*.16, .16, .12, .149, .069, .14);
  oval(guide, '#66523b', side*.110, .958, .354, .034, .045, .025);
  oval(guide, '#f6dd8e', side*.110-.009, .974, .371, .008, .010, .007);
  oval(guide, '#db9863', side*.19, .869, .319, .053, .030, .014);
}
oval(guide, '#df8d42', 0, .87, .381, .083, .041, .066);
oval(guide, '#e7ae47', 0, .911, .397, .092, .040, .068);
tuft(guide, '#edb24e', -.03, 1.245, .034, .081, .153, .075).rotation.z = -.31;
rod(guide, '#6e9080', 0, .703, .004, .329, .325, .071, 24).scale.z = .84;
soft(guide, '#82a394', .180, .665, .278, .13, .22, .058, .032).rotation.z = -.23;
studio.add(guide);
studio.background = null;
portrait.setClearColor(0x000000, 0);
lens.position.set(.48, .94, 2.40);
lens.lookAt(0, .71, 0);
portrait.render(studio, lens);
add('guide.webp', portrait.domElement.toDataURL('image/webp', .92));
studio.remove(guide);

const thumbnail = new T.OrthographicCamera(-1.32, 1.32, 1.32, -1.32, .1, 20);
for (const type of ['factory', 'power', 'water', 'sewage']) {
  const root = cityBuilding(studio, { x: 0, y: 0, type }, { width: 1, height: 1 }, []);
  const height = new T.Box3().setFromObject(root).max.y;
  thumbnail.position.set(3.1, 3.5 + height/2, 5.1);
  thumbnail.lookAt(0, height/2, 0);
  portrait.render(studio, thumbnail);
  add(type + '.webp', portrait.domElement.toDataURL('image/webp', .90));
  studio.remove(root);
}
portrait.dispose();

const city = createCity('heart');
const expanded = [
  [12,2,'apartment'], [14,1,'house'], [16,2,'shop'], [17,3,'park'], [19,1,'apartment'], [22,2,'house'],
  [12,3,'house'], [15,5,'green'], [17,5,'play'], [20,5,'park'], [22,5,'house'],
  [12,10,'shop'], [13,10,'green'], [15,10,'shop'], [19,10,'house'], [20,11,'park'], [22,10,'apartment'],
  [18,8,'green'], [20,8,'park'], [22,8,'green'], [10,2,'green'], [10,3,'house'],
].filter(([x,y]) => canBuild(city,x,y)).map(([x,y,type]) => ({ x, y, type, id: `hero-${x}-${y}` }));
const titleCity = { ...city, buildings: city.buildings.concat(expanded) };
const canvas = document.createElement('canvas');
const artwork = makeCityScene(canvas, () => {});
const intro = {
  allowed: null, cursor: null, hover: null, highlightId: null, reducedMotion: true,
  ending: false, time: 0, characters: [],
};
if (artwork) {
  artwork.render({ width: 1248, height: 832 }, titleCity, { angle: .22, zoom: 1.32 }, {
    ...intro, focus: { x: 15, y: 6 },
  });
  add('river-district.webp', canvas.toDataURL('image/webp', .91));

  const buildings = city.buildings.concat([
    { id: 'art-mural', x: 4, y: 5, type: 'mural', heart: true },
    { id: 'art-garden', x: 6, y: 5, type: 'green', heart: true },
    { id: 'art-shelter', x: 7, y: 3, type: 'shelter', heart: true },
  ]);
  artwork.render({ width: 768, height: 768 }, { ...city, buildings }, { angle: .38, zoom: 2.05 }, {
    ...intro, focus: { x: 3, y: 3 }, characters: [
      { id: 'grandma', tile: { x: 4, y: 5 } },
      { id: 'student', tile: { x: 6, y: 4 } },
      { id: 'parent', tile: { x: 7, y: 5 } },
    ],
  });
  add('heart-garden.webp', canvas.toDataURL('image/webp', .91));
}

const exporter = new GLTFExporter();
function turn(name, times, angles) {
  const rotation = new T.Quaternion();
  const euler = new T.Euler();
  const quaternions = angles.flatMap(([x, y, z]) => rotation.setFromEuler(euler.set(x, y, z)).toArray());
  return new T.QuaternionKeyframeTrack(name + '.quaternion', times, quaternions);
}

function characterAnimations(actor) {
  actor.model.name = 'Body';
  actor.head.name = 'Head';
  actor.arms[1].name = 'RightArm';
  const idle = [
    new T.VectorKeyframeTrack('Body.position', [0, 1, 2, 3, 4], [0, 0, 0, 0, .025, 0, 0, 0, 0, 0, .025, 0, 0, 0, 0]),
    turn('Head', [0, 1, 2.7, 4], [[0, 0, 0], [0, .07, .036], [0, -.045, -.026], [0, 0, 0]]),
  ];
  actor.eyelids.forEach((eye, index) => {
    eye.name = 'Eye' + index;
    const open = [eye.scale.x, eye.scale.y, eye.scale.z];
    const closed = [eye.scale.x, .007, eye.scale.z];
    idle.push(new T.VectorKeyframeTrack(eye.name + '.scale', [0, 3.54, 3.64, 3.74, 4], [...open, ...open, ...closed, ...open, ...open]));
  });
  const wave = turn('RightArm', [0, .25, .55, .8, 1.05, 1.4], [
    [0, 0, .24], [-.18, 0, 1.52], [-.2, 0, 1.13], [-.18, 0, 1.6], [-.2, 0, 1.13], [0, 0, .24],
  ]);
  return [new T.AnimationClip('Idle', 4, idle), new T.AnimationClip('Wave', 1.4, [wave])];
}

async function modelFile(name, root, animations = []) {
  const buffer = await exporter.parseAsync(root, { binary: true, animations });
  const blob = new Blob([buffer], { type: 'model/gltf-binary' });
  add(name + '.glb', URL.createObjectURL(blob));
}

for (const [id, profile] of Object.entries(people)) {
  const root = new T.Group();
  const actor = residentModel(root, profile);
  await modelFile(id, root, characterAnimations(actor));
}

const buildingTypes = [
  'house', 'apartment', 'shop', 'factory', 'power', 'water', 'sewage', 'park', 'stairs-park', 'dark-alley',
  'mural', 'green', 'shelter', 'light', 'ramp', 'play', 'board',
];
for (const type of buildingTypes) {
  const root = new T.Group();
  cityBuilding(root, { x: 0, y: 0, type }, { width: 1, height: 1 }, []);
  await modelFile(type, root);
}

await modelFile('guide', guide);

const bridge = new T.Group();
bridgeSection(bridge, 0, -1, 0, 2);
bridgeSection(bridge, 0, 1, 1, 2);
await modelFile('river-bridge', bridge);

const gazebo = new T.Group();
pavilion(gazebo, 0, 0);
await modelFile('riverside-gazebo', gazebo);

const water = new T.Group();
const { boat } = riverProps(water, city);
boat.position.set(0, 0, 0);
boat.rotation.set(0, 0, 0);
await modelFile('river-boat', boat);

artwork?.dispose();
