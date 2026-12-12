import { canvasDensity, compactRendering } from './render-quality.js?v=living-28';
import { clamp } from './scene.js?v=living-28';

const px = (v) => Math.round(v * 10) / 10;
const grain = (i) => 0.44 * Math.sin(i * 2.31) + 0.35 * Math.cos(i * 1.04) + 0.21 * Math.sin(i * 0.27);

// During a choice each half of the print leaves on its own side of the seam.
// Only the outgoing paper is frozen. The room under it is the final live canvas.
function copyPrint(sheet, source) {
  const other = document.createElement('div');
  other.className = 'scene-sheet second-half';
  other.inert = true;
  other.setAttribute('aria-hidden', 'true');
  const plate = source.cloneNode();
  plate.getContext('2d').drawImage(source, 0, 0);
  other.append(plate);
  for (const node of sheet.querySelectorAll(':scope > .masthead, :scope > .paths, :scope > .tools')) {
    other.append(node.cloneNode(true));
  }
  for (const child of other.querySelectorAll('[id]')) child.removeAttribute('id');
  sheet.after(other);
  return other;
}

export function createSheetDrag(world, sheet, underlay, edge, fillPreview, reducedMotion) {
  const ctx = edge.getContext('2d');
  let motion, inputFrame, settleFrame;

  function reset() {
    cancelAnimationFrame(inputFrame);
    cancelAnimationFrame(settleFrame);
    inputFrame = settleFrame = undefined;
    for (const node of motion?.outgoing || []) node.style.opacity = '';
    motion?.twin?.remove();
    motion?.preview.discard();
    motion = undefined;
    sheet.style.clipPath = '';
    sheet.style.transform = '';
    underlay.style.transform = '';
    underlay.hidden = true;
    edge.hidden = true;
    world.classList.remove('is-scrubbing');
  }

  function prepare({ id, direction, startY, startX }) {
    reset();
    const { width, height, left, top } = world.getBoundingClientRect();
    const split = !world.classList.contains('is-room');
    const horizontal = split && height > width;
    const breadth = horizontal ? width : height;
    const depth = horizontal ? height : width;
    const density = canvasDensity(width, height, { desktopRatio: 1.8, compactRatio: 1 });
    edge.width = Math.round(width * density);
    edge.height = Math.round(height * density);
    ctx.setTransform(edge.width / width, 0, 0, edge.height / height, 0, 0);
    if (horizontal) ctx.transform(0, 1, 1, 0, 0, 0);
    const sign = direction === 'left' ? -1 : 1;
    const y = clamp((startY - top) / height);
    const reach = horizontal ? clamp(((startX ?? width / 2) - left) / width) : y;
    const count = Math.ceil(breadth / (compactRendering ? 10 : 5));
    const line = Array.from({ length: count + 1 }, (_, i) => {
      const u = i / count;
      const base = split ? depth * (0.5 + (u - 0.5) * 0.054 * (horizontal ? 1 : -1)) : sign < 0 ? depth : 0;
      return { u, v: breadth * u, base, pull: Math.exp(-(((u - reach) / 0.251) ** 2)), fiber: grain(i) };
    });
    const preview = fillPreview(underlay, id, sign, y);
    const twin = split ? copyPrint(sheet, sheet.querySelector('.plate')) : null;
    const outgoing = [sheet, twin]
      .filter(Boolean)
      .flatMap((layer) => [
        ...layer.querySelectorAll(
          '.masthead,.tools,.room-dock,.path-caption,.service-room:not(.ascending) .room-content,.arrival,.ascent-caption',
        ),
      ]);
    motion = {
      id,
      sign,
      split,
      twin,
      horizontal,
      breadth,
      depth,
      width,
      line,
      preview,
      reach,
      outgoing,
      distance: split ? width * 0.64 : width + 16,
      offset: 0,
      nextOffset: 0,
    };
    world.classList.add('is-scrubbing');
    underlay.hidden = edge.hidden = false;
  }

  function peel(paper, side, p) {
    const { line, split, horizontal, depth } = motion;
    const tension = Math.sin(Math.PI * p);
    const travel = split ? depth * 0.55 : depth + 16;
    const shift = side * p * travel;

    const far = side < 0 ? 0 : depth;
    const bend = Math.min(116, depth * 0.16) * tension;
    const points = line.map(({ base, u, v, pull, fiber }) => {
      const pressure = 0.19 + pull * 0.91 + 0.095 * Math.sin(u * 14 + p * 4);
      const tear = clamp(p * 18) * (4.2 + 3.6 * fiber + 1.6 * Math.sin(u * 51));
      const x = base + side * (bend * pressure + tear);
      const coords = horizontal ? [v, x] : [x, v];
      return { x: x + shift, y: v, clip: px(coords[0]) + 'px ' + px(coords[1]) + 'px' };
    });
    const clip = points.map((point) => point.clip);
    const farSide = px(far) + 'px';
    clip.push(
      ...(horizontal ? ['100% ' + farSide, '0px ' + farSide] : [farSide + ' 100%', farSide + ' 0px']),
    );
    paper.style.clipPath = 'polygon(' + clip.join(',') + ')';
    paper.style.transform = horizontal
      ? 'translate3d(0,' + px(shift) + 'px,0)'
      : 'translate3d(' + px(shift) + 'px,0,0)';

    function stroke(offset, color, weight) {
      ctx.beginPath();
      for (const pt of points) ctx.lineTo(pt.x + side * offset, pt.y);
      ctx.lineWidth = weight;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    // A broad curl on the lit side, an occlusion shadow in the open gap.
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.globalAlpha = clamp(p * 17);
    for (const [width, alpha] of [
      [86, '#1c0e0b12'],
      [46, '#1c0b041c'],
      [18, '#220f0c42'],
    ]) {
      stroke(-width * 0.29, alpha, width);
    }
    const curl = Math.max(0.5, Math.min(48, depth * 0.05) * tension);
    stroke(curl * 0.47, '#ffe8b331', curl);
    stroke(curl * 0.24, '#fff2ca45', curl * 0.58);
    stroke(3, '#8f5425', 5);
    stroke(2, '#f6d397', 3.2);
    stroke(0, '#fff5d2', 1.5);
    ctx.beginPath();
    points.forEach(({ x, y }, i) => {
      const f = line[i].fiber;
      ctx.moveTo(x, y);
      ctx.lineTo(x - side * (3 + f * 6), y + f * 3);
    });
    ctx.lineWidth = 0.82;
    ctx.strokeStyle = '#ffeac7be';
    ctx.stroke();
    ctx.restore();
    return points;
  }

  function thread(a, b, p) {
    const { sign, line } = motion;
    const alpha = clamp(p * 28) * clamp((0.86 - p) * 3);
    if (!alpha) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 1; i < a.length - 1; i += 3) {
      const { x, y } = a[i];
      const fiber = line[i].fiber;
      const tail = 1 - clamp((p - 0.09 + fiber * 0.06) / 0.43);
      const slack = tail * (17 + 14 * fiber);
      ctx.moveTo(x + sign * 5, y - 4);
      if (b && p < 0.05 + 0.1 * (1 - line[i].pull) + fiber * 0.045) {
        ctx.bezierCurveTo(
          x - sign * slack,
          y + 5,
          b[i].x + sign * slack,
          b[i].y + 8,
          b[i].x - sign * 4,
          b[i].y + 3,
        );
      } else {
        ctx.quadraticCurveTo(x - sign * slack, y + 4, x - sign * 3, y + 6 + slack * 0.57);
        if (b) {
          const end = b[i];
          ctx.moveTo(end.x - sign * 4, end.y + 2);
          ctx.quadraticCurveTo(end.x + sign * slack, end.y - 6, end.x + sign * 2, end.y - 6 - slack * 0.37);
        }
      }
    }
    ctx.lineWidth = 2.85;
    ctx.strokeStyle = '#662211';
    ctx.stroke();
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = '#df6434';
    ctx.stroke();
    ctx.restore();
  }

  function paint(offset) {
    const { distance, sign, twin, depth, breadth, width } = motion;
    const p = clamp(Math.abs(offset) / distance);
    motion.offset = offset;
    underlay.style.transform = 'translate3d(' + px(-sign * (1 - p) * width * 0.035) + 'px,0,0)';
    const opacity = String(1 - clamp((p - 0.025) / 0.235));
    for (const node of motion.outgoing) node.style.opacity = opacity;
    motion.preview.scrub(p);
    ctx.clearRect(0, 0, depth, breadth);
    const first = peel(sheet, sign, p);
    const second = twin && peel(twin, -sign, p);
    thread(first, second, p);
  }

  return {
    update(position) {
      if (reducedMotion.matches || !ctx) return;
      if (motion?.id !== position.id) prepare(position);
      motion.nextOffset = motion.sign * clamp(position.distance, 0, motion.distance);
      if (inputFrame !== undefined) return;
      inputFrame = requestAnimationFrame(() => {
        inputFrame = undefined;
        paint(motion.nextOffset);
      });
    },
    grab() {
      if (settleFrame === undefined) return 0;
      cancelAnimationFrame(settleFrame);
      settleFrame = undefined;
      motion.nextOffset = motion.offset;
      return motion.offset;
    },
    settle(commit, velocity, finish) {
      if (!motion || reducedMotion.matches) {
        reset();
        if (commit) finish();
        return;
      }
      cancelAnimationFrame(inputFrame);
      inputFrame = undefined;
      cancelAnimationFrame(settleFrame);
      const from = motion.nextOffset;
      const to = commit ? motion.sign * motion.distance : 0;
      const delta = to - from;
      const duration = commit ? 260 + (420 * Math.abs(delta)) / motion.distance : 235;
      const tangent = delta ? clamp((velocity * duration) / delta, -0.2, 2.45) : 0;
      if (motion.offset !== from) paint(from);
      let start, lastPaint;
      function advance(now) {
        start ??= now;
        const t = clamp((now - start) / duration);
        const p = t * t * (3 - 2 * t) + tangent * t * (1 - t) ** 2;
        if (!compactRendering || lastPaint === undefined || now - lastPaint >= 30 || t === 1) {
          paint(from + p * delta);
          lastPaint = now;
        }
        if (t < 1) settleFrame = requestAnimationFrame(advance);
        else {
          const studio = commit ? motion.preview.take() : undefined;
          reset();
          if (commit) finish(studio);
        }
      }
      settleFrame = requestAnimationFrame(advance);
    },
    reset,
  };
}
