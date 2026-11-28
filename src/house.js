import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { block, extrude, place, randomFrom, softEllipsoid } from './sculpt.js';
import { createChimneySmoke } from './smoke.js';

export const HOUSE_X = .89;
export const HOUSE_Z = -.81;
export const DOOR_X = HOUSE_X - .49;
const WIDTH = 2.48;
const DEPTH = 2.16;
const RIDGE = 2.59;
const GABLE_BASE = 1.72;

function arch(width, height) {
  const radius = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-radius, 0);
  shape.lineTo(radius, 0);
  shape.lineTo(radius, height - radius);
  shape.absarc(0, height - radius, radius, 0, Math.PI, false);
  shape.lineTo(-radius, 0);
  return shape;
}

function disk(parent, material, radius, thickness, x, y, z) {
  const mesh = place(parent, new THREE.CylinderGeometry(radius, radius, thickness, 32), material, x, y, z);
  mesh.rotation.x = Math.PI / 2;
  return mesh;
}

function makeDoor(house, palette) {
  const { clay, trim, trimShade, glass, stone, mortar, brass } = palette;
  const z = DEPTH / 2;
  const x = -.49;
  const door = clay('#739a81');
  const groove = clay('#527b69');
  extrude(house, arch(.72, 1.29), trimShade, .06, [x, .105, z - .008]);
  extrude(house, arch(.676, 1.265), trim, .042, [x, .12, z + .042]);
  extrude(house, arch(.54, 1.17), door, .032, [x, .145, z + .069]);
  for (const u of [-.164, -.054, .054, .164]) {
    block(house, groove, [.012, .52, .012], [x + u, .438, z + .103], .005);
  }
  block(house, door, [.48, .071, .025], [x, .25, z + .114], .013);
  disk(house, trimShade, .155, .036, x, .963, z + .112);
  disk(house, trim, .138, .029, x, .963, z + .13);
  disk(house, glass, .107, .014, x, .963, z + .145);
  block(house, trim, [.019, .207, .014], [x, .963, z + .153], .006);
  block(house, trim, [.207, .018, .014], [x, .963, z + .154], .006);
  block(house, brass, [.041, .085, .022], [x + .178, .591, z + .127], .009);
  place(house, new THREE.SphereGeometry(.033, 16, 10), brass, x + .178, .601, z + .151);
  block(house, stone, [.70, .104, .27], [x, .118, z + .093], .035);
  block(house, mortar, [.79, .093, .25], [x + .015, .071, z + .247], .034);
}

function makeWindow(house, palette, x, y, z, angle, shutters) {
  const { clay, trim, trimShade, glass } = palette;
  const window = new THREE.Group();
  window.position.set(x, y, z);
  window.rotation.y = angle;
  house.add(window);

  block(window, trimShade, [.68, .69, .054], [0, 0, .014], .044);
  block(window, trim, [.623, .638, .074], [0, .008, .045], .039);
  block(window, glass, [.498, .509, .030], [0, .009, .086], .021);
  block(window, trim, [.031, .516, .027], [0, .008, .108], .009);
  block(window, trim, [.506, .030, .027], [0, .008, .109], .009);
  block(window, trim, [.725, .075, .139], [0, -.312, .081], .022);

  const reflection = new THREE.MeshBasicMaterial({
    color: '#e4f4e1',
    transparent: true,
    opacity: .37,
    depthWrite: false,
  });
  const glint = new THREE.Mesh(new THREE.PlaneGeometry(.028, .126), reflection);
  glint.position.set(-.148, .143, .103);
  glint.rotation.z = -.65;
  window.add(glint);
  const narrowGlint = glint.clone();
  narrowGlint.scale.x = .48;
  narrowGlint.position.x += .041;
  narrowGlint.position.y += .008;
  window.add(narrowGlint);

  if (shutters) {
    const paintedWood = clay('#86a88d');
    const slats = clay('#6a937a');
    for (const side of [-1, 1]) {
      const panel = new THREE.Group();
      panel.position.set(side * .429, .005, .048);
      panel.rotation.y = side * -.15;
      window.add(panel);
      block(panel, paintedWood, [.200, .603, .064], [0, 0, 0], .023);
      for (let i = 0; i < 4; i++) {
        block(panel, slats, [.141, .019, .016], [0, -.165 + i * .109, .033], .006);
      }
    }
  }
}

function makeRoof(house, palette) {
  const { clay } = palette;
  const roofWood = clay('#b16c44');
  const fascia = clay('#dba37a');
  const tileMaterial = clay('#fff7e3');
  const tileColors = ['#c87850', '#c76e47', '#d18a5e', '#be6944', '#d58c61', '#cb7b54', '#da9167'];
  const random = randomFrom(386);
  const run = WIDTH / 2 + .18;
  const slope = (RIDGE - GABLE_BASE) / (WIDTH / 2);
  const angle = Math.atan(slope);
  const length = run / Math.cos(angle);
  const roofDepth = DEPTH + .38;
  const rows = 6;
  const columns = 10;
  const pitch = length / rows;
  const spacing = roofDepth / columns;

  const tile = new RoundedBoxGeometry(pitch + .048, .068, spacing - .008, 2, .026);
  const vertices = tile.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const u = (vertices.getZ(i) / (spacing / 2));
    vertices.setY(i, vertices.getY(i) + (1 - u * u) * .027);
  }
  tile.computeVertexNormals();
  const transform = new THREE.Object3D();
  const color = new THREE.Color();
  for (const side of [-1, 1]) {
    const roof = new THREE.Group();
    roof.position.set(side * run / 2, RIDGE - run * slope / 2 + .025, 0);
    roof.rotation.z = -side * angle;
    house.add(roof);
    block(roof, roofWood, [length + .019, .102, roofDepth + .012], [0, -.025, 0], .025);
    for (const front of [-1, 1]) {
      block(roof, fascia, [length + .04, .082, .067], [0, -.021, front * (roofDepth / 2 + .015)], .019);
    }
    block(roof, fascia, [.07, .085, roofDepth + .005], [side * length / 2, -.025, 0], .018);

    const tiles = new THREE.InstancedMesh(tile, tileMaterial, rows * columns);
    tiles.castShadow = tiles.receiveShadow = true;
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const tileIndex = row * columns + column;
        const stagger = (row % 2 === 0 ? 1 : -1) * .022;
        const taper = Math.sin((column / (columns - 1)) * Math.PI);
        transform.position.set(
          side * ((row + .47) * pitch - length / 2) + (random() - .5) * .015,
          .06 + random() * .007,
          (column + .5) * spacing - roofDepth / 2 + stagger * taper,
        );
        transform.rotation.set(0, (random() - .5) * .028, side * .084);
        transform.scale.set(1, 1, .96 + random() * .06);
        transform.updateMatrix();
        tiles.setMatrixAt(tileIndex, transform.matrix);
        tiles.setColorAt(tileIndex, color.set(tileColors[Math.floor(random() * tileColors.length)]));
      }
    }
    roof.add(tiles);
  }

  const caps = tileColors.slice(1, 6).map((color) => clay(color));
  for (let i = 0; i < 10; i++) {
    const cap = place(house, new THREE.CylinderGeometry(.091, .097, spacing + .012, 20),
      caps[i % caps.length], 0, RIDGE + .09, (i + .5) * spacing - roofDepth / 2);
    cap.rotation.x = Math.PI / 2;
  }
}

function makeChimney(house, palette) {
  const { clay, wall, trim, trimShade } = palette;
  const x = .759;
  const z = -.54;
  block(house, wall, [.37, .78, .337], [x, 2.493, z], .037);
  block(house, trimShade, [.39, .064, .35], [x, 2.807, z], .016);
  block(house, trim, [.46, .138, .411], [x, 2.881, z], .04);
  const opening = block(house, clay('#624f3b'), [.244, .035, .197], [x, 2.952, z], .024);
  for (const [offsetX, offsetY, length] of [[-.069, 2.56, .14], [.077, 2.70, .121], [.092, 2.411, .071]]) {
    block(house, trimShade, [length, .014, .014], [x + offsetX, offsetY, z + .168], .006);
  }
  return createChimneySmoke(opening);
}

function makeWindowBox(house, clay) {
  const planter = new THREE.Group();
  planter.position.set(WIDTH / 2 + .11, .625, .24);
  planter.rotation.y = Math.PI / 2;
  house.add(planter);
  block(planter, clay('#ac805b'), [.715, .168, .233], [0, 0, 0], .032);
  block(planter, clay('#c9996b'), [.737, .054, .248], [0, .07, .005], .022);
  block(planter, clay('#6e5c3c'), [.62, .026, .159], [0, .097, .004], .01);
  const foliage = [clay('#76a262'), clay('#9db771')];
  for (let i = 0; i < 9; i++) {
    const leaf = place(planter, softEllipsoid(.057, .092, .036, i), foliage[i % 2],
      (i - 4) * .063, .14 + Math.sin(i * 1.4) * .026, Math.sin(i * 2.1) * .043);
    leaf.rotation.z = -.38 + .72 * Math.sin(i * 1.1);
  }
}

export function createHouse(parent, clay) {
  const house = new THREE.Group();
  house.position.set(HOUSE_X, .036, HOUSE_Z);
  parent.add(house);
  const palette = {
    clay,
    wall: clay('#fff3df', { bumpScale: .028 }),
    trim: clay('#fff1d4'),
    trimShade: clay('#cbad81'),
    glass: clay('#416e70', { bumpScale: 0, roughness: .32 }),
    stone: clay('#c9bd99'),
    mortar: clay('#d7c9a9'),
    brass: clay('#ddaf61', { roughness: .45, metalness: .16 }),
  };

  const facade = new THREE.Shape();
  facade.moveTo(-WIDTH / 2, .066);
  facade.lineTo(WIDTH / 2, .066);
  facade.lineTo(WIDTH / 2, GABLE_BASE);
  facade.lineTo(0, RIDGE);
  facade.lineTo(-WIDTH / 2, GABLE_BASE);
  facade.closePath();
  block(house, palette.trimShade, [WIDTH + .061, .146, DEPTH + .057], [0, .083, 0], .042);
  extrude(house, facade, palette.wall, DEPTH - .04, [0, 0, -DEPTH / 2 + .02], .02);
  makeRoof(house, palette);
  makeDoor(house, palette);
  makeWindow(house, palette, .555, .95, DEPTH / 2, 0, false);
  makeWindow(house, palette, WIDTH / 2, 1.023, .24, Math.PI / 2, true);
  makeWindowBox(house, clay);
  const updateSmoke = makeChimney(house, palette);

  const front = DEPTH / 2;
  disk(house, palette.trimShade, .151, .035, .025, 1.99, front + .009);
  disk(house, palette.trim, .129, .025, .025, 1.99, front + .022);
  disk(house, palette.glass, .100, .023, .025, 1.99, front + .034);
  block(house, palette.trim, [.022, .194, .012], [.025, 1.99, front + .05], .005);
  block(house, palette.trim, [.195, .020, .012], [.025, 1.99, front + .051], .005);
  return { updateSmoke };
}
