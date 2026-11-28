import { installIcons, setIcon } from './icons.js';
import { createGarden } from './world.js';
import './style.css';

installIcons();

const stage = document.querySelector('#stage');
const canvas = document.querySelector('#scene');
const fullscreen = document.querySelector('#fullscreen');
const resetView = document.querySelector('#reset-view');
const gustButton = document.querySelector('#gust');
const flowerButtons = [...document.querySelectorAll('[data-flower]')];
const windStatus = document.querySelector('#wind-status');
const map = document.querySelector('#plot-map');
const hint = document.querySelector('#gesture-hint');
const sceneMessage = document.querySelector('#scene-message');
const windTimers = new Map();
let garden;

function showBreeze(flowerId) {
  const button = flowerButtons.find(({ dataset }) => dataset.flower === flowerId);
  button.classList.add('is-windy');
  stage.classList.add('is-windy');
  clearTimeout(windTimers.get(flowerId));
  windTimers.set(flowerId, setTimeout(() => {
    button.classList.remove('is-windy');
    windTimers.delete(flowerId);
    if (!windTimers.size) stage.classList.remove('is-windy');
  }, 760));
}

try {
  garden = createGarden(canvas, showBreeze);
} catch (error) {
  console.error('Unable to render the garden', error);
  stage.classList.add('has-static-scene');
  canvas.hidden = true;
  hint.hidden = true;
  sceneMessage.textContent = '此浏览器暂时无法开启 3D，正在展示花园的静态画面。';
  sceneMessage.hidden = false;
  for (const button of [resetView, gustButton, ...flowerButtons]) button.disabled = true;
}

gustButton.addEventListener('click', () => {
  garden?.gust();
  windStatus.textContent = '一阵风吹动了两朵小花。';
});
for (const button of flowerButtons) {
  button.addEventListener('click', () => {
    garden?.gust(button.dataset.flower);
    windStatus.textContent = button.dataset.flower === 'purple'
      ? '紫色小花在风里摇摆。'
      : '橙色小花在风里摇摆。';
  });
}
resetView.addEventListener('click', () => garden?.resetView());

function updateFullscreen() {
  const isExpanded = document.fullscreenElement === stage || stage.classList.contains('is-expanded');
  const label = isExpanded ? '退出全屏' : '全屏';
  fullscreen.setAttribute('aria-label', label);
  fullscreen.setAttribute('aria-pressed', String(isExpanded));
  fullscreen.title = label;
  setIcon(fullscreen.firstElementChild, isExpanded ? 'collapse' : 'expand');
}

function setExpanded(value) {
  stage.classList.toggle('is-expanded', value);
  document.body.classList.toggle('is-immersive', value);
  updateFullscreen();
}

fullscreen.addEventListener('click', async () => {
  if (document.fullscreenElement === stage) {
    await document.exitFullscreen();
  } else if (stage.classList.contains('is-expanded')) {
    setExpanded(false);
  } else {
    try {
      if (stage.requestFullscreen) await stage.requestFullscreen();
      else setExpanded(true);
    } catch {
      setExpanded(true);
    }
  }
});
document.addEventListener('fullscreenchange', updateFullscreen);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && stage.classList.contains('is-expanded')) setExpanded(false);
});

document.querySelector('#open-map').addEventListener('click', () => {
  map.returnValue = '';
  map.showModal();
});
map.addEventListener('close', () => {
  if (map.returnValue === 'A01') garden?.resetView();
});
