// The stair, landing, jambs and swinging doors share one space (metres).
// Use the Three camera's view/projection matrix to draw into the print's own
// canvas, including on browsers without WebGL. Clip faces at the eye plane.
import { PerspectiveCamera, Matrix4 } from './vendor/three.core.min.js';
import { swift, unit } from './architecture.js?v=living-28';

const { PI, sin, cos, min, max } = Math;
const tau = PI * 2;
const smooth = (a, b, x) => {
  const t = unit((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;
const count = 32,
  rise = 0.212,
  run = 0.566;
const height = count * rise,
  length = run * count,
  threshold = length + 1.5;
const path = (z) => -3.8 * sin(PI * unit(z / length)) ** 2;
const near = 0.045;
const camera = new PerspectiveCamera(60, 1, near, 150);
const view = new Matrix4();

function viewpoint(w, h, travel, mx, my) {
  const z = mix(-3.6, threshold + 2.3, travel);
  const stride = (z / run) * PI;
  const walking = smooth(-2, 0, z) * (1 - smooth(length - 1, length + 0.3, z));
  const looking = 1 - smooth(length - 5, length, z);
  const eye = 1.56 + unit(z / length) * height + 0.024 * sin(2 * stride) * walking;
  const x = path(z) + 0.041 * sin(stride) * walking + mx * 0.13 * looking;
  const aspect = w / h;
  camera.aspect = aspect;
  camera.fov = mix(76, 61, smooth(0.55, 1.5, aspect)) + 3 * walking;
  camera.position.set(x, eye, -z);
  // Follow the bend while keeping the landing in sight on narrow screens.
  const focus = min(length, z + 4.3);
  const u = mix(path(focus), 0, aspect < 0.86 ? 0.27 : 0.11);
  const aim = (u - x) * min(0.9, 0.48 + aspect * 0.29) * looking;
  camera.lookAt(x + aim, eye + 0.62 * looking - 0.09 * my * looking, -z - 4.3);
  camera.rotateZ(0.004 * cos(stride) * walking + 0.012 * aim);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const m = view.elements;

  // Store homogeneous coordinates until after clipping. This keeps stair
  // edges continuous when a tread or lintel passes behind the viewer.
  function point(a, b, c) {
    return [
      m[0] * a + m[4] * b - m[8] * c + m[12],
      m[1] * a + m[5] * b - m[9] * c + m[13],
      m[3] * a + m[7] * b - m[11] * c + m[15],
    ];
  }
  const screen = (p) => [w * 0.5 * (1 + p[0] / p[2]), h * 0.5 * (1 - p[1] / p[2])];
  function project(points) {
    const clipped = [];
    const src = points.map((p) => point(...p));
    let a = src.at(-1);
    for (const b of src) {
      if (a[2] < near !== b[2] < near) {
        const t = (near - a[2]) / (b[2] - a[2]);
        clipped.push(screen([mix(a[0], b[0], t), mix(a[1], b[1], t), near]));
      }
      if (b[2] >= near) clipped.push(screen(b));
      a = b;
    }
    return clipped;
  }
  function visiblePoint(...args) {
    const p = point(...args);
    if (p[2] < near || Math.abs(p[0]) > p[2] * 1.02 || Math.abs(p[1]) > p[2] * 1.02) return null;
    return screen(p);
  }
  return { x, z, eye, project, visiblePoint, screen: (...args) => screen(point(...args)) };
}

function polygon(ctx, points, color, edge, weight = 1) {
  if (points.length < 3) return false;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
  ctx.closePath();
  if (color) {
    ctx.fillStyle = color;
    ctx.fill();
  }
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = weight;
    ctx.stroke();
  }
  return true;
}

function halo(ctx, x, y, r, ink) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, ink);
  light.addColorStop(1, ink.slice(0, 7) + '00');
  ctx.fillStyle = light;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// Fragments of the arcades in the gallery recede into sunlit mist.
function horizon(ctx, scene, w, h, cam) {
  const { time, image } = scene;
  ctx.drawImage(image, 9, 8, 532, 466, 0, 0, w, h);
  const sunX = w * 0.72 - cam.x * h * 0.036,
    sunY = h * (0.2 + cam.eye * 0.027);
  halo(ctx, sunX, sunY, h * 0.48, '#ffefc8ef');
  ctx.fillStyle = '#fff3ca';
  ctx.beginPath();
  ctx.arc(sunX, sunY, h * 0.075, 0, tau);
  ctx.fill();
  ctx.strokeStyle = '#ad613582';
  ctx.lineWidth = 0.95;
  for (const r of [0.085, 0.096, 0.17]) {
    ctx.beginPath();
    ctx.arc(sunX, sunY, h * r, 0, tau);
    ctx.stroke();
    const a = ((time * 0.1) / r) * 0.12 + r * 100;
    ctx.fillStyle = '#af4626';
    ctx.beginPath();
    ctx.arc(sunX + h * r * cos(a), sunY + h * r * sin(a), h * 0.004, 0, tau);
    ctx.fill();
  }
  for (let i = 0; i < 3; i++) {
    const y = h * (0.44 + 0.13 * i + 0.028 * cam.eye);
    const tile = h * (0.72 + i * 0.26);
    const shift = (-cam.x * 0.065 * h + i * 0.47 * tile) % tile;
    ctx.globalAlpha = 0.2 + i * 0.09;
    for (let a = shift - tile * 2; a < w + tile; a += tile) {
      ctx.drawImage(image, 12, 604, 512, 154, a, y, tile, 0.3 * tile);
      ctx.fillStyle = '#e5bd90';
      ctx.fillRect(a, y + 0.3 * tile - 1, tile + 1, h);
    }
  }
  ctx.globalAlpha = 1;
  const mist = ctx.createLinearGradient(0, h * 0.34, 0, h);
  mist.addColorStop(0, '#ffedc900');
  mist.addColorStop(1, '#fdebc9eb');
  ctx.fillStyle = mist;
  ctx.fillRect(0, 0, w, h);
}

function steps(ctx, cam, w, h) {
  const light = ctx.createLinearGradient(0.14 * w, 0, w * 0.88, h * 0.21);
  light.addColorStop(0, '#d49f70');
  light.addColorStop(0.54, '#ffe6b4');
  light.addColorStop(1, '#fff4d2');
  const edgeShade = ctx.createLinearGradient(0, h * 0.2, w, h * 0.54);
  edgeShade.addColorStop(0, '#904328');
  edgeShade.addColorStop(0.55, '#c98554');
  edgeShade.addColorStop(1, '#dfad7f');

  const face = (points, color, edge, width) => polygon(ctx, cam.project(points), color, edge, width);
  // The thread on the painted stairs continues across each stone joint.
  const half = 1.58;
  for (let i = count; i >= 0; i--) {
    const front = i * run,
      back = i === count ? threshold + 0.05 : front + run;
    if (back < cam.z - 1.7) break;
    const y = min(height, (i + 1) * rise);
    const a = path(front),
      b = path(back);
    const tread = (l, r, d = 0, e = 1) => {
      const edge = (s, f) => [mix(a, b, f) + s, y, mix(front, back, f)];
      return [edge(l, d), edge(r, d), edge(r, e), edge(l, e)];
    };
    const riser = (l, r, d = 0, e = rise) => [
      [a + l, y - d, front],
      [a + r, y - d, front],
      [a + r, y - e, front],
      [a + l, y - e, front],
    ];
    if (i < count) {
      const h = half;
      for (const side of [-h, h]) {
        if ((cam.x - a) * Math.sign(side) > h || (cam.x - b) * Math.sign(side) > h)
          face(
            [
              [a + side, y, front],
              [b + side, y, back],
              [b + side, y - 0.49, back],
              [a + side, y - 0.49, front],
            ],
            side < 0 ? '#9f5c39' : '#d79561',
          );
      }
      face(riser(-h, h, 0, 0.44), '#955434', '#985736', 0.8);
      face(riser(-h, h, 0, rise + 0.006), edgeShade);
      if (cam.eye > y) {
        // Occlusion from the overhanging lip, plus the mortar joint.
        face(riser(-h, h, 0.03, 0.088), '#62251036');
        face(riser(-h, h, 0.17, rise), '#a041221e');
        if (i % 3 === 1) face(riser(-h, h), '#ffe9a327');
      }
      face(riser(-h, h, 0, 0.049), '#8b4229');
      face(riser(-h, h, 0, 0.024), '#ebbc8a');
      face(riser(-0.036, 0.036), '#842c16');
    }
    if (cam.eye <= y) continue;
    face(tread(-half, half), light, '#d5a578', 0.55);
    // Angled light, a stone nosing and paired brass inlays.
    const cutoff = -0.82 + 0.57 * sin(0.38 * i);
    face(
      [
        [a - half, y, front],
        [a + cutoff, y, front],
        [b + cutoff + 0.18, y, back],
        [b - half, y, back],
      ],
      '#ab644040',
    );
    face(tread(-half, half, 0.81, 1), '#a7603430');
    face(tread(-half, half, 0, 0.06), '#fff1c8');
    for (const side of [-1, 1]) {
      face(tread(1.36 * side, 1.38 * side), '#b27848');
      face(tread(1.29 * side, 1.3 * side), '#cc9762');
    }
    face(tread(-0.036, 0.036), '#ac351a');
    face(tread(-0.03, -0.02), '#f57537');
    if (i % 4 === 0) {
      const c = (a + b) / 2,
        mid = (front + back) / 2;
      face(
        [
          [c - 0.104, y, mid],
          [c, y, mid - 0.14],
          [c + 0.104, y, mid],
          [c, y, mid + 0.14],
        ],
        '#ffd886',
        '#a33c19',
        1.1,
      );
    }
  }
}

function sparkle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.lineTo(x - r * 0.16, y - r * 0.17);
  ctx.lineTo(x, y - r * 1.5);
  ctx.lineTo(x + r * 0.15, y - r * 0.17);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x + r * 0.15, y + r * 0.17);
  ctx.lineTo(x, y + r * 1.5);
  ctx.lineTo(x - r * 0.16, y + r * 0.17);
  ctx.fill();
}

// Follow three separate quadratic flight paths into the depth of the moon.
// The shorter projected wingspan at the end gives the flock its scale.
function flyToMoon(ctx, scene, w, h, x, y) {
  const start = scene.flight;
  if (!start) return;
  const t = scene.time - start.time;
  if (t < 0 || t > 4.7) return;
  const startX = start.u * w,
    startY = start.v * h;
  const direction = startX <= x ? 1 : -1;
  const spread = min(w, h);
  ctx.save();
  ctx.strokeStyle = '#ffdf9b';
  ctx.lineWidth = 1.15;
  ctx.globalAlpha = 1 - smooth(0, 0.85, t);
  ctx.beginPath();
  ctx.arc(startX, startY, spread * 0.12 * (1 - ctx.globalAlpha), 0, tau);
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const f = unit((t - i * 0.17) / 4.2);
    const k = 1 - (1 - f) ** 1.67;
    if (!k || k >= 1) continue;
    const wing = (i - 1) * spread * 0.09;
    const u = mix(startX, x + wing * 0.27, k) + direction * spread * 0.095 * sin(k * PI);
    const v =
      mix(startY, y + wing * 0.27, k) - (spread * 0.21 + wing) * sin(PI * k) + 0.011 * h * sin(6 * k + i);
    const speed = direction * (x - startX) + spread * 0.095 * PI * cos(k * PI);
    const altitude = y - startY - (spread * 0.21 + wing) * PI * cos(k * PI);
    const scale = spread * (0.00165 - 0.00152 * k) * (1 - i * 0.15);
    const angle = Math.atan2(altitude, speed) * 0.54;
    ctx.globalAlpha = smooth(0, 0.055, f) * (1 - smooth(0.68, 1, f));
    halo(ctx, u, v, scale * 51, '#ffce7264');
    ctx.save();
    ctx.translate(u, v);
    ctx.scale(direction, 1);
    swift(ctx, 0, 0, scale, 3.9 * t + 2.1 * i, angle, true);
    ctx.restore();
  }
  ctx.restore();
}

export function moonlight(ctx, scene, w, h, mx, my, progress) {
  const {
    time: t,
    assets: { moon },
  } = scene;
  const settle = smooth(0.68, 1, progress);
  const portrait = h > w;
  const moonX = mix(0.5, portrait ? 0.54 : 0.704, settle);
  const moonY = mix(0.46, 0.285, settle);
  const scale = max(w / moon.width, h / moon.height) * (1.028 + 0.045 * (1 - settle));
  const iw = moon.width * scale,
    ih = moon.height * scale;
  // Show the moon through the keyhole before the distant horizon opens up.
  const dx = min(-w * 0.012, max(w - iw + w * 0.012, w * moonX - iw * 0.677)) - mx * w * 0.011;
  const dy = min(-h * 0.012, max(h - ih + h * 0.012, h * moonY - ih * 0.267)) - my * h * 0.011;
  const x = dx + iw * 0.677,
    y = dy + ih * 0.267;
  ctx.drawImage(moon, dx, dy, iw, ih);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  halo(ctx, x, y, ih * 0.24, '#ffe3a9' + Math.round(51 + 16 * cos(t * 1.12)).toString(16));
  // Moving pinpoints trace the astronomical instruments etched into the sky.
  for (let i = 0; i < 6; i++) {
    const r = ih * (0.193 + 0.016 * (i % 3));
    const a = i * 2.4 + t * (i % 2 ? 0.094 : -0.059);
    const sx = x + r * cos(a),
      sy = y + r * sin(a);
    ctx.fillStyle = '#ffe6a0';
    sparkle(ctx, sx, sy, ih * 0.004);
    halo(ctx, sx, sy, ih * 0.021, '#ffac44dc');
  }
  for (let i = 0; i < 128; i += scene.compact ? 3 : 1) {
    const phase = (i * 0.872 + t * 0.019) % 1;
    const sx = w * ((i * 0.38196) % 1) - mx * (3 + (i % 17)) + sin(i * 8.4 + t * 0.33) * 13;
    const sy = h * (0.8 - 0.8 * phase) - my * (6 + (i % 12));
    ctx.globalAlpha = sin(phase * PI) * (0.53 + 0.42 * cos(i * 2.4 + t * 1.81));
    ctx.fillStyle = '#ffe49a';
    if (i % 9 === 0) sparkle(ctx, sx, sy, 2.5 + (i % 3));
    else ctx.fillRect(sx, sy, 1 + (i % 2), 1 + (i % 2));
  }
  // Ripples of the moon's reflection move independently of the shore.
  for (let i = 0; i < 76; i += scene.compact ? 2 : 1) {
    const v = (i / 76 + t * 0.071) % 1;
    const sx = x + ih * (0.021 + v * 0.062) * sin(i * 137.5 + 0.87 * t);
    const sy = dy + ih * (0.789 + 0.21 * v);
    ctx.globalAlpha = 0.36 * sin(v * PI) * (0.5 + 0.5 * cos(i + t * 3.5));
    ctx.fillStyle = '#ffca74';
    ctx.fillRect(sx, sy, ih * (0.012 + 0.045 * v), 1.1 + v);
  }
  ctx.restore();
  if (progress === 1) flyToMoon(ctx, scene, w, h, x, y);
  return [dx/w, dy/h, iw/w, ih/h];
}

function doors(ctx, cam, leaf, width = 1.66, tall = 4.82) {
  const face = (points, color, edge, weight) => polygon(ctx, cam.project(points), color, edge, weight);
  for (const side of [-1, 1]) {
    // Two gilded leaves pivot away from the viewer on vertical hinges.
    const local = (u, v) => [(width - u * cos(leaf)) * side, height + v, threshold + u * sin(leaf)];
    const panel = (a, b, y1, y2, color, edge, weight) =>
      face([local(a, y1), local(b, y1), local(b, y2), local(a, y2)], color, edge, weight);
    panel(0, width, 0, tall, side < 0 ? '#89351f' : '#9f4125');
    panel(0.12, width - 0.15, 0.2, tall - 0.2, '#732913', '#e9a459', 1.45);
    panel(0.18, width - 0.21, 0.26, tall - 0.26, side < 0 ? '#a23d1b' : '#b54f26', '#f8c676', 0.8);
    panel(width - 0.06, width, 0, tall, '#efbd72');
    panel(width - 0.025, width, 0, tall, '#ffedb1');
    const medallion = (r, fill, stroke) => {
      const points = Array.from({ length: 33 }, (_, i) => {
        const a = (PI * i) / 32;
        return local(width - r * sin(a), tall * 0.49 + r * cos(a));
      });
      face(points, fill, stroke, 1.3);
    };
    medallion(1.03, '#712614', '#f6c479');
    medallion(0.89, null, '#f6c479');
    medallion(0.57, '#bc5322', '#f6c479');
    medallion(0.27, '#ffd98d', '#fff0c6');
    for (let i = 0; i <= 16; i++) {
      const a = (PI * i) / 16;
      const tick = (r, adj = 0) => local(width - r * sin(a + adj), tall * 0.49 + r * cos(a + adj));
      face([tick(0.83, -0.023), tick(i % 4 === 0 ? 0.55 : 0.71), tick(0.83, 0.023)], '#f8cc7b');
    }
  }
}

function portal(ctx, scene, cam, w, h, mx, my, p) {
  const opening = smooth(0.555, 0.778, p);
  const leaf = opening * PI * 0.5;
  const width = 1.66,
    tall = 4.82,
    depth = 0.64;
  const front = threshold - depth;
  const face = (points, color, edge, weight) => polygon(ctx, cam.project(points), color, edge, weight);
  const plane = (a, b, bottom, top, z = front) => [
    [a, height + bottom, z],
    [b, height + bottom, z],
    [b, height + top, z],
    [a, height + top, z],
  ];
  // Outer limestone pylons are cut from the original architectural drawing.
  for (const side of [-1, 1]) {
    const l = width * side,
      r = side * (width + 1.91);
    face(plane(l, r, -17, -8.95), '#c58958');
    const base = cam.project(plane(l, r, -9, tall + 1.78));
    if (base.every((p) => p[0] < 0) || base.every((p) => p[0] > w)) continue;
    if (!polygon(ctx, base, '#e6b17d')) continue;
    ctx.save();
    ctx.clip();
    const xs = base.map((a) => a[0]),
      ys = base.map((a) => a[1]);
    const top = min(...ys),
      left = min(...xs);
    const tileH = (max(...ys) - top) * 0.52;
    for (let n = 0; n < 2; n++)
      ctx.drawImage(scene.image, 959, 8, 132, 309, left, top + n * tileH, max(...xs) - left, tileH + 1);
    ctx.restore();
    face(plane(r, r - side * 0.072, -17, tall + 1.78), '#955232');
    face(plane(l, l + side * 0.16, -9, tall + 0.16), '#82351b');
    face(plane(l + side * 0.18, l + side * 0.22, -9, tall + 0.22), '#fff3be');
    face(plane(l + side * 0.24, l + side * 0.33, -9, tall + 0.33), '#cc8050');
    face(plane(l + side * 0.39, l + side * 0.405, -9, tall + 0.41), '#804024');
  }
  face(plane(-width, width, tall, tall + 1.78), '#e9b982');
  for (const [d, e, color] of [
    [0, 0.16, '#82351b'],
    [0.18, 0.22, '#fff3be'],
    [0.24, 0.33, '#cc8050'],
    [0.39, 0.405, '#804024'],
    [1.4, 1.53, '#ae6842'],
    [1.54, 1.61, '#fff0c1'],
  ]) {
    face(plane(-width - e, width + e, tall + d, tall + e), color);
  }
  const disk = (r, fill, stroke) => {
    const points = Array.from({ length: 48 }, (_, i) => {
      const a = (i * tau) / 48;
      return [r * cos(a), height + tall + 0.91 + r * sin(a), front];
    });
    face(points, fill, stroke, 1.3);
  };
  disk(0.46, null, '#994b2c');
  disk(0.38, null, '#994b2c');
  disk(0.22, '#aa4222', '#fff1b7');
  // Inner reveals have actual depth. Only the part visible through the
  // far opening is allowed to show the sky on the other side.
  if (!face(plane(-width, width, 0, tall), '#7d2d14')) return;
  ctx.save();
  ctx.clip();
  for (const side of [-1, 1]) {
    const a = width * side;
    face(
      [
        [a, height, front],
        [a, height, threshold],
        [a, height + tall, threshold],
        [a, height + tall, front],
      ],
      side === 1 ? '#ab4c28' : '#652618',
    );
  }
  if (face(plane(-width, width, 0, tall, threshold), '#102334')) {
    ctx.save();
    ctx.clip();
    if (opening > 0) {
      const pos = cam.screen(0, height + tall * 0.49, threshold);
      // Align the moon with the door until the camera reaches the landing.
      const offset = 1 - smooth(0.65, 0.78, p);
      ctx.save();
      ctx.translate((pos[0] - w * 0.5) * offset, (pos[1] - h * 0.46) * offset);
      moonlight(ctx, scene, w, h, mx, my, p);
      ctx.restore();
    }
    ctx.restore();
  }
  doors(ctx, cam, leaf, width, tall);
  ctx.restore();
  if (opening < 0.7) {
    const [x, y] = cam.screen(0, height + tall * 0.49, threshold);
    ctx.save();
    ctx.globalAlpha = 1 - smooth(0.38, 0.7, opening);
    halo(ctx, x, y, h * (0.06 + sin((PI * opening) / 0.7) * 0.21), '#ffcf78a5');
    ctx.restore();
  }
}

// A lightweight tiled paper grain unifies the vector surfaces with the plate.
let grain;
function paper(ctx, image, w, h, fade) {
  if (!grain) {
    const paper = document.createElement('canvas');
    paper.width = paper.height = 384;
    const g = paper.getContext('2d');
    g.drawImage(image, 15, 12, 384, 384, 0, 0, 384, 384);
    // Fixed speckles avoid frame-to-frame noise on the illuminated stone.
    g.fillStyle = '#5c321e85';
    for (let i = 0; i < 13500; i++) {
      g.fillRect(
        (i * 233.254) % 384,
        (i * i * 0.09631) % 384,
        0.49 + (i % 5) * 0.21,
        0.72 + (i % 3) * 0.23,
      );
    }
    grain = ctx.createPattern(paper, 'repeat');
  }
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = 0.28 * fade;
  ctx.fillStyle = grain;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

export function drawClimb(ctx, scene, w, h, mx, my) {
  const p = scene.progress,
    t = scene.time;
  const cam = viewpoint(w, h, smooth(0.055, 1, p), mx, my);
  ctx.save();
  if (cam.z >= threshold - 0.64 - near) {
    moonlight(ctx, scene, w, h, mx, my, p);
    // Keep the leaves in view until both their trailing edges pass
    // outside the frustum, even after the jamb is behind the camera.
    if (cam.z < threshold + 1.66) doors(ctx, cam, PI / 2);
  } else {
    horizon(ctx, scene, w, h, cam);
    portal(ctx, scene, cam, w, h, mx, my, p);
    steps(ctx, cam, w, h);
    const fade = 1 - smooth(0.65, 0.79, p);
    if (fade > 0) {
      ctx.save();
      ctx.globalAlpha = fade;
      for (let i = 0; i < 3; i++) {
        const [x, y] = cam.screen(
          path(cam.z + 5) + 1.25 + i * 0.86 + 0.45 * cos(t * 0.9 + i),
          cam.eye + 1.14 + i * 0.53 + 0.18 * sin(t + i),
          cam.z + 5 + 1.3 * i,
        );
        swift(ctx, x, y, h * (0.00109 - 0.00022 * i), t * 2.4 + i * 1.8, -0.2 + sin(t + i) * 0.2);
      }
      for (let i = 1; i <= 96; i++) {
        const z = (i * 2.365) % 24;
        if (z < cam.z + 1) continue;
        const mote = cam.visiblePoint(
          sin(i * 2.42) * 7 + cos(t * 0.44 + i),
          (height * z) / length + 3 * cos(i * 1.29) + 1 + sin(t * 0.51 + i),
          z,
        );
        if (!mote) continue;
        const [x, y] = mote;
        ctx.fillStyle = '#fff0ab';
        ctx.globalAlpha = fade * (0.51 + cos(t * 1.63 + i) * 0.44);
        sparkle(ctx, x, y, min(5, 21 / (z - cam.z)));
      }
      ctx.restore();
      paper(ctx, scene.image, w, h, fade);
    }
  }
  ctx.restore();
}
