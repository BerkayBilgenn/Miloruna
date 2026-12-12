const limit = (value, min, max) => Math.min(max, Math.max(min, value));

export function directionDrag(
  surface,
  {
    allowed = () => true,
    accept = () => true,
    keyboard = () => true,
    begin = () => 0,
    preview,
    release,
    select,
    tap,
    inspect,
  },
) {
  let pointer;

  function reset() {
    pointer = undefined;
    surface.classList.remove('is-dragging', 'is-inspecting');
  }

  function sample(event) {
    const movement = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    const dx = movement + pointer.offset;
    const distance = Math.abs(dx);
    pointer.moved ||= Math.hypot(movement, dy) > 8;
    if (distance <= (pointer.horizontal ? 4 : 7)) return null;
    if (!pointer.horizontal) {
      if (distance <= Math.abs(dy) * 0.87) return null;
      pointer.horizontal = true;
      surface.classList.add('is-dragging');
    }
    const direction = dx < 0 ? 'left' : 'right';
    return allowed(direction) ? { direction, distance, startY: pointer.y, startX: pointer.x } : null;
  }

  // Lock the first intentional direction. A vertical movement over an
  // interactive part of the print seeks its timeline, even if it later arcs.
  function inspectObject(event) {
    if (!inspect || pointer.horizontal) return false;
    const dy = pointer.y - event.clientY;
    if (!pointer.object && Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(event.clientX - pointer.x) * 1.18) {
      pointer.object = inspect(pointer.x, pointer.y);
      if (pointer.object) surface.classList.add('is-inspecting');
    }
    if (!pointer.object) return false;
    pointer.object.move(dy);
    return true;
  }

  function track(event, now) {
    const dx = event.clientX - pointer.lastX;
    if (!dx) return;
    const elapsed = now - pointer.lastAt;
    const speed = dx / Math.max(8, elapsed);
    pointer.speed = elapsed > 75 ? speed : 0.48 * pointer.speed + 0.52 * speed;
    pointer.lastX = event.clientX;
    pointer.lastAt = now;
  }

  function show(sample) {
    if (sample || pointer.sample) preview(sample);
    pointer.sample = sample;
  }

  surface.addEventListener('dragstart', (event) => event.preventDefault());

  surface.addEventListener('pointerdown', (event) => {
    if (pointer || !event.isPrimary || event.button !== 0 || event.metaKey || event.ctrlKey) return;
    if (!accept(event)) return;
    const offset = begin();
    pointer = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      lastX: event.clientX,
      lastAt: performance.now(),
      speed: 0,
      offset,
      horizontal: !!offset,
      moved: false,
    };
    if (offset) pointer.sample = sample(event);
    surface.setPointerCapture(event.pointerId);
  });

  surface.addEventListener('pointermove', (event) => {
    if (pointer?.id !== event.pointerId) return;
    if (inspectObject(event)) return;
    track(event, performance.now());
    show(sample(event));
  });

  surface.addEventListener('pointerup', (event) => {
    if (pointer?.id !== event.pointerId) return;
    if (inspectObject(event)) {
      pointer.object.release();
      reset();
      return;
    }
    const now = performance.now();
    track(event, now);
    const final = sample(event);
    show(final);
    const velocity = pointer.speed * limit(1 - (now - pointer.lastAt) / 88, 0, 1);
    const didTap = !final && !pointer.moved && !pointer.horizontal && !pointer.offset;
    reset();
    if (!final) {
      if (didTap) tap?.(event);
      return;
    }
    const threshold = limit(surface.clientWidth * 0.12, 34, 96);
    const alongSwipe = final.direction === 'left' ? -velocity : velocity;
    const committed = final.distance >= threshold || (final.distance > 24 && alongSwipe > 0.58);
    release({ ...final, velocity }, committed);
  });

  function cancel(event) {
    if (pointer?.id !== event.pointerId) return;
    pointer.object?.cancel();
    const last = pointer.sample;
    reset();
    if (last) release(last, false);
  }

  surface.addEventListener('pointercancel', cancel);
  surface.addEventListener('lostpointercapture', cancel);
  surface.addEventListener('keydown', (event) => {
    if (event.altKey || event.metaKey || event.ctrlKey || !keyboard(event)) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const direction = event.key === 'ArrowLeft' ? 'left' : 'right';
    if (!allowed(direction)) return;
    event.preventDefault();
    select(direction);
  });
}
