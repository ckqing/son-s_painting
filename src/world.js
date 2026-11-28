import * as THREE from 'three';
import { createFlower } from './flower.js';
import { createHouse } from './house.js';
import { createPlot } from './plot.js';
import { clayPalette, randomFrom } from './sculpt.js';

const FRONT = .55;
const ABOVE = .54;
const TARGET = new THREE.Vector3(0, .36, 0);
const { clamp, damp } = THREE.MathUtils;

function createBreeze(parent) {
  const textureCanvas = document.createElement('canvas');
  textureCanvas.width = textureCanvas.height = 32;
  const context = textureCanvas.getContext('2d');
  const fill = context.createRadialGradient(16, 16, 4, 16, 16, 15);
  fill.addColorStop(0, '#fff');
  fill.addColorStop(.46, '#ffffffdd');
  fill.addColorStop(1, '#ffffff00');
  context.fillStyle = fill;
  context.fillRect(0, 0, 32, 32);

  const count = 24;
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(new Float32Array(count * 3).fill(-100), 3);
  geometry.setAttribute('position', position.setUsage(THREE.DynamicDrawUsage));
  const material = new THREE.PointsMaterial({
    size: 4,
    color: '#fff5c7',
    map: new THREE.CanvasTexture(textureCanvas),
    transparent: true,
    opacity: .85,
    depthWrite: false,
    toneMapped: false,
  });
  const motes = new THREE.Points(geometry, material);
  motes.frustumCulled = false;
  parent.add(motes);
  const particles = Array.from({ length: count }, () => ({ age: 2 }));
  const random = randomFrom(117);
  const center = new THREE.Vector3();
  let next = 0;

  return {
    scatter(flower, x, z) {
      flower.head.getWorldPosition(center);
      for (let i = 0; i < 5; i++) {
        particles[next] = {
          age: random() * .15,
          x: center.x + x * .40 + (random() - .5) * .23,
          y: center.y + (random() - .35) * .56,
          z: center.z + .28 + (random() - .5) * .41,
          dx: x * (.39 + random() * .54),
          dz: z * (.39 + random() * .54),
          life: .54 + random() * .42,
        };
        next = (next + 1) % count;
      }
    },
    update(dt) {
      particles.forEach((p, i) => {
        p.age += dt;
        if (p.age > (p.life ?? 0)) {
          position.setXYZ(i, -100, -100, -100);
        } else {
          p.x += p.dx * dt;
          p.z += p.dz * dt;
          p.y += (.22 + Math.sin(p.age * 12) * .09) * dt;
          position.setXYZ(i, p.x, p.y, p.z);
        }
      });
      position.needsUpdate = true;
    },
  };
}

function addMorningLight(scene) {
  scene.add(new THREE.HemisphereLight('#ecf7ff', '#c4b795', 1.73));
  const sun = new THREE.DirectionalLight('#fff0d2', 2.35);
  sun.position.set(-3.8, 6.4, 5.0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -5.7;
  sun.shadow.camera.right = 5.7;
  sun.shadow.camera.top = 5.7;
  sun.shadow.camera.bottom = -5.7;
  sun.shadow.camera.near = .5;
  sun.shadow.camera.far = 19;
  sun.shadow.normalBias = .016;
  sun.shadow.bias = -.00016;
  sun.shadow.radius = 3;
  sun.shadow.intensity = .69;
  scene.add(sun);
  const sky = new THREE.DirectionalLight('#e0f5ff', .38);
  sky.position.set(5, 4, -4);
  scene.add(sky);
}

export function createGarden(canvas, onBreeze) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));

  const world = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 30);
  addMorningLight(world);
  const clay = clayPalette();
  createPlot(world, clay);
  const house = createHouse(world, clay);
  const flowers = ['purple', 'orange'].map((id) => createFlower(id, world, clay));
  const breeze = createBreeze(world);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let azimuth = FRONT;
  let elevation = ABOVE;
  let targetAzimuth = FRONT;
  let targetElevation = ABOVE;
  let changed = true;
  let visible = true;
  let movingUntil = 0;
  let lastTime = 0;
  let lastShadow = -Infinity;
  let previousPoint = null;
  let drag = null;
  const lastGust = new Map();

  function updateCamera() {
    const horizontal = 11 * Math.cos(elevation);
    camera.position.set(
      TARGET.x + horizontal * Math.sin(azimuth),
      TARGET.y + 11 * Math.sin(elevation),
      TARGET.z + horizontal * Math.cos(azimuth),
    );
    camera.lookAt(TARGET);
    camera.updateMatrixWorld();
  }

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const aspect = width / height;
    const vertical = Math.max(6.50, 8.07 / aspect);
    camera.left = -vertical * aspect / 2;
    camera.right = vertical * aspect / 2;
    camera.top = vertical / 2;
    camera.bottom = -vertical / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    changed = true;
  }

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    changed = true;
  }).observe(canvas);
  reducedMotion.addEventListener('change', () => { changed = true; });
  updateCamera();
  resize();

  function frame(time) {
    requestAnimationFrame(frame);
    const dt = lastTime ? Math.min(.055, (time - lastTime) / 1000) : 0;
    lastTime = time;
    const orbiting = Math.abs(azimuth - targetAzimuth) + Math.abs(elevation - targetElevation) > .0003;
    const moving = !reducedMotion.matches || time <= movingUntil;
    if (!visible || (!moving && !orbiting && !changed)) return;

    if (orbiting) {
      azimuth = reducedMotion.matches ? targetAzimuth : damp(azimuth, targetAzimuth, 14, dt);
      elevation = reducedMotion.matches ? targetElevation : damp(elevation, targetElevation, 14, dt);
      updateCamera();
    }
    for (const flower of flowers) flower.update(dt, time / 1000, reducedMotion.matches);
    house.updateSmoke(dt, reducedMotion.matches);
    breeze.update(dt);
    if (changed || (moving && time - lastShadow > 44)) {
      renderer.shadowMap.needsUpdate = true;
      lastShadow = time;
    }
    renderer.render(world, camera);
    changed = false;
  }

  const point = new THREE.Vector3();

  function pointTouches(center, radius, start, end, bounds) {
    center.project(camera);
    const x = (center.x + 1) * bounds.width / 2;
    const y = (1 - center.y) * bounds.height / 2;
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const t = dx || dy ? clamp(((x - start.x) * dx + (y - start.y) * dy) / (dx * dx + dy * dy), 0, 1) : 0;
    return Math.hypot(x - start.x - dx * t, y - start.y - dy * t) < radius;
  }

  function touchesFlower(flower, start, end, bounds, touch) {
    const unit = bounds.height / (camera.top - camera.bottom);
    const padding = touch ? 7 : 3;
    flower.head.getWorldPosition(point);
    if (pointTouches(point, .51 * unit + padding, start, end, bounds)) return true;
    flower.leaves[0].getWorldPosition(point);
    return pointTouches(point, .48 * unit + padding, start, end, bounds);
  }

  function sendWind(flower, x, z, strength) {
    const multiplier = reducedMotion.matches ? .63 : 1;
    flower.kick(x, z, strength * multiplier);
    if (!reducedMotion.matches) breeze.scatter(flower, x, z);
    movingUntil = performance.now() + 1950;
    onBreeze(flower.id);
  }

  function relativePoint(event, bounds) {
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    const bounds = canvas.getBoundingClientRect();
    const start = relativePoint(event, bounds);
    const overFlower = flowers.some((flower) => touchesFlower(flower, start, start, bounds, event.pointerType === 'touch'));
    drag = { id: event.pointerId, orbit: !overFlower };
    previousPoint = start;
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!event.isPrimary || (drag && event.pointerId !== drag.id)) return;
    const bounds = canvas.getBoundingClientRect();
    const end = relativePoint(event, bounds);
    const start = previousPoint ?? end;
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const distance = Math.hypot(dx, dy);
    const touch = event.pointerType === 'touch';
    const now = performance.now();
    previousPoint = end;
    const directlyOver = flowers.some((flower) => touchesFlower(flower, end, end, bounds, touch));
    canvas.classList.toggle('is-over-flower', !drag && directlyOver);
    if (distance < .8) return;

    const crossed = flowers.filter((flower) => touchesFlower(flower, start, end, bounds, touch));
    for (const flower of crossed) {
      if (now - (lastGust.get(flower.id) ?? -Infinity) < 105) continue;
      lastGust.set(flower.id, now);
      const horizontal = dx / distance;
      const depth = -.85 * dy / distance;
      const x = horizontal * Math.cos(azimuth) + depth * Math.sin(azimuth);
      const z = -horizontal * Math.sin(azimuth) + depth * Math.cos(azimuth);
      sendWind(flower, x, z, Math.min(.82 + distance * .034, 1.95));
    }
    if (drag?.orbit && !crossed.length) {
      targetAzimuth = clamp(targetAzimuth - dx * .006, -1.0, 1.47);
      targetElevation = clamp(targetElevation + dy * .004, .33, .82);
      canvas.classList.add('is-dragging');
      canvas.classList.remove('is-over-flower');
    }
  });

  function endDrag(event) {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    previousPoint = null;
    canvas.classList.remove('is-dragging');
  }

  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('lostpointercapture', endDrag);
  canvas.addEventListener('pointerleave', () => {
    if (!drag) previousPoint = null;
    canvas.classList.remove('is-over-flower');
  });

  requestAnimationFrame(frame);
  return {
    gust(id) {
      const bloom = id ? flowers.filter((flower) => flower.id === id) : flowers;
      for (const flower of bloom) {
        sendWind(flower, .86, -.39, flower.id === 'purple' ? 2.72 : 2.39);
      }
    },
    resetView() {
      targetAzimuth = FRONT;
      targetElevation = ABOVE;
    },
  };
}
