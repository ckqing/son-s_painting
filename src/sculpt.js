import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function randomFrom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

export function clayPalette() {
  const surface = document.createElement('canvas');
  surface.width = surface.height = 128;
  const context = surface.getContext('2d');
  const image = context.createImageData(128, 128);
  const random = randomFrom(157);
  for (let i = 0; i < image.data.length; i += 4) {
    const value = 130 + random() * 36 + (random() > .97 ? 38 : 0);
    image.data.set([value, value, value, 255], i);
  }
  context.putImageData(image, 0, 0);
  const bumpMap = new THREE.CanvasTexture(surface);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return (color, options = {}) => new THREE.MeshStandardMaterial({
    color,
    roughness: .86,
    bumpMap,
    bumpScale: .029,
    ...options,
  });
}

export function place(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function block(parent, material, size, position, roundness = .04) {
  return place(parent, new RoundedBoxGeometry(...size, 2, roundness), material, ...position);
}

export function extrude(parent, shape, material, depth, position, bevel = .012) {
  return place(parent, new THREE.ExtrudeGeometry(shape, {
    depth,
    curveSegments: 16,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
  }), material, ...position);
}

export function softEllipsoid(x, y, z, phase = 0) {
  const geometry = new THREE.SphereGeometry(1, 24, 14);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const px = position.getX(i);
    const py = position.getY(i);
    const pz = position.getZ(i);
    const angle = Math.atan2(py, px);
    const ripple = 1 + .06 * Math.cos(angle * 3 + phase) + .038 * Math.sin(angle * 5 + phase);
    position.setXYZ(i, px * x * ripple, py * y * ripple, pz * z + .018 * py * px * (x + y));
  }
  geometry.computeVertexNormals();
  return geometry;
}
