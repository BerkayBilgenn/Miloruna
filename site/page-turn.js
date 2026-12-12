import { canvasDensity, compactRendering } from './render-quality.js?v=living-28';
import { clamp } from './scene.js?v=living-28';

const ease = (value) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

function cover(source, width, height, shiftX = 0, shiftY = 0) {
  const scale = Math.max(width / source.width, height / source.height);
  const w = source.width * scale;
  const h = source.height * scale;
  return [(width - w) / 2 + shiftX, (height - h) / 2 + shiftY, w, h];
}

function roughness(i) {
  return Math.sin(i * 0.417) * 0.48 + Math.sin(i * 1.641) * 0.32 + Math.sin(i * 2.29) * 0.2;
}

function paperEdges(frame, time) {
  const { count, breadth, depth, pivot, bias, reach, before, after } = frame;
  const firstTear = ease((time - 0.065) / 0.235);
  const release = ease((time - 0.23) / 0.74);
  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1);
    const distance = Math.min(1, Math.abs(t - reach));
    const root =
      pivot +
      (t - 0.5) * breadth * bias +
      Math.sin(t * 16.3 + reach * 5) * breadth * 0.017 +
      roughness(i) * 3.4;
    const opening =
      firstTear * depth * 0.075 * Math.max(0, 1 - distance * 1.54) +
      release * depth * (1.11 - distance * 0.39);
    before[i] = root - opening * 0.84;
    after[i] = root + opening;
  }
}

function path(frame, edge, offset = 0) {
  const { context, breadth, count, sideways } = frame;
  context.beginPath();
  for (let i = 0; i < count; i += 1) {
    const along = (i / (count - 1)) * breadth;
    const across = edge[i] + offset;
    const x = sideways ? across : along;
    const y = sideways ? along : across;
    if (i === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  }
}

function paperSide(frame, edge, sign, time) {
  const { context, source, width, height, sideways } = frame;
  context.save();
  path(frame, edge);
  if (sideways) {
    const end = sign === -1 ? 0 : width;
    context.lineTo(end, height);
    context.lineTo(end, 0);
  } else {
    const end = sign === -1 ? 0 : height;
    context.lineTo(width, end);
    context.lineTo(0, end);
  }
  context.closePath();
  context.clip();
  const pull = ease((time - 0.09) / 0.77) * sign * (sideways ? width : height) * 0.23;
  const slip = sign * time * 12;
  context.imageSmoothingEnabled = true;
  context.drawImage(
    source,
    ...cover(source, width, height, sideways ? pull : slip, sideways ? -slip : pull),
  );
  const fold = ease((time - 0.1) / 0.47);
  path(frame, edge, sign * 7);
  context.strokeStyle = `rgba(48, 29, 21, ${fold * 0.25})`;
  context.lineWidth = 4 + fold * 16;
  context.stroke();
  path(frame, edge, sign * 3);
  context.strokeStyle = `rgba(185, 143, 103, ${fold * 0.35})`;
  context.lineWidth = 2;
  context.stroke();
  context.restore();

  if (time < 0.105) return;
  path(frame, edge, sign * -2);
  context.strokeStyle = '#34201848';
  context.lineWidth = 7;
  context.stroke();
  path(frame, edge);
  context.strokeStyle = '#e6c3a0';
  context.lineWidth = 1.7;
  context.stroke();

  context.strokeStyle = '#fff0cdba';
  context.lineWidth = 0.8;
  context.beginPath();
  for (let i = 0; i < frame.count; i += 2) {
    if (roughness(i + 3) < -0.22) continue;
    const along = (i / (frame.count - 1)) * frame.breadth;
    const across = edge[i] + sign * roughness(i);
    const whisker = 3 + 4 * Math.abs(roughness(i + 8));
    if (sideways) {
      context.moveTo(across, along);
      context.lineTo(across - sign * whisker, along + roughness(i + 16) * 5);
    } else {
      context.moveTo(along, across);
      context.lineTo(along + roughness(i + 16) * 5, across - sign * whisker);
    }
  }
  context.stroke();
}

function thread(frame, time) {
  const { context, count, reach, before, after, breadth, sideways } = frame;
  const fade = 1 - ease((time - 0.5) / 0.26);
  if (fade <= 0) return;
  const center = Math.round(reach * (count - 1));
  context.save();
  context.globalAlpha = fade;
  context.strokeStyle = '#a23a2a';
  context.lineWidth = 1.5;
  context.lineCap = 'round';
  context.beginPath();
  for (let i = 0; i < count - 2; i += 4) {
    const t = i / (count - 1);
    const along = t * breadth;
    const gap = after[i] - before[i];
    const slack = Math.max(0, 1 - Math.abs(i - center) / (count * 0.48));
    if (gap > 19 + 48 * slack) continue;
    const kink = 5 + gap * 0.09;
    if (sideways) {
      context.moveTo(before[i] - 2, along - 2);
      context.quadraticCurveTo((before[i] + after[i]) / 2, along + kink, after[i] + 2, along + 3);
    } else {
      context.moveTo(along - 2, before[i] - 2);
      context.quadraticCurveTo(along + kink, (before[i] + after[i]) / 2, along + 3, after[i] + 2);
    }
  }
  context.stroke();
  context.restore();
}

export function turnPage(canvas, { source, origin, width, height, finish }) {
  const scale = canvasDensity(width, height, { compactRatio: 1, desktopPixels: 2800000 });
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const sideways = width > height;
  const breadth = sideways ? h : w;
  const depth = sideways ? w : h;
  const count = Math.ceil(breadth / 4) + 1;
  const frame = {
    context,
    source,
    width: w,
    height: h,
    origin,
    sideways,
    breadth,
    depth,
    count,
    pivot: clamp(sideways ? origin.x : origin.y, 0.27, 0.7) * depth,
    reach: sideways ? origin.y : origin.x,
    bias: 0.105,
    before: new Float32Array(count),
    after: new Float32Array(count),
  };
  canvas.hidden = false;
  let token;
  let start, lastPaint;

  function paint(time) {
    context.clearRect(0, 0, w, h);
    paperEdges(frame, time);
    paperSide(frame, frame.before, -1, time);
    paperSide(frame, frame.after, 1, time);
    thread(frame, time);
  }

  function advance(now) {
    start ??= now;
    const time = clamp((now - start) / 690);
    if (time >= 1) {
      canvas.hidden = true;
      finish();
      return;
    }
    if (!compactRendering || lastPaint === undefined || now - lastPaint >= 30) {
      paint(time);
      lastPaint = now;
    }
    token = requestAnimationFrame(advance);
  }

  paint(0);
  token = requestAnimationFrame(advance);
  return () => {
    cancelAnimationFrame(token);
    canvas.hidden = true;
  };
}
