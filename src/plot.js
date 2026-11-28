import * as THREE from 'three';
import { DOOR_X, HOUSE_X, HOUSE_Z } from './house.js';
import { block, extrude, place, randomFrom, softEllipsoid } from './sculpt.js';

const RADIUS = 2.91;
const SIDES = 192;
const PATH = [
  [DOOR_X + .012, .72, .30, .174, -.12],
  [DOOR_X + .10, 1.075, .30, .172, .16],
  [DOOR_X + .26, 1.455, .282, .194, -.16],
  [DOOR_X + .39, 1.86, .305, .184, .23],
  [DOOR_X + .48, 2.293, .286, .199, -.13],
  [DOOR_X + .44, 2.70, .257, .173, .04],
];

function edge(theta, scale) {
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const radius = RADIUS * scale * (1 + .012 * Math.sin(5 * theta + .9) + .008 * Math.cos(9 * theta));
  return [
    radius * Math.sign(cos) * Math.pow(Math.abs(cos), .36),
    radius * Math.sign(sin) * Math.pow(Math.abs(sin), .36),
  ];
}

function landGeometry(rings, terrainColors, seed) {
  const pos = [];
  const uv = [];
  const colors = [];
  const indices = [];
  const random = randomFrom(seed);
  const color = new THREE.Color();
  const light = new THREE.Color(terrainColors[0]);
  const dark = new THREE.Color(terrainColors[1]);

  for (let row = 0; row < rings.length; row++) {
    const [height, scale, shade] = rings[row];
    for (let col = 0; col <= SIDES; col++) {
      const theta = (col % SIDES) / SIDES * Math.PI * 2;
      const [x, z] = edge(theta, scale);
      const wave = (.009 * Math.sin(x * 3.1 + z * 2.3) + .011 * Math.cos(z * 2.9 - x * 3.2)) * scale;
      const dapple = .06 * Math.sin(x * 1.9 + z * 2.06) + .07 * Math.cos(z * 2.8 - x * 1.2);
      color.copy(light).lerp(dark, THREE.MathUtils.clamp(shade + dapple + random() * .026, 0, 1));
      pos.push(x, height + wave, z);
      uv.push(x / 2.5 + col / SIDES * .1, z / 2.5 + height * .63);
      colors.push(color.r, color.g, color.b);
      if (row && col) {
        const lower = (row - 1) * (SIDES + 1) + col - 1;
        const upper = row * (SIDES + 1) + col - 1;
        indices.push(lower, upper, lower + 1, upper, upper + 1, lower + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function shadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, '#fff');
  gradient.addColorStop(.27, '#ffffffe2');
  gradient.addColorStop(.55, '#ffffff73');
  gradient.addColorStop(.81, '#ffffff14');
  gradient.addColorStop(1, '#ffffff00');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

function dropShadow(parent, texture, width, depth, opacity, x, y, z, color) {
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    color,
    transparent: true,
    depthWrite: false,
    opacity,
    toneMapped: false,
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(x, y, z);
  parent.add(shadow);
}

function makePath(parent, clay, texture) {
  const stoneColors = ['#ded1ac', '#cad0b8', '#dcc7a5', '#d4cbb3', '#c5c6ad', '#dac8a6'].map((color) => clay(color));
  const random = randomFrom(254);
  PATH.forEach(([x, z, width, depth, rotation], i) => {
    dropShadow(parent, texture, width * 2.7, depth * 2.9, .42, x + .018, .094, z + .012, '#414e31');
    const stone = place(parent, softEllipsoid(width, .071 + random() * .019, depth, i), stoneColors[i], x, .079, z);
    stone.rotation.y = rotation;
  });
}

function makeFence(parent, clay) {
  const fence = new THREE.Group();
  fence.position.set(2.52, .058, -.95);
  fence.rotation.y = Math.PI / 2;
  parent.add(fence);
  const cream = clay('#e6d4aa');
  const creamShade = clay('#cbb58a');
  const picket = new THREE.Shape();
  picket.moveTo(-.057, 0);
  picket.lineTo(.057, 0);
  picket.lineTo(.057, .43);
  picket.lineTo(.014, .498);
  picket.quadraticCurveTo(0, .518, -.015, .496);
  picket.lineTo(-.057, .43);
  picket.closePath();
  block(fence, creamShade, [2.60, .076, .058], [0, .163, -.036], .017);
  block(fence, creamShade, [2.60, .073, .056], [0, .341, -.036], .017);
  for (let i = 0; i < 11; i++) {
    const board = extrude(fence, picket, cream, .042, [(i - 5) * .25, 0, 0], .008);
    board.rotation.z = .026 * Math.sin(i * 2.1);
  }
}

function grassGeometry() {
  const pos = [
    -.025, 0, 0, .024, 0, .003,
    -.025, .074, .010, .019, .072, .013,
    -.017, .137, .036, .015, .134, .040,
    .007, .20, .092,
  ];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]);
  geometry.computeVertexNormals();
  return geometry;
}

function makeGrass(parent, clay) {
  const random = randomFrom(51796);
  const greens = ['#73974d', '#7fa34f', '#8bad59', '#9cb765', '#adc777'];
  const bladeMaterial = clay('#ffffff', {
    side: THREE.DoubleSide,
    bumpMap: null,
    emissive: '#6d863b',
    emissiveIntensity: .14,
  });
  const bladeMesh = new THREE.InstancedMesh(grassGeometry(), bladeMaterial, 350);
  bladeMesh.receiveShadow = true;
  const transform = new THREE.Object3D();
  const color = new THREE.Color();
  let index = 0;
  for (let patch = 0; patch < 140; patch++) {
    const [x, z] = patch < 46
      ? edge(random() * Math.PI * 2, .82 + random() * .105)
      : [(random() - .5) * 5.28, (random() - .5) * 5.26];
    const byHouse = Math.abs(x - HOUSE_X) < 1.35 && Math.abs(z - HOUSE_Z) < 1.20;
    const byPath = PATH.some(([px, pz]) => Math.abs(px - x) < .43 && Math.abs(pz - z) < .29);
    if (byHouse || byPath || index + 4 > bladeMesh.count) continue;
    const height = .43 + random() * .67;
    for (let i = 0; i < 4; i++) {
      transform.position.set(x + (random() - .5) * .132, .055, z + (random() - .5) * .121);
      transform.rotation.set(.18 * (random() - .5), random() * Math.PI * 2, (random() - .5) * .43);
      const size = height * (.70 + random() * .65);
      transform.scale.set(size, size, size);
      transform.updateMatrix();
      bladeMesh.setMatrixAt(index, transform.matrix);
      bladeMesh.setColorAt(index, color.set(greens[Math.floor(random() * greens.length)]));
      index++;
    }
  }
  bladeMesh.count = index;
  parent.add(bladeMesh);
}

function makeSoilStones(parent, clay) {
  const soilMaterial = clay('#ffffff');
  const colors = ['#d7a681', '#b88263', '#d8af8d', '#b88466', '#a77960', '#cf9c77'];
  const stones = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 1), soilMaterial, 100);
  const random = randomFrom(702);
  const transform = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < stones.count; i++) {
    const theta = random() * Math.PI * 2;
    const [x, z] = edge(theta, .984 + random() * .013);
    transform.position.set(x, -.29 - random() * .35, z);
    transform.rotation.set(random() * 2.3, random() * 2.3, random() * 2.3);
    const size = .026 + random() ** 2 * .061;
    transform.scale.set(size * 1.44, size * .65, size);
    transform.updateMatrix();
    stones.setMatrixAt(i, transform.matrix);
    stones.setColorAt(i, color.set(colors[Math.floor(random() * colors.length)]));
  }
  stones.receiveShadow = true;
  parent.add(stones);
}

function makePlaque(parent, clay) {
  const plaque = new THREE.Group();
  plaque.position.set(.87, -.425, 2.958);
  plaque.rotation.y = -.027;
  parent.add(plaque);
  block(plaque, clay('#ae7f5b'), [.63, .292, .061], [0, 0, 0], .066);
  block(plaque, clay('#ebcf9d'), [.581, .244, .036], [0, 0, .034], .051);
  const face = document.createElement('canvas');
  face.width = 256;
  face.height = 96;
  const context = face.getContext('2d');
  context.fillStyle = '#584b33';
  context.font = 'bold 66px Georgia, serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('A01', 128, 51);
  const map = new THREE.CanvasTexture(face);
  map.colorSpace = THREE.SRGBColorSpace;
  const inset = new THREE.Mesh(
    new THREE.PlaneGeometry(.45, .169),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  inset.position.z = .057;
  plaque.add(inset);
  const pins = clay('#ae8657');
  for (const side of [-1, 1]) {
    place(plaque, new THREE.SphereGeometry(.019, 12, 8), pins, side * .228, 0, .06);
  }
}

export function createPlot(parent, clay) {
  const shadow = shadowTexture();
  dropShadow(parent, shadow, 11.6, 9.4, .5, .46, -.98, -.19, '#4d6e6f');
  const soil = landGeometry([
    [-.813, .006, .94], [-.813, .83, .91], [-.808, .897, .9],
    [-.779, .948, .83], [-.704, .985, .69], [-.62, .996, .55],
    [-.50, .998, .49], [-.44, 1.001, .38], [-.352, 1.00, .41],
    [-.245, .998, .32], [-.154, .975, .32], [-.10, .929, .42], [-.10, .001, .47],
  ], ['#bc8c69', '#93634d'], 4535);
  place(parent, soil, clay('#fff', { vertexColors: true, bumpScale: .069 }));

  const grass = landGeometry([
    [-.229, .944, .91], [-.203, .98, .78], [-.168, 1.001, .65],
    [-.118, 1.009, .36], [-.054, 1.001, .24], [.011, .977, .18],
    [.063, .927, .13], [.068, .83, .30], [.068, .66, .29],
    [.068, .48, .21], [.069, .24, .31], [.069, .001, .24],
  ], ['#aac672', '#719645'], 7642);
  place(parent, grass, clay('#fff', { vertexColors: true, bumpScale: .054 }));
  dropShadow(parent, shadow, 3.9, 3.4, .49, HOUSE_X + .15, .094, HOUSE_Z + .11, '#435733');
  makeSoilStones(parent, clay);
  makeGrass(parent, clay);
  makePath(parent, clay, shadow);
  makeFence(parent, clay);
  makePlaque(parent, clay);
}
