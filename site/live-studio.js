import { compactRendering, canvasDensity } from './render-quality.js?v=living-28';
import { drawClimb, moonlight } from './climb.js?v=living-28';
import { wetLens } from './wet-lens.js?v=living-28';
import { smooth, createPassage, waterLevel } from './water-passage.js?v=living-28';
import { paintArchitecture } from './architecture.js?v=living-28';

export function sizeCanvas(canvas, width, height) {
  const density = canvasDensity(width, height);
  canvas.width = Math.max(1, Math.round(width * density));
  canvas.height = Math.max(1, Math.round(height * density));
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  // Hardware bilinear sampling keeps motion smooth at native image scale.
  ctx.imageSmoothingEnabled = true;
  return ctx;
}

export function createStudio(id, assets, world, motion) {
  const canvas = document.createElement('canvas');
  canvas.className = 'live-studio';
  canvas.setAttribute('aria-hidden', 'true');
  const scene = {
    id,
    assets,
    compact: compactRendering,
    image: assets[id],
    time: 0,
    waterClock: 0,
    entry: 1,
    hover: 0,
    progress: 0,
    running: false,
    room: true,
  };
  let width, height, ctx, scale, left, top;
  let x = 0,
    y = 0,
    aimX = 0,
    aimY = 0,
    aimHover = 0,
    side = 1,
    origin = 0.5;
  // The appointment example and the trip to the islands have separate timelines.
  let extraFlow = 0, passage = 0, dive, droplets;
  let mechanism, bridge, graphics;
  let useDrawing = false;
  let lastFrame, copy, landingBottom;
  function renderStair(t) {
    if (id !== 'product' || !assets.ascent || useDrawing || motion.matches) {
      if (graphics) graphics.canvas.hidden = true;
      return false;
    }
    graphics = assets.ascent;
    const p = scene.progress;
    if (!graphics.canvas.isConnected) canvas.after(graphics.canvas);
    if (p >= graphics.crossing) {
      graphics.canvas.hidden = true;
      moonlight(ctx, scene, width, height, x, y, p);
      return true;
    }
    if (width < height && landingBottom === undefined && copy) {
      landingBottom = (copy.offsetTop + copy.offsetHeight + 16) / height;
    }
    lastFrame = [width, height, p, t, x, y, scene.entry, landingBottom];
    if (!graphics.render(...lastFrame)) {
      graphics.canvas.hidden = true;
      return false;
    }
    if (p > 0.57) moonlight(ctx, scene, width, height, x, y, p);
    graphics.canvas.hidden = false;
    return true;
  }

  function resize() {
    const w = world.clientWidth,
      h = world.clientHeight;
    if (width === w && height === h) return;
    width = w;
    height = h;
    landingBottom = undefined;
    ctx = sizeCanvas(canvas, w, h);
  }

  function draw(now, delta) {
    const portrait = width < height;
    scene.lowSun = !portrait && height < 620;
    const t = motion.matches ? 0 : now * 0.001;
    const inertia = motion.matches ? 1 : 1 - Math.exp(-delta * 0.008);
    x += (aimX - x) * inertia;
    y += (aimY - y) * inertia;
    scene.hover += (aimHover - scene.hover) * inertia;
    scene.time = t;
    if (scene.flight && t - scene.flight.time > 4.7) scene.flight = undefined;
    // The lens is completely submerged during the change of backdrop.
    if (passage > 0 && passage < .94) dive ??= createPassage(assets);
    if (passage >= .39) {
      if (mechanism) mechanism.hidden = true;
      const frame = passage > .665
        ? moonlight(ctx, scene, width, height, x, y, passage)
        : [0, 0, 1, 1];
      // Draw the wet lens underneath the moving waterline. The beads keep
      // draining on scene time even after the camera stops at the islands.
      if (droplets && (motion.matches ||
          !droplets(ctx, assets.moon, frame, width, height, t, waterLevel(passage)))) {
        droplets = undefined;
      }
      if (passage < .94) dive(ctx, width, height, t, passage, frame);
      return;
    }
    extraFlow += delta * .001 * (1.46 * Math.sin(scene.progress * Math.PI) + .68 * smooth(0, .26, passage));
    scene.waterClock = t + extraFlow + scene.entry * 0.94;
    if (renderStair(t)) return;
    const climbing = id === 'product' && scene.progress > 0;
    if (climbing && scene.progress >= 0.145) {
      bridge = undefined;
      drawClimb(ctx, scene, width, height, x, y);
      return;
    }
    const travel = 1 - scene.entry;
    // Pull the viewpoint from the aperture to the vanishing point of each room.
    const portion = height < 670 ? 0.61 : 0.68;
    const windowHeight = portrait ? height * portion : height;
    const span = Math.max(width / 1440, windowHeight / 960);
    scale =
      Math.min(span, windowHeight / 875) *
      (1.002 + 0.047 * scene.entry + 0.013 * Math.sin(scene.progress * Math.PI));
    left = portrait
      ? width * 0.5 - scale * (id === 'growth' ? 902 : 950)
      : (width - 1440 * scale) * (span > scale ? 1 : 0.72);
    top = (portrait ? height * (1 - portion) : 0) + (windowHeight - 960 * scale) * 0.59;
    left += -side * travel * width * 0.057 - x * width * 0.007 + 2.4 * Math.sin(t * 0.43);
    top += travel * height * (origin - 0.5) * 0.07 - y * height * 0.007 + 2.4 * Math.sin(t * 0.36);
    // Keep the right and lower edges inside the image at tablet aspect ratios.
    left = Math.max(width - 1440 * scale + 0.25, left);
    top = Math.max(height - 960 * scale + 0.25, top);
    if (!portrait) top = Math.min(0, top);
    // Lower the eye towards the lit pool at the foot of the current.
    // Perspective closes the last distance faster as the lens meets the water.
    if (passage > 0) {
      const approach = smooth(0, .345, passage);
      const ax = left + scale * 565, ay = top + scale * 659;
      scale /= 1 - .675 * approach;
      left = ax + (width * .45 - ax) * approach - scale * 565;
      top = ay + (height * .39 - ay) * approach - scale * 659;
      top = Math.max(height - 960 * scale, top);
    }
    if (climbing) {
      // Start on the red thread under the user's hand, then align it
      // with the central inlay of the first three-dimensional step.
      const approach = scene.progress / 0.145;
      const zoom = 1 + approach * approach * 1.42;
      const ax = left + scale * 997,
        ay = top + scale * 677;
      scale *= zoom;
      left = ax + (width * 0.5 - ax) * approach - scale * 997;
      top = ay + (height * 0.71 - ay) * approach - scale * 677;
    }
    ctx.fillStyle = id === 'growth' ? '#13251f' : '#ebd4b1';
    ctx.fillRect(0, 0, width, height);
    // On extra-wide screens extend the unoccupied side without enlarging
    // the scene past the point where one of the reservoirs gets cropped.
    if (left > 0) {
      ctx.save();
      ctx.translate(left, top);
      ctx.scale(-1, 1);
      ctx.drawImage(
        scene.image,
        0,
        0,
        Math.min(310, left / scale),
        scene.image.height,
        -1,
        0,
        left + 2,
        960 * scale,
      );
      ctx.restore();
    }
    if (id === 'growth' && assets.spin && !motion.matches) {
      const angle = scene.progress * Math.PI * 2.8 - travel * 2.4 + 0.19 * scene.hover
        + smooth(0, .27, passage) * Math.PI * 1.15;
      const next = assets.spin(angle, scene.running ? 1 : scene.hover * 0.8);
      if (next && mechanism !== next) {
        mechanism = next;
        mechanism.className = 'mechanism';
        canvas.after(mechanism);
      }
      if (next) {
        // Composite the live GL layer directly. Copying a 3D drawing buffer
        // into a 2D context on each frame can force a GPU readback.
        mechanism.style.opacity = 1 - smooth(.165, .25, passage);
        const size = (182 * scale) / next.width;
        mechanism.style.transform =
          'matrix(' + size + ',0,0,' + size + ',' + (left + 857 * scale) + ',' + (top + 467 * scale) + ')';
      }
      scene.liveWheel = !!next;
    } else scene.liveWheel = false;
    if (mechanism) mechanism.hidden = !scene.liveWheel;
    ctx.save();
    ctx.translate(left, top);
    ctx.scale(scale, scale);
    paintArchitecture(ctx, climbing ? { ...scene, progress: 0, running: false } : scene);
    ctx.restore();
    if (passage > 0) {
      dive(ctx, width, height, t, passage, [left / width, top / height, 1440 * scale / width, 960 * scale / height]);
    }
    if (climbing && scene.progress > 0.038) {
      // Composite entire scenes so the birds and handmade lower stairs
      // remain visible throughout the approach, including in reverse.
      if (!bridge || bridge.width !== canvas.width || bridge.height !== canvas.height) {
        bridge = document.createElement('canvas');
        sizeCanvas(bridge, width, height);
      }
      const blend = (scene.progress - 0.038) / 0.107;
      drawClimb(bridge.getContext('2d'), scene, width, height, x, y);
      ctx.globalAlpha = blend * blend * (3 - 2 * blend);
      ctx.drawImage(bridge, 0, 0, width, height);
      ctx.globalAlpha = 1;
    } else if (!climbing) bridge = undefined;
  }
  return {
    resize,
    draw,
    get animating() {
      return !compactRendering || !!(droplets || scene.flight) || (id === 'growth' && passage === 0);
    },
    snapshot() {
      if (!graphics || graphics.canvas.hidden || !lastFrame) return canvas;
      // WebGL's drawing buffer is discarded after presenting each frame.
      // Repaint once for the page curl instead of preserving every frame.
      const still = document.createElement('canvas');
      still.width = canvas.width;
      still.height = canvas.height;
      const paint = still.getContext('2d');
      paint.drawImage(canvas, 0, 0);
      graphics.render(...lastFrame);
      paint.drawImage(graphics.canvas, 0, 0, still.width, still.height);
      return still;
    },
    mount(section) {
      copy = section.querySelector('.room-content');
      landingBottom = undefined;
      resize();
      section.querySelector('.room-art').append(canvas);
      if (mechanism) canvas.after(mechanism);
      if (graphics) canvas.after(graphics.canvas);
    },
    hide() {
      passage = 0;
      droplets = undefined;
      scene.flight = undefined;
      copy = undefined;
      canvas.remove();
      graphics?.canvas.remove();
      mechanism?.remove();
      x = y = aimX = aimY = aimHover = scene.hover = 0;
    },
    scrub(progress, sign, start) {
      scene.entry = progress;
      side = sign;
      origin = start;
    },
    aim(u, v, over) {
      aimX = motion.matches ? 0 : u;
      aimY = motion.matches ? 0 : v;
      aimHover = over ? 1 : 0;
    },
    hit(px, py) {
      if (this.journey > 0) return true;
      if (graphics && !graphics.canvas.hidden) return graphics.hit(px / width, py / height);
      const a = (px - left) / scale,
        b = (py - top) / scale;
      if (id === 'growth')
        return (
          Math.hypot(a - 948, (b - 558) * 1.24) < Math.max(91, 32 / scale) ||
          (a > 645 && a < 1170 && Math.abs(b - 703) < 26) ||
          (Math.abs(a - 1255) < 25 && b > 295 && b < 559)
        );
      return (
        (a > 560 && a < 1190 && b > 310 && b < 590) ||
        (a > 727 && a < 1160 && b >= 590 && b < 958) ||
        (a > 1090 && a < 1295 && b > 85 && b < 329) ||
        (a > 555 && a < 972 && b > 138 && b < 310)
      );
    },
    releaseFlock(px, py) {
      if (this.journey === 1 && !motion.matches) {
        scene.flight = { time: scene.time, u: px / width, v: py / height };
      }
    },
    get journey() {
      return id === 'product' ? scene.progress : passage;
    },
    setJourney(progress) {
      if (id === 'product') this.setProgress(progress, progress > 0 && progress < 1);
      else {
        if (motion.matches || progress <= .665) droplets = undefined;
        else if (passage <= .665) droplets = wetLens(width, compactRendering);
        passage = progress;
        if (progress < 1) scene.flight = undefined;
      }
    },
    get progress() {
      return scene.progress;
    },
    setProgress(progress, running) {
      if (id === 'product' && progress === 0) useDrawing = false;
      if (id === 'product' && progress > 0 && !assets.ascent) useDrawing = true;
      if (progress < 1) scene.flight = undefined;
      scene.progress = progress;
      scene.running = running;
    },
  };
}
