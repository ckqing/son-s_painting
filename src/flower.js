import * as THREE from 'three';
import { place, softEllipsoid } from './sculpt.js';

const PAINT = {
  purple: {
    position: [-1.87, .056, 1.04],
    height: 1.19,
    lean: -.12,
    yaw: .24,
    phase: .2,
    petals: ['#af6abd', '#b779c4', '#a86cb6', '#b177bd', '#a967b4', '#bf83c9', '#b77cc5', '#a96bb4'],
    rim: '#e89a43',
    center: '#ffda58',
    dots: '#a665ad',
    leaves: [[.55, .153, 1.17, .405], [.46, .135, -1.05, .445]],
  },
  orange: {
    position: [-.54, .056, 1.42],
    height: 1.10,
    lean: .10,
    yaw: .31,
    phase: 2.6,
    petals: ['#f7aa4c', '#eda044', '#f4a34b', '#f2a650', '#e89a42', '#f9b257', '#f5a147', '#ef9a43'],
    rim: '#c95194',
    center: '#f1a6ca',
    dots: '#e68647',
    leaves: [[.46, .142, 1.08, .47], [.57, .154, -1.29, .41]],
  },
};

const PETAL_LENGTH = [.257, .234, .264, .225, .251, .236, .275, .242];
const PETAL_WIDTH = [.162, .162, .176, .155, .175, .175, .161, .167];
const FACIAL_DOTS = [
  [-.067, .085, .035], [.051, .088, .036], [-.106, -.016, .035],
  [.013, -.010, .033], [.113, -.017, .030], [-.027, -.086, .037],
];

function makeHead(root, clay, paint) {
  const head = new THREE.Group();
  root.add(head);
  paint.petals.forEach((color, index) => {
    const angle = Math.PI / 2 + index * Math.PI / 4 + .055 * Math.sin(index * 3.1 + paint.phase);
    const radius = .227 + .018 * Math.cos(index * 2.6);
    const material = clay(color, { bumpScale: .021 });
    const petal = place(head, softEllipsoid(PETAL_WIDTH[index], PETAL_LENGTH[index], .078, index + paint.phase),
      material, Math.cos(angle) * radius, Math.sin(angle) * radius, .009 * Math.cos(index * 2.4));
    petal.rotation.set(.10 * Math.sin(angle), .091 * Math.cos(angle), angle - Math.PI / 2);
  });
  place(head, softEllipsoid(.250, .236, .081, paint.phase + 1.7), clay(paint.rim), 0, 0, .066);
  place(head, softEllipsoid(.197, .189, .060, paint.phase + 1.7), clay(paint.center), 0, .001, .116);
  const dotMaterial = clay(paint.dots, { bumpScale: .013 });
  FACIAL_DOTS.forEach(([x, y, radius], i) => {
    const height = .116 + .060 * Math.sqrt(1 - (x / .198) ** 2 - (y / .189) ** 2);
    const dot = place(head, softEllipsoid(radius, radius * (.79 + .19 * (i % 2)), .014, 1.3 * i),
      dotMaterial, x + .007 * Math.sin(i + paint.phase), y, height);
    dot.rotation.z = i * .7;
  });
  return head;
}

function leafPoint(t, u, length, width, back = false) {
  const channel = Math.pow(Math.sin(Math.PI * t), .75);
  const curve = .045 * t * t + .035 * channel;
  const pillow = .036 * channel * Math.sqrt(Math.max(0, 1 - u * u));
  return new THREE.Vector3(
    width * u * channel * (1.12 - .26 * t) + .019 * t * t,
    length * t,
    curve + (back ? -pillow : pillow),
  );
}

function makeLeaf(root, clay, [length, width, angle, t], phase) {
  const leaf = new THREE.Group();
  root.add(leaf);
  const geometry = new THREE.SphereGeometry(1, 28, 16);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    const point = leafPoint((y + 1) / 2, ring > 0 ? position.getX(i) / ring : 0,
      length, width, position.getZ(i) < 0);
    position.setXYZ(i, point.x, point.y, point.z);
  }
  geometry.computeVertexNormals();
  place(leaf, geometry, clay('#4b935d'));

  const veinMaterial = clay('#82b674', { bumpMap: null });
  const vein = (points, radius) => {
    const elevated = points.map(([s, along]) => {
      const point = leafPoint(along, s, length, width);
      point.z += .002;
      return point;
    });
    const curve = new THREE.CatmullRomCurve3(elevated);
    const veinMesh = place(leaf, new THREE.TubeGeometry(curve, 9, radius, 5), veinMaterial);
    veinMesh.castShadow = false;
  };
  vein([[0, .08], [0, .38], [0, .71], [0, .94]], .010);
  for (const side of [-1, 1]) {
    for (const base of [.23, .44, .63]) {
      vein([[0, base], [.39 * side, base + .10], [.79 * side, base + .20]], .006);
    }
  }
  return { leaf, angle, t, phase };
}

function makeStem(root, clay) {
  const rows = 21;
  const sides = 10;
  const positions = new Float32Array((rows + 1) * (sides + 1) * 3);
  const uv = [];
  const indices = [];
  for (let row = 0; row <= rows; row++) {
    for (let side = 0; side <= sides; side++) {
      uv.push(side / sides, row / rows);
      if (row && side) {
        const lower = (row - 1) * (sides + 1) + side - 1;
        const upper = row * (sides + 1) + side - 1;
        indices.push(lower, upper, lower + 1, upper, upper + 1, lower + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  const stem = place(root, geometry, clay('#3d8656'));
  stem.frustumCulled = false;
  return { geometry, rows, sides };
}

function stemX(t, bendX) {
  return bendX * t * t + .066 * Math.sin(t * Math.PI * 2) * t;
}

function stemZ(t, bendZ) {
  return bendZ * t * t - .09 * Math.sin(Math.PI * t);
}

function drawStem(stem, height, bendX, bendZ) {
  const { geometry, rows, sides } = stem;
  const positions = geometry.attributes.position;
  for (let row = 0; row <= rows; row++) {
    const t = row / rows;
    const x = stemX(t, bendX);
    const z = stemZ(t, bendZ);
    const y = t * height;
    const radius = .045 - .016 * t;
    for (let side = 0; side <= sides; side++) {
      const angle = side / sides * Math.PI * 2;
      const dx = radius * Math.cos(angle);
      const dz = radius * Math.sin(angle);
      positions.setXYZ(row * (sides + 1) + side, x + dx, y - 1.5 * t * (bendX * dx + bendZ * dz), z + dz);
    }
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
}

export function createFlower(id, parent, clay) {
  const paint = PAINT[id];
  const root = new THREE.Group();
  root.position.set(...paint.position);
  parent.add(root);
  const head = makeHead(root, clay, paint);
  const stem = makeStem(root, clay);
  const leaves = paint.leaves.map((leaf, i) => makeLeaf(root, clay, leaf, i * 1.55 + paint.phase));
  const flex = new THREE.Vector2();
  const velocity = new THREE.Vector2();

  function update(dt, time, reducedMotion) {
    velocity.addScaledVector(flex, -44 * dt);
    velocity.multiplyScalar(Math.exp(-(reducedMotion ? 9 : 4.5) * dt));
    flex.addScaledVector(velocity, dt);

    const rest = reducedMotion ? 0 : Math.sin(time * 1.72 + paint.phase);
    const x = paint.lean + flex.x + .036 * rest;
    const z = flex.y + .013 * rest;
    const y = paint.height - .042 * flex.length();
    drawStem(stem, y, x, z);
    head.position.set(x, y, z + .037);
    head.rotation.set(-.21 + .47 * flex.y, paint.yaw + .09 * rest + .55 * flex.x, -.08 - .73 * flex.x);
    for (const { leaf, angle, t, phase } of leaves) {
      leaf.position.set(stemX(t, x), y * t, stemZ(t, z));
      const flutter = Math.sin(time * 8.7 + phase) * flex.length() * .32;
      leaf.rotation.set(-.16 + flutter + .18 * flex.y, paint.yaw, angle - .47 * flex.x);
    }
  }

  function kick(x, z, strength) {
    velocity.x += x * strength;
    velocity.y += z * strength;
    velocity.clampLength(0, 3.12);
  }

  update(0, 0, false);
  return { id, head, leaves: leaves.map(({ leaf }) => leaf), update, kick };
}
