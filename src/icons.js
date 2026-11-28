const icons = {
  sprout: [
    'M12 20v-7c0-4.8 3.1-7.7 8.7-8-.3 5.3-3.4 8.4-8.7 8.4',
    'M12 15C6.6 15 3.8 12 3.4 7.3c5.4.1 8.6 2.7 8.6 7.7',
    'M7.8 20h8.4',
  ],
  map: [
    'M3.8 5.2l5.4-2.1 5.6 2.1 5.4-2.1v15.7l-5.4 2.1-5.6-2.1-5.4 2.1z',
    'M9.2 3.4v15.3M14.8 5.4v15.3',
  ],
  sun: [
    'M16.1 12a4.1 4.1 0 1 1-8.2 0 4.1 4.1 0 0 1 8.2 0Z',
    'M12 2v2.4m0 15.2V22M2 12h2.4m15.2 0H22M4.9 4.9l1.7 1.7m10.8 10.8 1.7 1.7m0-14.2-1.7 1.7M6.6 17.4l-1.7 1.7',
  ],
  pin: [
    'M19 9.8c0 4.8-7 10.6-7 10.6S5 14.6 5 9.8a7 7 0 0 1 14 0Z',
    'M14.2 9.6a2.2 2.2 0 1 1-4.4 0 2.2 2.2 0 0 1 4.4 0Z',
  ],
  reset: [
    'M4.2 10a8.1 8.1 0 1 1 1 6.3',
    'M4.2 4.1v6.2h6.2',
  ],
  expand: ['M9 4H4v5m11-5h5v5m0 6v5h-5M4 15v5h5'],
  collapse: ['M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4'],
  gesture: [
    'M9 15.1V5.5a1.45 1.45 0 0 1 2.9 0v5.1l1.3-.4a1.4 1.4 0 0 1 1.6 1l1.1-.2a1.4 1.4 0 0 1 1.5 1l1-.1a1.5 1.5 0 0 1 1.5 1.5v2a8.2 8.2 0 0 1-1 3.8l-.8 1.4h-7.4l-4.3-5.1a1.4 1.4 0 0 1 1.9-2l.7.6',
    'M3 8.1c.2-1.4.7-2.7 1.6-3.8M4 11l-1.1-2.6L1 10',
  ],
  wind: [
    'M2.8 8.5h12.1a2.5 2.5 0 1 0-2.5-2.5',
    'M2.8 12.5h16.1a2.4 2.4 0 1 1-2.4 2.4',
    'M4.8 16.5h6.6a2 2 0 1 1-2 2',
  ],
  flower: [
    'M12 8.2c-2.4-4.1 1.1-6.4 3.2-4.1.9.9.9 2 .7 3 1.7-1.2 4.5-.5 4.8 1.5.3 1.7-1.6 2.9-3 3.6 1.7.9 2.4 2.8 1.4 4.2-1.2 1.6-3.3.8-4.8-.3.1 2.1-1 4.1-2.8 3.9-1.8-.2-2.6-2.1-2.4-3.9-1.7 1.2-3.9 1.6-4.9.1-.9-1.4.3-3.3 2-4-1.6-.8-3.2-2.3-2.5-3.9.8-1.8 3-1.8 4.8-.4C7.9 5.5 9 3.7 10.4 4c1.1.2 1.7 1.2 1.6 4.2Z',
    'M14.4 12a2.4 2.4 0 1 1-4.8 0 2.4 2.4 0 0 1 4.8 0Z',
  ],
  orbit: [
    'M7.5 6.2c1.1-.4 2.4-.6 4.5-.6 4.9 0 8.9 2.3 8.9 5.2s-4 5.2-8.9 5.2c-1.4 0-2.6-.2-3.6-.4M5 7.6c-1.2.9-1.9 2-1.9 3.2 0 1.1.6 2.2 1.7 3',
    'M10 13.2 7.4 15.5l2.2 2.5',
  ],
  close: ['M6 6l12 12M18 6 6 18'],
  check: ['m5 12 4.5 4.5L19 7'],
};

const masks = new Map();

export function setIcon(element, name) {
  if (!masks.has(name)) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.scale(4, 4);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = name === 'sprout' ? 1.65 : 1.55;
    ctx.lineJoin = ctx.lineCap = 'round';
    for (const path of icons[name]) ctx.stroke(new Path2D(path));
    masks.set(name, `url("${canvas.toDataURL()}")`);
  }
  element.style.setProperty('--icon-mask', masks.get(name));
}

export function installIcons() {
  for (const element of document.querySelectorAll('[data-icon]')) {
    setIcon(element, element.dataset.icon);
  }
}
