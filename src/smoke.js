import * as THREE from 'three';

const PUFF_COUNT = 3;
const PUFF_INTERVAL = .74;
const PUFF_LIFETIME = 1.95;
const CYCLE_DURATION = PUFF_INTERVAL * (PUFF_COUNT - 1) + PUFF_LIFETIME + .38;

function puffGeometry() {
  const geometry = new THREE.SphereGeometry(1, 24, 16);
  const lobes = [
    [-.66, .47, .56], [.58, .39, .71], [.05, .91, -.41],
    [.76, -.34, -.55], [-.68, -.46, -.57], [-.13, -.67, .73],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize());
  const position = geometry.attributes.position;
  const direction = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    direction.fromBufferAttribute(position, i);
    let radius = .77;
    for (const lobe of lobes) {
      radius += .28 * Math.exp(8 * (direction.dot(lobe) - 1));
    }
    position.setXYZ(i, direction.x * radius * 1.16, direction.y * radius, direction.z * radius);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function createChimneySmoke(opening) {
  const geometry = puffGeometry();
  const material = new THREE.MeshLambertMaterial({
    color: '#f6fbff',
    emissive: '#daeaf2',
    emissiveIntensity: .17,
    transparent: true,
    depthWrite: false,
  });
  const puffs = Array.from({ length: PUFF_COUNT }, () => {
    const puff = new THREE.Mesh(geometry, material.clone());
    puff.visible = false;
    opening.add(puff);
    return puff;
  });
  let elapsed = .26;

  return function updateSmoke(dt, reducedMotion) {
    if (!reducedMotion) elapsed = (elapsed + dt) % CYCLE_DURATION;
    const phase = reducedMotion ? 1.21 : elapsed;
    for (const [i, puff] of puffs.entries()) {
      const age = phase - i * PUFF_INTERVAL;
      puff.visible = age > 0 && age < PUFF_LIFETIME;
      if (!puff.visible) continue;

      const progress = age / PUFF_LIFETIME;
      const drift = 1.19 * progress ** 1.57;
      const lift = .055 + .68 * (1 - (1 - progress) ** 1.73);
      const curl = .062 * progress * Math.sin(i * 1.4 + progress * 5);
      const radius = .108 + .148 * progress ** .75;
      puff.position.set(drift, lift, -.20 * drift + curl);
      puff.rotation.set(.22 * progress, i * .84 + progress, -.22 * progress);
      puff.scale.set(radius, radius, radius);

      const appear = THREE.MathUtils.smoothstep(progress, 0, .11);
      const dissolve = 1 - THREE.MathUtils.smoothstep(progress, .45, 1);
      puff.material.opacity = .96 * appear * dissolve;
    }
  };
}
