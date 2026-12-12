import { compactRendering } from './render-quality.js?v=living-28';
import { paintArchitecture } from './architecture.js?v=living-28';
import { sizeCanvas } from './live-studio.js?v=living-28';

export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

const mix = (from, to, amount) => from + (to - from) * amount;
const smooth = (value) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

const ink = {
  paper: '#e8d9b9',
  fiber: '#f6e7c7',
  fold: '#9e7858',
  dark: '#3b2017',
  darkShadow: '#27110952',
  thread: '#9e281a',
  threadLight: '#c15032',
  rust: '#831d13',
};

export function loadPlate(name, format = 'png') {
  const image = new Image();
  image.src = new URL(`./art/${name}.${format}`, import.meta.url);
  return image.decode().then(() => image);
}

function cover(image, width, height, zoom = 1, dx = 0, dy = 0, focus = 0.5) {
  const scale = Math.max(width / image.width, height / image.height) * zoom;
  const w = Math.ceil(image.width * scale);
  const h = Math.ceil(image.height * scale);
  return [Math.round((width - w) * focus + dx), Math.round((height - h) / 2 + dy), w, h];
}

function seamAt(stage, u) {
  const drift = Math.sin(u * 14) * 0.018 + Math.sin(u * 33 + 0.9) * 0.006;
  const tooth = Math.sin(u * 418) * Math.cos(u * 101) * 0.0038;
  const height = stage.height;
  const roomForCopy = 1 - smooth((u - 0.3) / 0.29);
  const heightAtLeft = stage.portrait ? 0 : Math.max(0.135, stage.clearance / height - 0.51) * roomForCopy;
  return Math.round(height * ((stage.portrait ? 0.598 : 0.55) + heightAtLeft - 0.049 * u + drift + tooth));
}

export function gripAt(stage, { open, x }) {
  return {
    x: stage.width * x,
    y: clamp(seamAt(stage, x) + 10 + open * stage.travel, 18, stage.height - 24),
  };
}

export function createStage(canvas, images, width, height) {
  const context = sizeCanvas(canvas, width, height);
  const stage = {
    context,
    width,
    height,
    images,
    clearance: 0,
    portrait: width < height,
    travel: height * 0.285,
    face: images.face,
    step: compactRendering ? 3 : 2,
  };
  stage.steps = Math.ceil(stage.width / stage.step) + 1;
  stage.top = new Float32Array(stage.steps);
  stage.bottom = new Float32Array(stage.steps);
  return stage;
}

function trace(context, stage, edge, offset = 0) {
  context.beginPath();
  context.moveTo(0, edge[0] + offset);
  for (let i = 1; i < stage.steps; i += 1) {
    context.lineTo(Math.min(i * stage.step, stage.width), edge[i] + offset);
  }
}

function profile(stage, { open, x }) {
  const exit = smooth((open - 0.53) / 0.47);
  for (let i = 0; i < stage.steps; i += 1) {
    const u = Math.min((i * stage.step) / stage.width, 1);
    const baseline = seamAt(stage, u);
    const regionalPull = 0.64 + 0.36 * Math.exp(-(((u - x) / 0.27) ** 2));
    const bias = Math.sin(u * 8 - 1) * 0.032 * open;
    const gap = open * stage.height * regionalPull;
    stage.top[i] = Math.round(baseline - gap * (0.34 + bias) - exit * stage.height * 0.63);
    stage.bottom[i] = Math.round(baseline + gap * (0.45 - bias) + exit * stage.height * 0.6);
  }
}

function paintView(stage, id, rect, entry) {
  const { context, images, time } = stage;
  context.save();
  context.translate(rect[0], rect[1]);
  context.scale(rect[2] / 1440, rect[3] / 960);
  paintArchitecture(context, {
    id,
    image: images[id],
    assets: images,
    time,
    compact: compactRendering,
    overview: true,
    waterClock: time + entry * 0.55,
    entry,
    hover: 0,
    progress: 0,
  });
  context.restore();
}

function paintCover(stage, x, y, entry) {
  const { face, width, height, portrait, time } = stage;
  const rect = cover(
    face,
    width,
    height,
    1.035,
    x + Math.sin(time * 0.37) * width * 0.006,
    y + Math.sin(time * 0.41) * height * 0.004,
    portrait ? 0.73 : 0.26,
  );
  paintView(stage, 'face', rect, entry);
}

function coverPaper(stage, edge, top, open, x) {
  const { context, width, height } = stage;
  context.save();
  trace(context, stage, edge);
  context.lineTo(width, top ? 0 : height);
  context.lineTo(0, top ? 0 : height);
  context.closePath();
  context.clip();
  const shift = (top ? -0.2 : 0.17) * height * open;
  const side = (top ? -1 : 1) * width * (x - 0.5) * open * 0.053;
  paintCover(stage, side, shift, 1 - open);
  if (open > 0.08) {
    trace(context, stage, edge, top ? -5 : 5);
    context.strokeStyle = ink.darkShadow;
    context.lineWidth = Math.min(13, open * 16);
    context.stroke();
  }
  context.restore();
}

function fiberEdge(stage, edge, side, open) {
  const { context, width } = stage;
  trace(context, stage, edge, side * 1.5);
  context.strokeStyle = ink.darkShadow;
  context.lineWidth = 1 + open * 7;
  context.stroke();
  trace(context, stage, edge, side);
  context.strokeStyle = ink.fold;
  context.lineWidth = 2;
  context.stroke();
  trace(context, stage, edge);
  context.strokeStyle = ink.fiber;
  context.lineWidth = 0.9 + open * 1.35;
  context.stroke();
  if (open < 0.09) return;

  context.fillStyle = ink.paper;
  for (let x = 2; x < width; x += stage.step * 3) {
    const grain = 0.5 + Math.sin(x * 73.31) * 0.5;
    if (grain > 0.43 - open * 0.12) continue;
    context.fillRect(x, edge[Math.round(x / stage.step)] + grain * side * 5, 1 + Math.floor(grain * 4), 1);
  }
}

function fiberStitches(stage, state) {
  const { context, width, top, bottom, step, portrait } = stage;
  const threadGap = portrait ? 9 : 13;
  for (let x = 4; x < width - 8; x += threadGap) {
    const upper = top[Math.round(x / step)] - 3;
    const lower = bottom[Math.round((x + 6) / step)] + 3;
    context.fillStyle = ink.dark;
    context.fillRect(x, upper, 2, 2);
    context.fillRect(x + 6, lower, 2, 2);
    const pullsLoose = lower - upper > stage.height * (0.025 + Math.abs(x / width - state.x) * 0.08);
    context.beginPath();
    context.moveTo(x + 1, upper);
    if (pullsLoose) {
      const tail = Math.sin(x * 43.2);
      context.quadraticCurveTo(x + tail * 3, upper + 3, x + tail * 4, upper + 5);
      context.moveTo(x + 7, lower + 1);
      context.quadraticCurveTo(x + 11, lower - 3, x + 9, lower - 4);
    } else {
      context.quadraticCurveTo(x + 7, upper + 3, x + 7, lower + 1);
    }
    context.strokeStyle = ink.thread;
    context.lineWidth = 1.45;
    context.stroke();
  }
}

function looseThread(stage, state) {
  const { context, width, top, step } = stage;
  const grip = gripAt(stage, state);
  const release = smooth((state.open - 0.61) / 0.31);
  const anchorX = clamp(width * (state.x - state.open * 0.045), 0, width - 2);
  const anchorY = top[Math.round(anchorX / step)] - 1;
  const endX = mix(anchorX, grip.x - width * 0.11, release);
  const endY = mix(anchorY, grip.y - stage.height * 0.11, release);
  context.save();
  context.globalAlpha = 1 - smooth((state.open - 0.9) / 0.09);
  context.beginPath();
  context.moveTo(Math.round(endX), Math.round(endY));
  context.bezierCurveTo(
    endX + width * (0.022 + release * 0.035),
    endY + 11,
    grip.x - 9 - 16 * release,
    grip.y - 7 - 13 * release,
    grip.x,
    grip.y - 2,
  );
  context.strokeStyle = ink.dark;
  context.lineWidth = 3;
  context.stroke();
  context.strokeStyle = release > 0.45 ? ink.threadLight : ink.rust;
  context.lineWidth = 1.55;
  context.stroke();
  context.restore();
}

function fold(stage, state) {
  const { context, width, height, portrait, images } = stage;
  const leaves = [images.product, images.growth];
  const slant = (portrait ? height : width) * 0.027;
  const foldPosition = (portrait ? height : width) / 2;
  const seam = portrait
    ? [
        [0, foldPosition - slant],
        [width, foldPosition + slant],
      ]
    : [
        [foldPosition + slant, 0],
        [foldPosition - slant, height],
      ];
  const workAreas = portrait
    ? [
        [0, 0, width, Math.ceil(height * 0.55)],
        [0, Math.floor(height * 0.45), width, Math.ceil(height * 0.55)],
      ]
    : [
        [0, 0, Math.ceil(width * 0.55), height],
        [Math.floor(width * 0.45), 0, Math.ceil(width * 0.55), height],
      ];

  for (const [index, source] of leaves.entries()) {
    const [left, top, paneWidth, paneHeight] = workAreas[index];
    context.save();
    context.beginPath();
    context.moveTo(...seam[0]);
    context.lineTo(...seam[1]);
    if (portrait) {
      context.lineTo(width, index === 0 ? 0 : height);
      context.lineTo(0, index === 0 ? 0 : height);
    } else {
      context.lineTo(index === 0 ? 0 : width, height);
      context.lineTo(index === 0 ? 0 : width, 0);
    }
    context.closePath();
    context.clip();
    context.imageSmoothingEnabled = true;
    const drift =
      (state.x - 0.5) * paneWidth * (1 - state.open) * 0.05 +
      Math.sin(stage.time * 0.44 + index) * paneWidth * 0.006;
    const [x, y, w, h] = cover(
      source,
      paneWidth,
      paneHeight,
      1.06,
      drift,
      0,
      index === 0 ? (portrait ? 0.8 : 0.82) : 0.67,
    );
    paintView(
      stage,
      index === 0 ? 'product' : 'growth',
      [left + x, top + y, w, h],
      clamp((state.open - 0.28) / 0.72),
    );
    context.restore();
  }

  const shade = portrait
    ? context.createLinearGradient(0, foldPosition - 30, 0, foldPosition + 30)
    : context.createLinearGradient(foldPosition - 30, 0, foldPosition + 30, 0);
  shade.addColorStop(0, '#23150f00');
  shade.addColorStop(0.43, '#23150f41');
  shade.addColorStop(0.51, '#23150f7d');
  shade.addColorStop(1, '#23150f00');
  context.strokeStyle = shade;
  context.lineWidth = 38;
  context.beginPath();
  context.moveTo(...seam[0]);
  context.lineTo(...seam[1]);
  context.stroke();
  context.strokeStyle = '#ebc485';
  context.lineWidth = 1.5;
  context.stroke();
  context.strokeStyle = '#8f301c';
  context.lineWidth = 2.5;
  context.setLineDash([6, 7]);
  context.stroke();
  context.setLineDash([]);
}

export function draw(stage, state, time = 0) {
  stage.time = time;
  const { context } = stage;
  if (state.open > 0.012) fold(stage, state);
  else paintCover(stage, 0, 0, 1);

  if (state.open >= 0.97) return;
  profile(stage, state);
  if (state.open > 0.012) {
    coverPaper(stage, stage.top, true, state.open, state.x);
    coverPaper(stage, stage.bottom, false, state.open, state.x);
    fiberEdge(stage, stage.top, 1, state.open);
    fiberEdge(stage, stage.bottom, -1, state.open);
  } else {
    trace(context, stage, stage.top);
    context.strokeStyle = '#5331258c';
    context.lineWidth = 0.94;
    context.stroke();
  }
  fiberStitches(stage, state);
  looseThread(stage, state);
}
