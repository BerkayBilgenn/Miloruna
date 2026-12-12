import { drawCistern } from './cistern.js?v=living-28';

const { sin, cos, PI } = Math;
const TAU = PI * 2;
export const unit = (n) => Math.max(0, Math.min(1, n));
const ease = (n) => unit(n) ** 2 * (3 - 2 * unit(n));

function face(ctx, points, color) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function light(ctx, x, y, r, color) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
  glow.addColorStop(0, color);
  glow.addColorStop(1, color.slice(0, 7) + '00');
  ctx.fillStyle = glow;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// Folded wings revolve around the body's longitudinal axis. Project each
// crease separately so the near and far folds occlude one another.
const rust = ['#922911', '#df6130', '#742613', '#bd3619', '#d2421e', '#fa8640', '#9c200b'];
const gold = ['#aa5b24', '#f6bc62', '#623621', '#ca8937', '#eaae55', '#ffefb2', '#9c561f'];
export function swift(ctx, x, y, size, time, bank, gilded = false) {
  const ink = gilded ? gold : rust;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(bank);
  ctx.scale(size, size);
  const flap = 0.55 + 0.65 * sin(time);
  const wing = (side) => {
    const z = side * 45 * cos(flap);
    const projection = 140 / (140 - z);
    return [(-14 - side * 13) * projection, (-38 * sin(flap) + z * 0.35) * projection];
  };
  const nose = [38, -4],
    breast = [11, 6],
    tail = [-33, 9],
    back = [-10, -1];
  face(ctx, [wing(-1), back, [18, 1]], ink[0]);
  face(ctx, [wing(-1), [6, 0], [19, 1]], ink[1]);
  face(ctx, [tail, back, nose, breast], ink[2]);
  face(ctx, [tail, back, nose], ink[3]);
  face(ctx, [[-18, 4], wing(1), [15, 2]], ink[4]);
  face(ctx, [[3, 4], wing(1), [15, 2]], ink[5]);
  face(ctx, [[3, 4], [15, 2], breast], ink[6]);
  ctx.restore();
}

function flock(ctx, state, home) {
  const { time, entry, progress, hover } = state;
  const flight = sin(PI * progress);
  const cx = home ? 975 : 882;
  const cy = home ? 425 : 248;
  const offsetX = 32 * sin(time * 0.54) + 180 * (1 - entry) + 116 * flight;
  const offsetY = 13 * cos(time * 0.81) - 65 * flight - hover * 12;
  const flock = home
    ? [
        [-221, -89, 0.37],
        [-131, -39, 0.62],
        [0, 0, 1.3],
      ]
    : [
        [-243, -72, 0.35],
        [-147, -27, 0.63],
        [0, 0, 1.16],
      ];
  for (let i = 0; i < flock.length; i++) {
    const [dx, dy, size] = flock[i];
    swift(
      ctx,
      cx + dx + offsetX * size,
      cy + dy + offsetY * size + 9 * sin(time + i),
      size,
      time * (2.4 - i * 0.18) + i * 3,
      -0.15 + 0.11 * cos(time * 0.86 + i),
    );
  }
}

function threshold(ctx, state) {
  const { time, entry, progress, hover } = state;
  const cx = state.lowSun ? 1181 : 1194,
    cy = (state.lowSun ? 466 : 182) + 6 * sin(time * 0.47) + 99 * (1 - entry) - 9 * progress;
  ctx.save();
  ctx.clip(
    new Path2D(
      state.lowSun ? 'M1121 356 L1241 323 L1241 590 L1121 631Z' : 'M1119 88 L1271 25 L1272 226 L1119 277Z',
    ),
  );
  light(ctx, cx, cy, 165, '#fff6aeca');
  const shade = ctx.createRadialGradient(cx - 16, cy - 24, 5, cx, cy, 54);
  shade.addColorStop(0, '#fa7036');
  shade.addColorStop(1, '#b12c18');
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(cx, cy, 41, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#8d42198a';
  ctx.lineWidth = 0.85;
  for (let i = 0; i < 2; i++) {
    const angle = time * (i ? -0.27 : 0.28);
    const radius = 50 + i * 8 + hover * 4;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + radius * cos(angle), cy + radius * sin(angle), 2.6 - i, 0, TAU);
    ctx.fillStyle = '#7e2e18';
    ctx.fill();
  }
  ctx.restore();
}

// Remove just the projecting span while it is being built. The two flights
// use opposite depth order as they turn the corner of the tower.
const span = new Path2D(
  'M556 379 Q627 304 889 317 L889 392 Q729 422 738 440 L739 465 Q790 495 889 537 L889 596 Q561 544 557 470Z',
);
function assembleSpiral(ctx, state) {
  const { image, entry, progress, running } = state;
  const amount = running ? 1 - ease(progress / 0.12) + ease((progress - 0.2) / 0.65) : entry;
  if (amount >= 0.995) return;
  const scale = image.width / 1440;
  ctx.save();
  ctx.clip(span);
  ctx.drawImage(image, 155 * scale, 309 * scale, 350 * scale, 301 * scale, 549, 305, 350, 301);
  ctx.restore();
  // Individual blocks rise from the ground. The bottom flight comes first.
  for (let i = 0; i < 24; i++) {
    const upper = i >= 12;
    const k = upper ? i - 12 : 11 - i;
    const u = k / 12;
    const start = 555 + 334 * u;
    const end = 555 + (334 * (k + 1)) / 12;
    const seat = ease((amount - 0.09 - i * 0.026) / 0.285);
    if (!seat) continue;
    const back = 1 - seat;
    const dy = back * (upper ? 64 : 88);
    const dx = back * ((upper ? -1 : 1) * 47 + 9 * sin(i * 12));
    const y = upper ? 319 : 450;
    const h = upper ? 131 : 147;
    ctx.save();
    ctx.globalAlpha = seat;
    ctx.translate(dx, dy);
    ctx.beginPath();
    ctx.rect(start, y, end - start + 0.45, h + 0.4);
    ctx.clip();
    ctx.clip(span);
    ctx.drawImage(
      image,
      (start - 1) * scale,
      y * scale,
      (end - start + 2) * scale,
      (h + 1) * scale,
      start - 1,
      y,
      end - start + 2,
      h + 1,
    );
    if (back > 0.005) {
      const g = ctx.createLinearGradient(start, 0, end, 0);
      g.addColorStop(0, '#421c0c99');
      g.addColorStop(0.35, '#69220400');
      g.addColorStop(0.98, '#ffdaa1ad');
      ctx.globalAlpha = back * seat * 0.75;
      ctx.fillStyle = g;
      ctx.fillRect(start, y, end - start, h);
    }
    ctx.restore();
  }
}

function stone(ctx, image, corners, fill, i) {
  face(ctx, corners, fill);
  ctx.save();
  ctx.clip();
  ctx.globalCompositeOperation = 'multiply';
  const [x, y] = corners[0];
  // Sample a different stretch of limestone for each tread and riser.
  ctx.globalAlpha = 0.89;
  ctx.drawImage(image, 166 + ((i * 97) % 296), 816 + ((i * 91) % 96), 344, 95, x - 84, y - 36, 430, 100);
  ctx.restore();
}

// The bridge follows a curved path in perspective, from the base of the
// original spiral to a point below the viewer. Draw far to near.
function staircase(ctx, state) {
  const { image, entry, progress, time, hover } = state;
  const count = 15;
  const build = state.running ? ease((progress - 0.12) / 0.58) : entry;
  const breakUp = state.running ? 1 - ease(progress / 0.125) : 0;
  const point = (t) => {
    const depth = 1 / (1 - t * 0.58);
    return [978 - 119 * t * depth + 96 * sin(t * PI), 695 + 118 * t * depth, 63 * depth];
  };
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const locked = ease((build - t * 0.58 - 0.13) / 0.28) + breakUp;
    if (locked < 0.002) continue;
    const [x, y, w] = point(t);
    const [x2, y2, w2] = point((i + 1) / count);
    const drift = 1 - locked;
    const height = (y2 - y) * 0.46;
    const front = y2 - height;
    const left = [x - w, y],
      right = [x + w, y],
      a = [x2 - w2, front],
      b = [x2 + w2, front];
    const sideDepth = 2 + t * 4;
    const lift = (hover * 4.1 + 1.2) * (0.5 + 0.5 * sin(i * 0.58 + time * 1.8));
    ctx.save();
    ctx.globalAlpha = locked;
    ctx.translate(x + drift * (i % 2 ? 114 : -105), y + drift * (85 + 37 * t) - lift);
    ctx.rotate((i % 2 ? -1 : 1) * drift * 0.48);
    ctx.translate(-x, -y);
    if (i > 3) {
      face(
        ctx,
        [a, b, [b[0] + sideDepth, front + height + 5], [a[0] + sideDepth, front + height + 5]],
        '#4e271966',
      );
    }
    const side = x2 < x ? right : left;
    const near = x2 < x ? b : a;
    stone(ctx, image, [side, near, [near[0], front + height], [side[0], y + height]], '#9b5741', i);
    const stepLight = ctx.createLinearGradient(a[0], front, b[0], front);
    stepLight.addColorStop(0, '#d69b69');
    stepLight.addColorStop(0.63, '#f6cd9c');
    stepLight.addColorStop(1, '#bc7758');
    stone(ctx, image, [a, b, [b[0], front + height], [a[0], front + height]], stepLight, i);
    stone(ctx, image, [a, left, right, b], '#fff3d2', i);
    face(ctx, [a, b, [b[0], front + 1.32], [a[0], front + 1.32]], '#fff5d1');
    // Fine red thread embedded in the top faces, inlaid into the risers.
    const seam = x + w * 0.48,
      seam2 = x2 + w2 * 0.48;
    face(
      ctx,
      [
        [seam - 2, y],
        [seam + 2, y],
        [seam2 + 2.5, front],
        [seam2 - 2.5, front],
      ],
      '#b23418',
    );
    ctx.fillStyle = '#8e2d1d';
    ctx.fillRect(seam2 - 2.5, front, 5, height);
    const glint = 1 - ((time * 0.43) % 1);
    if (Math.abs(t - glint) < 0.14 && locked > 0.99) {
      ctx.globalAlpha *= 1 - Math.abs(t - glint) / 0.14;
      light(ctx, seam2, front, 18, '#ffac32e5');
      light(ctx, seam2, front, 5, '#fff4bf');
    }
    ctx.restore();
  }
}

// Etched arrows sit on the mechanism and at the foot of the spiral. Their
// spacing changes with proximity, and they disappear during playback.
function engraving(ctx, state) {
  const { id, hover, entry, progress, running, time } = state;
  if (id === 'face' || entry < 0.95 || running || progress > 0 || !state.room) return;
  const brass = id === 'growth';
  const phase = (time * 0.43) % 1;
  ctx.save();
  ctx.translate(brass ? 948 : 1006, brass ? 480 : 662);
  ctx.strokeStyle = brass ? '#ffdc99' : '#922e13';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const intensity = (0.24 + 0.64 * hover + 0.33 * sin(PI * phase)) * unit((entry - 0.95) / 0.05);
  for (let i = 0; i < 2; i++) {
    const y = -i * 8 - phase * 9;
    ctx.globalAlpha = unit(intensity * (i ? 0.7 : 1));
    ctx.beginPath();
    ctx.moveTo(-7, y + 5);
    ctx.lineTo(0, y);
    ctx.lineTo(7, y + 5);
    ctx.stroke();
  }
  ctx.restore();
}

function dust(ctx, time, id, count) {
  ctx.fillStyle = id === 'growth' ? '#fff6b9' : '#fff4cf';
  for (let i = 1; i < count; i++) {
    const phase = (time * 0.055 + i * 0.72631) % 1;
    const x = 470 + ((i * 387.82) % 901) + 14 * sin(i * 9.6 + time * 0.71);
    const y = 890 - phase * 830 + 20 * cos(time * 0.63 + i);
    ctx.globalAlpha = sin(phase * PI) * (0.28 + 0.42 * (sin(i * 3 + time) * 0.5 + 0.5));
    ctx.beginPath();
    ctx.arc(x, y, 0.54 + (i % 9) * 0.15, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function paintArchitecture(ctx, state) {
  const { id, image, time, entry } = state;
  ctx.drawImage(image, 0, 0, 1440, 960);
  if (id === 'growth') drawCistern(ctx, state);
  else if (id === 'product') {
    threshold(ctx, state);
    if (!state.compact || !state.overview) assembleSpiral(ctx, state);
    staircase(ctx, state);
    flock(ctx, state, false);
  } else {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    light(ctx, 1086, 398, 177, '#fc8b30' + Math.round(65 + sin(time * 0.94) * 24).toString(16));
    ctx.restore();
    flock(ctx, state, true);
    // The first slit of the doorway brightens as the paper is pulled.
    if (entry < 1) light(ctx, 1068, 418, 270, '#ffe4a863');
  }
  engraving(ctx, state);
  dust(ctx, time, id, state.compact ? 35 : 105);
}
