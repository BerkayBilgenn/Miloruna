// Painted architecture coordinates. All motion runs on scene time, including
// the stream moving through the folds of the landing page.
const TAU = Math.PI * 2;
const { sin, cos } = Math;
const rand = (n) => 0.5 + 0.5 * sin(n * 7321.527 + 71 * cos(n * 43));
const mix = (a, b, t) => a + (b - a) * t;
const floorPool = new Path2D(
  'M319 610 L735 596 L734 685 L620 686 L567 704 L574 818 L410 828 L390 862 L319 864 Z',
);
const skyPool = new Path2D('M609 69 L731 41 L1375 9 L1207 88 L1114 160 L930 151 L802 121 Z');
const route = [
  [669, 960],
  [674, 731],
  [681, 713],
  [705, 705],
  [1122, 702],
  [1138, 699],
  [1142, 691],
  [1142, 655],
  [1139, 645],
  [1125, 639],
  [961, 611],
  [950, 607],
  [948, 596],
  [948, 550],
  [953, 543],
  [965, 542],
  [1242, 544],
  [1253, 541],
  [1256, 531],
  [1256, 316],
  [1260, 306],
  [1284, 308],
];
const lengths = [0];
for (let i = 1; i < route.length; i++) {
  lengths.push(lengths[i - 1] + Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]));
}

function glow(ctx, x, y, size, color, alpha, squash = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, squash);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = g;
  ctx.fillRect(-size, -size, 2 * size, 2 * size);
  ctx.restore();
}

function ripples(ctx, source, clip, x, y, width, height, t, polarity, step) {
  ctx.save();
  ctx.clip(clip);
  const s = source.width / 1440;
  for (let dy = 0; dy < height; dy += step) {
    const wave = sin(dy * 0.26 + t * 2) + 0.44 * cos(dy * 0.72 - t * 2.7);
    const dx = 2.5 * wave + 1.6 * sin(t + dy * 0.1);
    ctx.drawImage(
      source,
      x * s,
      (y + dy + polarity * wave) * s,
      width * s,
      (step + 0.12) * s,
      x + dx,
      y + dy,
      width,
      step + 0.22,
    );
  }
  ctx.restore();
}

// The stream narrows and accelerates as it rises. Keep the paths continuous
// across the top of the cistern so droplets meet the inverted pool.
function stream(t) {
  return 683 + 281 * t * t * (3 - 2 * t) - 32 * sin(t * TAU);
}

// Refract the architecture inside the falling column. At the outer edge its
// reflection reverses, just like an uneven cylindrical lens.
function column(ctx, image, clock, strength, compact) {
  const s = image.width / 1440;
  const strip = compact ? 9 : 3;
  const phase = clock * 2.9;
  ctx.save();
  ctx.globalAlpha = 0.6;
  for (let y = 0; y < 528; y += strip) {
    const u = y / 528;
    const center = stream(u);
    const wave = sin(19 * u - phase) + sin(72 * u - phase * 4) * 0.39 + sin(161 * u - phase * 6) * 0.24;
    const half = 20 + 10 * cos(u * TAU) + 1.7 * wave + 8 * strength;
    const destY = 647 - y;
    const sampleX = (center - 57 + wave * 9) * s;
    const sampleY = (destY + wave * 6) * s;
    ctx.drawImage(image, sampleX, sampleY, 121 * s, (strip + 1) * s, center - half, destY, half * 2, strip + 0.35);
    ctx.drawImage(
      image,
      sampleX + 31,
      sampleY,
      30 * s,
      (strip + 2) * s,
      center - half * 1.17,
      destY,
      half * 0.17,
      strip + 0.35,
    );
  }
  ctx.restore();
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.lineCap = 'round';
  const ribbons = compact ? 13 : 27;
  const points = compact ? 44 : 89;
  for (let ribbon = 0; ribbon < ribbons; ribbon++) {
    const offset = (ribbon / (ribbons - 1) - 0.5) * 2;
    ctx.beginPath();
    for (let k = 0; k <= points; k++) {
      const u = k / points;
      const width = 23 + 11 * cos(u * TAU) + strength * 8;
      const eddy = 3.1 * sin(21 * u - phase + offset) + 1.5 * cos(u * 59 - phase * 2.4 + 4 * offset);
      const x = stream(u) + offset * width + eddy + sin(12 * u + offset * 4 - phase * 0.6) * 4;
      ctx.lineTo(x, 648 - 528 * u);
    }
    ctx.lineWidth = ribbon % 5 === 0 ? 1.3 : 5.6;
    ctx.strokeStyle = ribbon % 5 === 0 ? '#bfedce6b' : '#56bba540';
    ctx.stroke();
  }
  for (const end of [0, 1]) {
    const x = stream(end),
      y = end ? 119 : 647;
    glow(ctx, x, y, 56, '#caffe3', 0.78, 0.27);
    ctx.fillStyle = '#f5ffe6';
    for (let i = 0; i < (compact ? 58 : 270); i++) {
      const age = (rand(i + 1000) + clock * 0.86) % 1;
      const v = rand(i + 711);
      const offset = (v - 0.5) * 2;
      const radius = 0.25 + rand(i + 128) * 1.55;
      ctx.globalAlpha = (1 - age) * 0.91;
      ctx.beginPath();
      ctx.arc(
        x + offset * (22 + age * 77),
        y + (end ? 1 : -1) * (age * (1 - age) * 80 * rand(i) + 2 * sin(i)),
        radius,
        0,
        TAU,
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function fountain(ctx, clock, strength, compact) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const x0 = stream(0),
    x1 = stream(1);
  const flow = clock * 0.38;
  for (const side of [0, 1]) {
    const cx = side ? x1 : x0;
    const cy = side ? 119 : 647;
    glow(ctx, cx, cy, side ? 166 : 129, '#7ec0aa', 0.42, 0.28);
    for (let i = 0; i < 6; i++) {
      const r = ((i + clock * 1.54) % 6) / 6;
      ctx.strokeStyle = '#dcf6cf';
      ctx.globalAlpha = 0.46 * (1 - r);
      ctx.lineWidth = 1.3 - r;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 25 + r * 104, 4 + r * 20, 0, 0.02, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const gradient = ctx.createLinearGradient(x0, 647, x1, 119);
  gradient.addColorStop(0, '#c8f2df');
  gradient.addColorStop(0.38, '#69b8ab');
  gradient.addColorStop(0.67, '#b2eadb');
  gradient.addColorStop(1, '#fff1bc');
  ctx.strokeStyle = gradient;
  ctx.lineCap = 'round';
  for (let i = 0; i < (compact ? 43 : 100); i++) {
    const offset = rand(i) * 2 - 1;
    const a = rand(i + 100);
    const b = rand(i + 200);
    // Long translucent ropes around a faster, broken core.
    const head = (flow * (0.85 + a * 0.58) + b) % 1.36;
    const tail = Math.max(0, head - (i < 18 ? 0.34 : 0.038 + a * 0.18));
    const end = Math.min(1, head);
    if (tail >= end) continue;
    ctx.beginPath();
    const pieces = Math.ceil((end - tail) * 55);
    for (let k = 0; k <= pieces; k++) {
      const u = mix(tail, end, k / pieces);
      const spread = (1 + 0.24 * strength) * (25 + 16 * (1 - u) + 15 * cos(u * TAU));
      const wind = sin(u * 13 + i + clock * 1.3) * 4 + sin(u * 51 + i * 82 - clock * 8) * 1.7;
      const x = stream(u) + offset * spread + wind;
      const y = 647 - 528 * u + (a - 0.5) * 12;
      if (!k) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.lineWidth = i < 18 ? 5 + a * 12 : 0.6 + 1.9 * b;
    ctx.globalAlpha = (i < 18 ? 0.087 : 0.12 + a * 0.48) * (0.81 + 0.19 * strength);
    ctx.stroke();
  }
  ctx.fillStyle = '#e6f7cb';
  for (let i = 0; i < (compact ? 133 : 400); i++) {
    const a = rand(361 + i),
      b = rand(881 + i);
    const u = (flow * (1 + 0.73 * a) + b) % 1;
    const spread = 35 + 73 * Math.pow(Math.abs(2 * u - 1), 5);
    const x = stream(u) + (rand(i + 32) - 0.5) * 2 * spread + 7 * sin(i + u * 12);
    const y = 647 - 528 * u;
    const w = 0.55 + b * 1.6;
    ctx.globalAlpha = 0.18 + 0.64 * a;
    ctx.fillRect(x, y, w, w * (1.1 + 2 * a));
  }
  ctx.restore();
}

function pointAt(distance) {
  let i = 1;
  while (i < lengths.length - 1 && distance > lengths[i]) i++;
  const t = Math.min(1, Math.max(0, (distance - lengths[i - 1]) / (lengths[i] - lengths[i - 1])));
  return [mix(route[i - 1][0], route[i][0], t), mix(route[i - 1][1], route[i][1], t)];
}
function copper(ctx, state) {
  const { time, progress, hover, assets, entry } = state;
  const x = 948,
    y = 558;
  const running = progress > 0 && progress < 1;
  const pulse = 0.5 + 0.5 * sin(time * 2.1);
  const activity = running ? 1 : hover * 0.8;
  const angle = progress * TAU * 1.4 + (entry - 1) * 2.4 + 0.19 * hover;
  const wheel = !state.liveWheel && assets.valve;
  glow(ctx, x + 7, y + 15, 110, '#120b04', 0.86, 0.86);
  if (wheel) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.63);
    ctx.rotate(angle);
    ctx.drawImage(wheel, -91, -91, 182, 182);
    ctx.restore();
  }
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  glow(ctx, x, y, 108 + pulse * 12, '#eb882d', 0.17 + activity * 0.38);
  glow(ctx, x, y, 12 + activity * 8, '#ffe68f', 0.64);
  if (running || progress === 1) {
    const distance = progress * lengths.at(-1);
    ctx.beginPath();
    ctx.moveTo(...route[0]);
    for (let i = 1; i < route.length && lengths[i] < distance; i++) ctx.lineTo(...route[i]);
    ctx.lineTo(...pointAt(distance));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [width, color] of [
      [17, '#d9741845'],
      [6, '#ffb34892'],
      [2, '#fff2ad'],
    ]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    for (const fraction of [1 / 3, 2 / 3, 1]) {
      if (fraction <= progress) glow(ctx, ...pointAt(fraction * lengths.at(-1)), 34, '#ffc264', 0.83);
    }
    glow(ctx, ...pointAt(distance), 94, '#ff9a2e', 0.89);
    glow(ctx, ...pointAt(distance), 18, '#fff9ad', 1);
  }
  ctx.restore();
}
export function drawCistern(ctx, state) {
  const { time, image, waterClock, progress, compact } = state;
  const stride = compact ? 8 : 2;
  ctx.save();
  ctx.imageSmoothingQuality = 'low';
  ripples(ctx, image, floorPool, 308, 590, 450, 280, time, 1, stride);
  ripples(ctx, image, skyPool, 592, 5, 815, 169, time, -1, stride);
  column(ctx, image, waterClock, Math.sin(progress * Math.PI), compact);
  fountain(ctx, waterClock, Math.sin(progress * Math.PI), compact);
  ctx.restore();
  copper(ctx, state);
}
