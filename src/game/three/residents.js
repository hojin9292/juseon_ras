import * as T from 'three';
import { group, soft, rod, oval, between, tuft } from './models.js';

export const people = {
  grandma: { body: 'elder', outfit: '#99728f', trim: '#edbc8f', skin: '#ebaf83', hair: '#8f8a82', background: '#e7c6aa' },
  shopkeeper: { body: 'baker', outfit: '#c68e55', trim: '#efdfb1', skin: '#d5a281', hair: '#584338', background: '#e5c894' },
  student: { body: 'student', outfit: '#5d8a86', trim: '#e9bb79', skin: '#efbb92', hair: '#483b35', background: '#bbd2c3', size: .88 },
  rider: { body: 'rider', outfit: '#a05749', trim: '#ead0a2', skin: '#d79c75', hair: '#4b3a33', background: '#e4b7a1' },
  examinee: { body: 'examinee', outfit: '#617f9e', trim: '#e4c8a6', skin: '#e6ac87', hair: '#3e3531', background: '#c9d6df', size: .95 },
  wheelchair: { body: 'wheelchair', outfit: '#876d9d', trim: '#f0c287', skin: '#d1a47d', hair: '#69605a', background: '#d4c5d9' },
  parent: { body: 'parent', outfit: '#b97683', trim: '#efd398', skin: '#e2a884', hair: '#583c35', background: '#ecd0cd' },
  stroller: { body: 'stroller', outfit: '#708b52', trim: '#e5c68c', skin: '#d39a76', hair: '#513f39', background: '#d2d9b4' },
  driver: { body: 'driver', outfit: '#486f75', trim: '#e8b96d', skin: '#ca926f', hair: '#483a34', background: '#b5cccb' },
  me: { body: 'me', outfit: '#bb8162', trim: '#e5d1a1', skin: '#ebbc98', hair: '#614537', background: '#e9cfb4', size: .93 },
  neighbor: { body: 'neighbor', outfit: '#7b9660', trim: '#ecd295', skin: '#d19a76', hair: '#584135', background: '#ccd7b2' },
};

export function residentModel(parent, info) {
  const model = group(parent);
  const { body, outfit, trim, skin, hair } = info;
  const elder = body === 'elder';
  const pants = { elder: '#67516a', baker: '#9c6545', rider: '#504f59', student: '#445f65' }[body] ?? '#5f6457';
  const boots = body === 'rider' ? '#454b45' : '#80594b';

  for (const s of [-1, 1]) {
    rod(model, pants, s * .148, .27, 0, .107, .10, .35);
    soft(model, boots, s * .15, .105, .067, .231, .17, .33, .075);
    soft(model, '#d0a17a', s * .15, .042, .068, .228, .053, .317, .021);
  }

  const torso = group(model);
  if (elder) {
    rod(torso, outfit, 0, .58, 0, .224, .348, .49, 20).scale.z = .82;
    rod(torso, trim, 0, .79, 0, .235, .245, .088, 18).scale.z = .82;
    between(torso, '#f1d2ad', [-.135, .955, .177], [.031, .772, .25], .034);
    between(torso, '#f1d2ad', [.126, .955, .177], [.031, .772, .25], .034);
    soft(torso, '#d89994', .063, .774, .266, .20, .085, .06, .035).rotation.z = -.23;
  } else {
    soft(torso, outfit, 0, .70, 0, .53, .56, .40, .135);
    rod(torso, trim, 0, .96, 0, .15, .164, .087, 16);
    if (body === 'baker') {
      const apron = '#f2e3bb';
      soft(torso, apron, 0, .677, .206, .34, .44, .075, .04);
      soft(torso, '#e9ca9b', 0, .565, .259, .21, .15, .032, .026);
      for (const s of [-1, 1]) {
        between(torso, apron, [s * .144, .76, .223], [s * .177, .961, .097], .029);
        oval(torso, trim, s * .129, .81, .255, .031, .031, .018);
      }
    } else {
      soft(torso, trim, .035, .89, .211, .27, .095, .074, .03).rotation.z = -.13;
      soft(torso, trim, .141, .76, .225, .089, .208, .062, .028).rotation.z = -.24;
      for (const y of [.54, .68]) oval(torso, '#e5ba77', 0, y, .212, .027, .027, .021);
    }
  }

  const arms = [];
  for (const s of [-1, 1]) {
    const arm = group(model, s * .245, .875, 0);
    arm.rotation.z = s * .24;
    soft(arm, outfit, 0, -.148, 0, .19, .33, .198, .073);
    soft(arm, trim, 0, -.292, .008, .154, .079, .165, .036);
    oval(arm, skin, 0, -.354, .021, .077, .092, .077);
    arms.push(arm);
  }

  const head = group(model, 0, 1.30, 0);
  rod(model, skin, 0, .991, 0, .10, .106, .18);
  oval(head, hair, 0, .059, -.071, .343, .350, .293);
  oval(head, skin, 0, -.021, .032, .315, .305, .277);
  for (const s of [-1, 1]) {
    oval(head, skin, s * .302, -.026, .025, .078, .097, .065);
    oval(head, '#bd7868', s * .329, -.024, .072, .033, .049, .02);
    oval(head, '#d38b71', s * .192, -.101, .242, .071, .036, .019);
    if (elder || body === 'parent') oval(head, '#e6bc75', s * .322, -.106, .060, .032, .046, .03);
  }
  oval(head, skin, 0, -.051, .296, .065, .053, .054);
  const eyelids = [];
  for (const s of [-1, 1]) {
    const eye = oval(head, '#413835', s * .117, .016, .273, .033, .047, .028);
    oval(eye, '#fff1dd', -.158, .222, .755, .24, .20, .18);
    eyelids.push(eye);
    oval(head, hair, s * .123, .103, .268, .061, .019, .021).rotation.z = -s * .15;
  }
  for (const s of [-1, 1]) {
    const curve = between(head, '#a55f58', [0, -.143, .291], [s * .046, -.124, .278], .018);
    curve.castShadow = false;
  }
  if (elder) {
    for (const s of [-1, 1]) {
      oval(head, '#a0998c', s * .239, .165, .082, .129, .184, .188).rotation.z = s * .36;
      between(head, '#b5afa2', [s * .14, .204, .24], [s * .241, .11, .216], .022);
      const glasses = new T.Mesh(new T.TorusGeometry(.075, .011, 8, 22), new T.MeshStandardMaterial({ color: '#83604c' }));
      glasses.position.set(s * .116, .016, .299);
      head.add(glasses);
    }
    between(head, '#83604c', [-.043, .023, .307], [.043, .023, .307], .011);
    oval(head, '#9d9a8e', -.085, .346, -.131, .154, .133, .157);
  } else if (body === 'baker') {
    for (let i = 0; i < 6; i++) oval(head, '#f0dfb4', Math.cos(i * Math.PI / 3) * .166, .333, Math.sin(i * Math.PI / 3) * .15, .164, .118, .162);
    oval(head, '#f1e6c9', 0, .379, -.025, .23, .127, .215);
    rod(head, '#e0cda3', 0, .275, .011, .279, .274, .11, 24);
    oval(head, hair, -.227, .126, .148, .09, .123, .078).rotation.z = -.28;
  } else if (body === 'driver') {
    rod(head, '#456d69', 0, .278, 0, .248, .32, .16, 24);
    oval(head, '#588781', 0, .343, -.016, .242, .122, .246);
    rod(head, '#d6aa67', 0, .236, 0, .346, .368, .061, 24);
    oval(head, '#517f79', 0, .221, .236, .249, .039, .183);
    oval(head, '#805645', 0, -.247, .106, .143, .076, .09);
  } else if (body === 'neighbor') {
    oval(head, hair, -.168, .17, .161, .164, .127, .119).rotation.z = .46;
    oval(head, hair, .224, -.067, -.116, .155, .277, .12).rotation.z = .20;
    rod(head, '#cc9d5f', 0, .252, 0, .405, .417, .068, 32);
    oval(head, '#d7ac70', 0, .345, -.009, .273, .16, .252);
    rod(head, '#8e5c4a', 0, .286, -.006, .278, .282, .049, 24);
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 2 / 5;
      oval(head, '#f4dcb0', -.226 + Math.cos(angle) * .045, .323 + Math.sin(angle) * .043, .168, .032, .031, .027);
    }
    tuft(head, '#d89462', -.226, .323, .191, .028, .029, .024);
  }
  if (['student', 'examinee', 'me'].includes(body)) {
    const bag = body === 'student' ? '#e4b365' : body === 'examinee' ? '#6e5b77' : '#826053';
    soft(model, bag, 0, .66, -.235, .39, .43, .20, .07);
    for (const x of [-.16, .16]) between(model, bag, [x, .63, .223], [x, .98, .10], .027);
    if (body === 'examinee') {
      for (const x of [-.116, .116]) {
        const frame = new T.Mesh(new T.TorusGeometry(.064, .009, 8, 18), new T.MeshStandardMaterial({ color: '#514a48' }));
        frame.position.set(x, .017, .297);
        head.add(frame);
      }
      between(head, '#514a48', [-.05, .024, .302], [.05, .024, .302], .010);
      soft(model, '#ece2c4', -.34, .56, .17, .18, .20, .06, .02);
    }
  }
  if (body === 'rider') {
    oval(head, '#ae554a', 0, .196, -.035, .367, .255, .315);
    soft(head, '#d68565', 0, .209, .248, .48, .072, .172, .035);
    for (const x of [-.305, .305]) oval(head, '#774942', x, .066, -.023, .067, .166, .166);
    soft(model, '#d79f55', 0, .69, -.28, .40, .44, .30, .055);
    soft(model, '#f2c47e', 0, .85, -.28, .42, .13, .32, .04);
  }
  if (body === 'parent') {
    for (const x of [-.238, .233]) oval(head, hair, x, -.040, -.095, .14, .26, .18);
    const child = group(model, -.28, .77, .223);
    soft(child, '#d9ad69', 0, -.087, 0, .22, .29, .165, .065);
    oval(child, '#eab691', 0, .105, .027, .114, .117, .105);
    oval(child, '#775443', -.02, .18, -.011, .108, .060, .088);
    for (const x of [-.035, .035]) oval(child, '#483832', x, .107, .124, .012, .016, .01);
  }
  if (body === 'stroller') {
    const cart = group(model, .47, 0, .30);
    soft(cart, '#be8d6e', 0, .26, 0, .39, .21, .46, .065);
    oval(cart, '#e1b478', 0, .375, -.087, .206, .158, .16);
    for (const x of [-.19, .19]) for (const z of [-.16, .16]) {
      const wheel = rod(cart, '#514b44', x, .09, z, .079, .079, .052, 14);
      wheel.rotation.z = Math.PI / 2;
    }
    between(cart, '#615b50', [0, .30, -.17], [0, .56, -.34], .028);
    soft(cart, '#615b50', 0, .57, -.34, .26, .050, .053, .024);
  }
  if (body === 'wheelchair') {
    model.children.slice(0, 6).forEach((leg) => { leg.position.z += .19; });
    for (const part of [torso, head, ...arms]) part.position.y -= .16;
    soft(model, '#435e61', 0, .35, 0, .48, .10, .45, .045);
    soft(model, '#517174', 0, .55, -.222, .46, .47, .08, .030);
    for (const x of [-.29, .29]) {
      const wheel = rod(model, '#463f41', x, .257, 0, .243, .243, .071, 20);
      wheel.rotation.z = Math.PI / 2;
      const hub = rod(model, '#c7b18b', x, .257, 0, .15, .15, .08, 16);
      hub.rotation.z = Math.PI / 2;
      between(model, '#bcb59d', [x, .43, .28], [x, .132, .38], .030);
      const caster = rod(model, '#463f41', x, .087, .38, .072, .072, .05, 12);
      caster.rotation.z = Math.PI / 2;
    }
  }
  model.scale.setScalar(info.size ?? 1);
  return { model, head, arms, eyelids };
}

export function idle(actor, time, highlighted, index) {
  const t = time + index * 1.73;
  actor.model.position.y = Math.sin(t * 2.1) * .022 + .026;
  actor.head.rotation.z = Math.sin(t * 1.6) * .037;
  actor.head.rotation.y = Math.sin(t * .98) * .075;
  actor.arms[0].rotation.x = Math.sin(t * 1.8) * .12;
  actor.arms[1].rotation.z = highlighted ? .55 + Math.sin(t * 4.7) * .23 : .24 + Math.sin(t * 1.7) * .09;
  for (const eye of actor.eyelids) eye.scale.y = t % 4.25 > 4.09 ? .007 : .047;
}
