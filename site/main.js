import { compactRendering } from './render-quality.js?v=living-28';
import { clamp, createStage, draw, gripAt, loadPlate } from './scene.js?v=living-28';
import { services, details } from './services.js?v=living-29';
import { turnPage } from './page-turn.js?v=living-28';
import { directionDrag } from './direction-drag.js?v=living-20';
import { createSheetDrag } from './sheet-drag.js?v=living-28';
import { createStudio } from './live-studio.js?v=living-28';

import { pages, updatePage } from './pages.js?v=living-29';

const world = document.querySelector('#world');
const sheet = document.querySelector('#scene-sheet');
const dragWorld = document.querySelector('#drag-world');
const dragEdge = document.querySelector('#drag-edge');
const figure = document.querySelector('#print');
const canvas = document.querySelector('#plate');
const intro = document.querySelector('.intro');
const tools = document.querySelector('.tools');
const paths = document.querySelector('#paths');
const experience = document.querySelector('#experience');
const demo = document.querySelector('#demo');
const demoLabel = demo.querySelector('span');
const demoTitle = demoLabel.textContent;
const processPanel = document.querySelector('#process');
const processTrack = processPanel.querySelector('.process-track');
const processCopy = processPanel.querySelector('.process-copy');
const room = document.querySelector('#service-room');
const turnCanvas = document.querySelector('#page-turn');
// Direct visits get the right h1 at build time. Match it during scene navigation too.
function setSceneHeadings(inRoom) {
  for (const [id, primary] of [['title', !inRoom], ['service-title', inRoom]]) {
    const heading = document.getElementById(id);
    const tag = primary ? 'h1' : 'h2';
    if (heading.localName === tag) continue;
    const replacement = document.createElement(tag);
    for (const { name, value } of heading.attributes) replacement.setAttribute(name, value);
    replacement.append(...heading.childNodes);
    heading.replaceWith(replacement);
  }
}
const nextRoom = document.querySelector('#room-cross');
const roomBack = document.querySelector('#room-back');
const stitch = document.querySelector('#stitch');
const skipIntro = document.querySelector('#skip-intro');
const reset = document.querySelector('#reset');
const share = document.querySelector('#share');
const homeLink = document.querySelector('#home-link');
const contact = document.querySelector('#contact');
const contactDialog = document.querySelector('#contact-dialog');
const dialogs = [...document.querySelectorAll('dialog')];
const dialogOpen = () => dialogs.some(dialog => dialog.open);
const detailCopy = document.querySelector('#detail-copy');
const shareDialog = document.querySelector('#share-dialog');
const shareStatus = document.querySelector('#share-status');
const shareLink = document.querySelector('#share-link');
const savePrint = document.querySelector('#save-print');
const sceneStatus = document.querySelector('#scene-status');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const origin = { x: 0.62, open: 0 };
const target = { ...origin };
const view = { ...origin };
const url = new URL(location.href);
const openInLink = url.searchParams.get('aciklik');
const xInLink = url.searchParams.get('ip');
if (openInLink && xInLink && Number.isFinite(+openInLink) && Number.isFinite(+xInLink)) {
  target.open = view.open = clamp(+openInLink);
  target.x = view.x = clamp(+xInLink, 0.1, 0.9);
}

const images = {};
let stage;
let frame;
let seamMotion;
let needsPaint = true;
let previousRevealed;
let measuredWidth;
let measuredHeight;
let gripRadiusX;
let gripRadiusY;
let gripTransform;
let activeRoom;
let cancelPageTurn;
let studio;
let previewStudio;
let lastPaint = 0;
let pendingRoute = 0;
let initialized = false;
let playing;
let currentStep = -1;
const studios = new Map();
const sheetDrag = createSheetDrag(world, sheet, dragWorld, dragEdge, fillGesturePreview, reducedMotion);

function restingX() {
  return stage?.portrait ? 0.49 : origin.x;
}

function measure() {
  const width = world.clientWidth;
  const height = world.clientHeight;
  if (!width || !height) return;
  const changed = measuredWidth !== width || measuredHeight !== height;
  if (changed) {
    sheetDrag.reset();
    measuredWidth = width;
    measuredHeight = height;
    studio?.resize();
  }
  if (images.face && (changed || !stage)) {
    gripRadiusX = stitch.offsetWidth / 2;
    gripRadiusY = stitch.offsetHeight / 2;
    stage = createStage(canvas, images, width, height);
    stage.clearance = intro.offsetTop + intro.offsetHeight + 22;
    if (view.open === 0 && target.open === 0) view.x = target.x = restingX();
    figure.classList.add('ready');
  }
  if (changed) needsPaint = true;
  schedule();
}

function paint(now = performance.now()) {
  draw(stage, view, reducedMotion.matches ? 0 : now * 0.001);
  intro.style.opacity = String(1 - clamp((view.open - 0.02) / 0.43));
  intro.style.transform = reducedMotion.matches
    ? ''
    : `translateY(${-view.open * measuredHeight * 0.22}px)`;
  const grip = gripAt(stage, view);
  const x = clamp(grip.x - gripRadiusX, 12, measuredWidth - 2 * gripRadiusX - 12);
  const y = grip.y - gripRadiusY;
  const transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
  if (transform !== gripTransform) {
    stitch.style.transform = transform;
    gripTransform = transform;
  }

  const revealed = view.open >= 0.96 && target.open >= 0.96;
  if (revealed !== previousRevealed) {
    world.classList.toggle('is-crossed', revealed);
    paths.hidden = !revealed;
    tools.hidden = !revealed;
    intro.inert = revealed || !!activeRoom;
    if (revealed && document.activeElement === skipIntro) {
      paths.querySelector('a').focus({ preventScroll: true });
    }
    skipIntro.hidden = revealed;
    sceneStatus.textContent = revealed ? 'Siteler ve Otomasyonlar açıldı.' : '';
    previousRevealed = revealed;
  }
  stitch.style.opacity = seamMotion ? String(1 - clamp(view.open * 6)) : '1';
}

function tick(time) {
  frame = undefined;
  if (document.hidden || previewStudio || dialogOpen()) return;
  const delta = Math.min(90, Math.max(0, time - lastPaint));
  if (activeRoom) {
    const interval = reducedMotion.matches ? 0 : compactRendering ? (playing ? 31 : 61) : (playing ? 15 : 31);
    if (needsPaint || delta >= interval) {
      if (playing && !reducedMotion.matches) {
        if (playing.manual && playing.target !== undefined) followHand(delta);
        else if (!playing.manual) advanceExperience(time);
      }
      studio.draw(time, delta);
      lastPaint = time;
      needsPaint = false;
    }
  } else if (stage) {
    if (seamMotion) {
      const t = reducedMotion.matches ? 1 : clamp((time - seamMotion.start) / seamMotion.duration);
      const eased = t * t * (3 - 2 * t) + seamMotion.slope * t * (1 - t) ** 2;
      for (const key of ['open', 'x']) {
        view[key] = seamMotion[key] + (target[key] - seamMotion[key]) * eased;
      }
      if (t >= 1) seamMotion = undefined;
      needsPaint = true;
    }
    if (needsPaint || delta >= 32) {
      paint(time);
      needsPaint = false;
      lastPaint = time;
    }
  }
  schedule();
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) lastPaint = performance.now();
  schedule();
});
for (const dialog of dialogs) dialog.addEventListener('close', schedule);

function schedule() {
  if (!initialized || (!stage && !activeRoom) || document.hidden || frame !== undefined
    || previewStudio || dialogOpen()) return;
  const animate = !reducedMotion.matches && (activeRoom
    ? playing || studio.animating
    : seamMotion || !compactRendering);
  if (needsPaint || animate) frame = requestAnimationFrame(tick);
}

function change(x, open) {
  target.x = clamp(x, 0.1, 0.9);
  target.open = clamp(open);
  const distance = Math.abs(target.open - view.open);
  needsPaint = true;
  if (reducedMotion.matches || distance < 0.001) {
    seamMotion = undefined;
    Object.assign(view, target);
  } else {
    seamMotion = {
      ...view,
      start: performance.now(),
      duration: 270 + 470 * distance,
      slope: distance > 0.94 ? 0.45 : 1.35,
    };
  }
  schedule();
}

function closeSeam() {
  change(restingX(), 0);
  const current = new URL(location.href);
  if (current.searchParams.has('ip') || current.searchParams.has('aciklik')) {
    current.searchParams.delete('ip');
    current.searchParams.delete('aciklik');
    history.replaceState(null, '', current);
  }
}

function canScrollOverview() {
  return stage && !activeRoom && !previewStudio && !dialogOpen();
}

function scrollOverview(down) {
  if (!canScrollOverview() || paths.classList.contains('is-dragging')) return;
  if (down && target.open < 1) {
    const request = ++pendingRoute;
    if (images.product && images.growth) change(target.x, 1);
    else loadOverview().then(() => {
      if (pendingRoute === request && canScrollOverview()) change(target.x, 1);
    }).catch(sceneLoadFailed);
  } else if (!down) {
    pendingRoute++;
    if (target.open > 0) closeSeam();
  }
}

// Accumulate small trackpad deltas, ignoring sideways gestures and pinch zoom.
let wheelAmount = 0;
let lastWheel = 0;
world.addEventListener('wheel', (event) => {
  if (event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY) || !canScrollOverview()) return;
  if (event.timeStamp - lastWheel > 180 || event.deltaY * wheelAmount < 0) wheelAmount = 0;
  lastWheel = event.timeStamp;
  wheelAmount += event.deltaY * (event.deltaMode === 0 ? 1 : 32);
  if (Math.abs(wheelAmount) >= 18) {
    scrollOverview(wheelAmount > 0);
    wheelAmount = 0;
  }
}, { passive: true });

let touchStart;
world.addEventListener('touchstart', (event) => {
  if (canScrollOverview() && event.touches.length === 1 && !event.target.closest('button')) {
    touchStart = event.touches[0];
  } else {
    touchStart = null;
  }
}, { passive: true });
world.addEventListener('touchend', (event) => {
  if (!touchStart) return;
  const dx = touchStart.clientX - event.changedTouches[0].clientX;
  const dy = touchStart.clientY - event.changedTouches[0].clientY;
  touchStart = null;
  if (Math.abs(dy) > 32 && Math.abs(dy) > Math.abs(dx) * 1.25) scrollOverview(dy > 0);
}, { passive: true });

window.addEventListener('keydown', (event) => {
  if (!canScrollOverview() || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === ' ' && event.target.closest('button, a')) return;
  if (['ArrowDown', 'PageDown', ' '].includes(event.key)) {
    event.preventDefault();
    scrollOverview(true);
  } else if (['ArrowUp', 'PageUp'].includes(event.key)) {
    event.preventDefault();
    scrollOverview(false);
  }
});
skipIntro.addEventListener('click', () => scrollOverview(true));
function resetHome(event) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (activeRoom || previewStudio || routeInURL()) return;
  event.preventDefault();
  pendingRoute++;
  closeSeam();
  homeLink.focus({ preventScroll: true });
}
homeLink.addEventListener('click', resetHome);
reset.addEventListener('click', resetHome);

function overviewInert(inert) {
  for (const region of [figure, paths, tools]) region.inert = inert;
  intro.inert = inert || !paths.hidden;
}

const otherRoom = (id) => (id === 'product' ? 'growth' : 'product');
function routeInURL() {
  const path = location.pathname.replace(/\/$/, '');
  const match = Object.keys(services).find(id => pages[id].path === path);
  if (match) return match;
  const route = new URL(location.href).searchParams.get('rota');
  if (Object.hasOwn(services, route)) return route;
  return Object.keys(services).find((id) => services[id].slug === route);
}

function writeRoute(id) {
  const current = new URL(location.href);
  const path = pages[id ?? 'home'].path;
  if (current.pathname === path && !current.searchParams.has('rota')) return;
  current.pathname = path;
  current.hash = '';
  for (const key of ['rota', 'ip', 'aciklik']) current.searchParams.delete(key);
  if (!id) {
    current.searchParams.set('aciklik', '1.000');
    current.searchParams.set('ip', target.x.toFixed(3));
  }
  history.pushState(null, '', current);
}

// A single clock drives the narrative, water, valve and lit section of pipe.
// Selecting a step interrupts playback and holds the mechanism there.
const duration = 5400;
const arrival = room.querySelector('.arrival');
const caption = room.querySelector('.ascent-caption');
const landing = room.querySelector('.room-content');

function resetJourney(section) {
  section.classList.remove('ascending', 'beyond', 'night');
  section.removeAttribute('aria-label');
  if (section === room) section.setAttribute('aria-labelledby', 'service-title');
  section.style.removeProperty('--veil');
  section.style.removeProperty('--sky-shade');
  section.querySelector('.arrival').hidden = true;
  section.querySelector('.ascent-caption').hidden = true;
  section.querySelector('.room-content').inert = false;
}

function seekJourney(p) {
  const done = p >= 1;
  const climbing = p > 0;
  studio.setJourney(p);
  if (!climbing) {
    if (room.classList.contains('ascending')) resetJourney(room);
    return;
  }
  if (!room.classList.contains('ascending') || room.classList.contains('beyond') !== done) {
    room.classList.add('ascending');
    room.removeAttribute('aria-labelledby');
    const location = activeRoom === 'growth' ? 'sarnıç' : 'merdiven';
    room.setAttribute('aria-label', services[activeRoom].title + (done ? ', ay ışıklı adalar' : ', ' + location));
    landing.inert = true;
  }
  room.classList.toggle('night', p > 0.725);
  if (activeRoom === 'growth') room.style.setProperty('--sky-shade', clamp((p - 0.725) / 0.24).toFixed(3));
  room.classList.toggle('beyond', done);
  const veil = clamp(1 - p / 0.096);
  room.style.setProperty('--veil', veil.toFixed(3));
  caption.hidden = activeRoom !== 'product' || playing?.goal === 0 || p < 0.14 || p > 0.715;
  if (!caption.hidden) {
    const step = Math.min(2, Math.floor((p - 0.14) / 0.21));
    const text = services.product.captions[step];
    if (currentStep !== step) {
      caption.querySelector('.ascent-stage').textContent = text;
      currentStep = step;
    }
    caption.style.setProperty('--travel', clamp((p - 0.14) / 0.575));
  }
  arrival.hidden = !done;
}

// Filter touch jitter and bound the camera speed on quick flicks.
function followHand(dt) {
  const difference = playing.target - studio.journey;
  if (!difference) return;
  const limit = dt * 0.00072;
  const step = clamp(difference * (1 - Math.exp(-dt / 48)), -limit, limit);
  seekJourney(Math.abs(difference) < 0.0008 ? playing.target : clamp(studio.journey + step));
}

// Slow the camera on the landing, then let the lunar panorama settle at
// its own pace. The same speed profile applies when a drag is released.
function landingWeight(progress) {
  const t = clamp((progress - 0.51) / 0.39);
  return Math.sin(Math.PI * t) ** 2;
}

function travelTo(goal, momentum = 0) {
  if (goal === studio.journey && !playing) return;
  stopPlayback();
  playing = { last: performance.now(), goal, momentum };
  advanceJourney(playing.last);
  schedule();
}

function advanceJourney(now) {
  const { goal, last, momentum } = playing;
  const dt = clamp(now - last, 0, 100);
  playing.last = now;
  // A full ascent takes ~8.7s, with most of the extra time at the door.
  const onStairs = activeRoom === 'product';
  const landing = onStairs ? landingWeight(studio.journey) : 0;
  const forward = onStairs ? 6500 + 11400 * landing : 8200;
  const reverse = onStairs ? 3400 + 5000 * landing : 4300;
  const pace = goal ? forward : reverse;
  playing.momentum *= Math.exp(-dt / 210);
  const step = dt / pace + (momentum - playing.momentum) * 0.107 * (1 - landing);
  const remaining = goal - studio.journey;
  if (!reducedMotion.matches && Math.abs(remaining) > step) {
    seekJourney(studio.journey + Math.sign(remaining) * step);
    return;
  }
  stopPlayback();
  seekJourney(goal);
  needsPaint = true;
  const end = goal ? arrival.querySelector('h2') : room.querySelector('#service-title');
  if (
    !dialogOpen() &&
    !previewStudio &&
    (document.activeElement === document.body || room.contains(document.activeElement))
  )
    end.focus({ preventScroll: true });
  sceneStatus.textContent = goal
    ? 'E-posta ve Instagram bağlantıları açıldı.'
    : services[activeRoom].title + ' sayfasına döndün.';
}
arrival.querySelector('.descend').addEventListener('click', () => travelTo(0));
window.addEventListener('keydown', (event) => {
  if (
    !activeRoom ||
    previewStudio ||
    playing?.manual ||
    dialogOpen() ||
    event.repeat ||
    event.altKey ||
    event.metaKey ||
    event.ctrlKey
  )
    return;
  if (event.key === 'ArrowUp' && studio.journey < 1) {
    event.preventDefault();
    startJourney();
  } else if ((event.key === 'ArrowDown' || event.key === 'Escape') && studio.journey > 0) {
    event.preventDefault();
    travelTo(0);
  }
});
function displayStep(index) {
  if (index === currentStep) return;
  currentStep = index;
  const [title, detail] = services[activeRoom].steps[index];
  processCopy.querySelector('strong').textContent = title;
  processCopy.querySelector('p').textContent = detail;
  Array.from(processTrack.children).forEach((button, i) => {
    button.classList.toggle('passed', i < index);
    if (i === index) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  if (!reducedMotion.matches)
    processCopy.animate(
      [
        { opacity: 0, transform: 'translateY(5px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 200, easing: 'cubic-bezier(.23,1,.32,1)' },
    );
}

function stopPlayback() {
  clearTimeout(playing?.timer);
  playing = undefined;
}

function stopExperience() {
  resetJourney(room);
  stopPlayback();
  currentStep = -1;
  processPanel.hidden = true;
  demoLabel.textContent = demoTitle;
  demo.removeAttribute('aria-disabled');
}

function holdStep(index) {
  stopPlayback();
  studio.setProgress((index + 1) / 3, false);
  displayStep(index);
  demo.removeAttribute('aria-disabled');
  demoLabel.textContent = 'Tekrar izleyin';
  studio.draw(performance.now(), 0);
}

function advanceExperience(time) {
  if (playing.goal !== undefined) return advanceJourney(time);
  const progress = clamp((time - playing.start) / duration);
  if (progress === 1) return holdStep(2);
  if (reducedMotion.matches) {
    studio.setProgress((Math.floor(progress * 3) + 1) / 3, false);
    needsPaint = true;
    playing.timer = setTimeout(
      () => {
        if (!playing) return;
        advanceExperience(performance.now());
        schedule();
      },
      Math.ceil((duration * (Math.floor(progress * 3) + 1)) / 3 - (time - playing.start)) + 1,
    );
  } else studio.setProgress(progress, true);
  displayStep(Math.floor(progress * 3));
}

function startJourney() {
  if (!activeRoom || previewStudio || playing?.goal === 1 || playing?.manual) return;
  if (!images.moon) {
    const request = ++pendingRoute;
    loadMoon().then(() => {
      if (pendingRoute === request) startJourney();
    }).catch(sceneLoadFailed);
    return;
  }
  // A running example can be left at any step, including a paused last step.
  if (!processPanel.hidden) {
    stopExperience();
    studio.setProgress(0, false);
  }
  travelTo(1);
}

function startDemo() {
  if (activeRoom !== 'growth' || studio.journey > 0 || playing || previewStudio) return;
  const service = services[activeRoom];
  currentStep = -1;
  processPanel.hidden = false;
  processTrack.replaceChildren(
    ...service.steps.map(([title], index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', `${index + 1}. adım, ${title}`);
      button.textContent = `0${index + 1}`;
      button.addEventListener('click', () => holdStep(index));
      return button;
    }),
  );

  playing = { start: performance.now() };
  demoLabel.textContent = 'Oynatılıyor…';
  demo.setAttribute('aria-disabled', 'true');
  advanceExperience(playing.start);
  schedule();
}
experience.addEventListener('click', startJourney);
demo.addEventListener('click', startDemo);

function inspectObject(x, y) {
  if (!studio || previewStudio || reducedMotion.matches) return;
  const target = document.elementFromPoint(x, y);
  if (!studio.hit(x, y) || target?.closest('.room-content,.room-dock,.contact-links')) return;
  const original = studio;
  if (activeRoom === 'product' || original.journey > 0) {
    if (!images.moon) return;
    const base = original.journey;
    const distance = Math.min(measuredHeight * 0.56, 540);
    const priorGoal = playing?.goal ?? (base >= 1 ? 1 : 0);
    stopPlayback();
    const session = (playing = { manual: true, target: base });
    return {
      move(dy) {
        if (playing !== session || original !== studio) return;
        session.target = clamp(base + dy / distance);
      },
      release() {
        if (playing !== session) return;
        const delta = session.target - base;
        const goal = Math.abs(delta) < 0.055 ? priorGoal : delta > 0 ? 1 : 0;
        const gap = (session.target - original.journey) * (goal ? 1 : -1);
        travelTo(goal, clamp(gap * 7));
      },
      cancel() {
        if (playing === session) travelTo(priorGoal);
      },
    };
  }
  const base = playing ? original.progress : 0;
  const distance = Math.min(measuredHeight * 0.32, 310);
  if (!playing) startDemo();
  if (!playing) return;
  const session = playing;
  session.manual = true;
  let progress = base;
  return {
    move(dy) {
      if (playing !== session || studio !== original) return;
      progress = clamp(base + dy / distance);
      original.setProgress(progress, true);
      displayStep(Math.min(2, Math.floor(progress * 3)));
    },
    release() {
      if (playing !== session) return;
      session.start = performance.now() - progress * duration;
      session.manual = false;
      if (progress === 1) holdStep(2);
    },
    cancel() {
      if (playing !== session) return;
      stopExperience();
      original.setProgress(0, false);
    },
  };
}

function stopPageTurn() {
  cancelPageTurn?.();
  cancelPageTurn = undefined;
}

function openPageTurn(point) {
  sheetDrag.reset();
  stopPageTurn();
  if (reducedMotion.matches) return;
  const source = activeRoom ? studio.snapshot() : canvas;
  cancelPageTurn = turnPage(turnCanvas, {
    source,
    origin: point,
    width: world.clientWidth,
    height: world.clientHeight,
    finish: () => {
      cancelPageTurn = undefined;
    },
  });
}

function renderRoomLabels(section, id) {
  resetJourney(section);
  const service = services[id];
  const direction = id === 'product' ? 'right' : 'left';
  const otherTitle = services[otherRoom(id)].title;
  section.dataset.service = id;
  section.querySelector('#service-role').textContent = service.title;
  const line = document.createElement('em');
  line.textContent = service.headline[1];
  section.querySelector('#service-title').replaceChildren(service.headline[0] + ' ', line);
  section.querySelector('#service-description').textContent = service.description;
  const example = section.querySelector('#demo');
  example.hidden = id !== 'growth';
  example.removeAttribute('aria-disabled');
  example.querySelector('span').textContent = demoTitle;
  const destination = section.querySelector('.arrival');
  destination.querySelector('.service-description').textContent = service.contact;
  destination.querySelector('.return-label').textContent = service.returnLabel;
  setMailSubject(destination, id);
  section.querySelector('.process').hidden = true;
  const cross = section.querySelector('#room-cross');
  cross.dataset.toward = direction;
  section.querySelector('#room-drag-arrow').textContent = direction === 'right' ? '→' : '←';
  section.querySelector('#room-cross-label').textContent = otherTitle;
  cross.setAttribute('aria-label', `${otherTitle} sahnesine geç`);
}

function fillGesturePreview(container, id, side, originY) {
  const header = sheet.querySelector('.masthead').cloneNode(true);
  const preview = room.cloneNode(true);
  preview.hidden = false;
  preview.classList.remove('is-dragging', 'is-over-object');
  preview.querySelector('.room-art').replaceChildren();
  renderRoomLabels(preview, id);
  preview.removeAttribute('id');
  for (const node of [...header.querySelectorAll('[id]'), ...preview.querySelectorAll('[id]')]) {
    node.removeAttribute('id');
  }
  container.replaceChildren(header, preview);

  const incoming = studios.get(id);
  const copy = preview.querySelector('.room-content');
  const dock = preview.querySelector('.room-dock');
  incoming.mount(preview);
  incoming.setProgress(0, false);
  previewStudio = incoming;
  let taken = false;
  return {
    scrub(progress) {
      incoming.scrub(progress, side, originY);
      const now = performance.now();
      if (now - lastPaint >= 14 || progress === 1 || progress === 0) {
        incoming.draw(now, Math.min(64, now - lastPaint));
        lastPaint = now;
      }
      dock.style.opacity = header.style.opacity = String(clamp((progress - 0.74) / 0.26));
      copy.style.opacity = String(clamp((progress - 0.48) / 0.46));
      copy.style.translate = `${(1 - progress) * -side * 12}% ${(1 - progress) * 16}px`;
    },
    take() {
      taken = true;
      return incoming;
    },
    discard() {
      previewStudio = undefined;
      if (!taken) incoming.hide();
      container.replaceChildren();
      schedule();
    },
  };
}

function showRoom(id, { entered } = {}, write = true) {
  if (!Object.hasOwn(services, id)) return;
  stopPageTurn();
  sheetDrag.reset();
  stopExperience();
  studio?.hide();
  activeRoom = id;
  const service = services[id];
  seamMotion = undefined;
  view.open = target.open = 1;
  world.classList.add('is-room', 'is-crossed');
  room.hidden = false;
  room.classList.remove('is-over-object');
  renderRoomLabels(room, id);
  studio = entered || studios.get(id);
  studio.mount(room);
  studio.scrub(1, 1, 0.5);
  studio.setProgress(0, false);
  studio.draw(performance.now(), 0);
  needsPaint = true;
  schedule();
  loadMoon().catch(() => {});
  idle(() => {
    if (activeRoom === id && !reducedMotion.matches) {
      if (id === 'product') loadStairs();
      else if (!compactRendering) loadValve();
    }
  });
  setSceneHeadings(true);
  detailCopy.innerHTML = details[id];
  updatePage(id);
  overviewInert(true);
  room.querySelector('#service-title').focus({ preventScroll: true });
  sceneStatus.textContent = `${service.title} sayfası açıldı.`;

  if (write) writeRoute(id);
  if (id === 'growth' && location.hash === '#randevu') startDemo();
}

function clearRoom(point = { x: 0.36, y: 0.55 }) {
  openPageTurn(point);
  activeRoom = undefined;
  studio?.hide();
  studio = undefined;
  stopExperience();
  room.hidden = true;
  world.classList.remove('is-room');
  setSceneHeadings(false);
  detailCopy.replaceChildren();
  updatePage();
  sceneStatus.textContent = 'Siteler ve Otomasyonlar açıldı.';
  overviewInert(false);
  seamMotion = undefined;
  if (stage) paint();
  schedule();
}

function fromControl(control) {
  const point = control.getBoundingClientRect();
  const rect = world.getBoundingClientRect();
  return {
    x: clamp((point.left + point.width / 2 - rect.left) / rect.width),
    y: clamp((point.top + point.height / 2 - rect.top) / rect.height),
  };
}

const routeFor = (direction) => (direction === 'left' ? 'product' : 'growth');
const swipe = {
  begin: sheetDrag.grab,
  preview(position) {
    if (!position) {
      sheetDrag.reset();
      return;
    }
    room.classList.remove('is-over-object');
    stopPageTurn();
    const id = routeFor(position.direction);
    if (studios.has(id)) sheetDrag.update({ ...position, id });
    else prepareRoom(id).catch(sceneLoadFailed);
  },
  release(position, committed) {
    const request = ++pendingRoute;
    const id = routeFor(position.direction);
    sheetDrag.settle(committed, position.velocity ?? 0, (entered) => {
      if (request !== pendingRoute) return;
      if (studios.has(id)) showRoom(id, { entered });
      else prepareRoom(id).then(() => {
        if (request === pendingRoute) showRoom(id);
      }).catch(sceneLoadFailed);
    });
  },
};

function selectDirection(direction) {
  if (previewStudio) return;
  const position = { direction, distance: 0, startX: measuredWidth / 2, startY: measuredHeight / 2 };
  swipe.preview(position);
  swipe.release(position, true);
}

directionDrag(paths, {
  ...swipe,
  select: selectDirection,
  tap({ clientX, clientY }) {
    // Pointer capture sends the click to the whole spread. Activate the link under the tap.
    const path = document.elementFromPoint(clientX, clientY)?.closest('[data-route]');
    path?.click();
  },
});

for (const path of paths.querySelectorAll('[data-route]')) {
  path.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (!activeRoom) selectDirection(path.dataset.route === 'product' ? 'left' : 'right');
  });
}

directionDrag(room, {
  ...swipe,
  allowed: (direction) => direction === nextRoom.dataset.toward,
  inspect: inspectObject,
  accept: ({ target }) => !target.closest('button, a, input'),
  keyboard: ({ target }) => nextRoom.contains(target),
  tap({ clientX, clientY }) {
    if (!studio || !dragWorld.hidden) return;
    if (studio.journey === 1) {
      studio.releaseFlock(clientX, clientY);
      schedule();
      return;
    }
    if (!studio.hit(clientX, clientY)) return;
    if (activeRoom === 'product') startJourney();
    else startDemo();
  },
  select: selectDirection,
});
room.addEventListener('pointermove', (event) => {
  if (!studio || !dragWorld.hidden || event.pointerType === 'touch' || playing?.manual || compactRendering) return;
  const { left, top, width, height } = room.getBoundingClientRect();
  const hit = event.target.closest('button, a, input,.room-content')
    ? false
    : studio.hit(event.clientX, event.clientY);
  room.classList.toggle('is-over-object', hit);
  studio.aim((2 * (event.clientX - left)) / width - 1, (2 * (event.clientY - top)) / height - 1, hit);
  schedule();
});
room.addEventListener('pointerleave', () => {
  room.classList.remove('is-over-object');
  studio?.aim(0, 0);
});
async function returnToPaths(point, write, request) {
  await loadOverview();
  if (request !== pendingRoute || !activeRoom) return;
  const previous = activeRoom;
  if (write) writeRoute(undefined);
  measure();
  clearRoom(point);
  paths.querySelector(`[data-route="${previous}"]`)?.focus({ preventScroll: true });
}

roomBack.addEventListener('click', () => {
  returnToPaths(fromControl(roomBack), true, ++pendingRoute).catch(sceneLoadFailed);
});
nextRoom.addEventListener('click', () => {
  if (activeRoom) selectDirection(nextRoom.dataset.toward);
});
window.addEventListener('popstate', () => {
  const request = ++pendingRoute;
  const id = routeInURL();
  if (Object.hasOwn(services, id)) {
    prepareRoom(id).then(() => {
      if (request === pendingRoute) showRoom(id, undefined, false);
    }).catch(sceneLoadFailed);
  } else if (activeRoom) returnToPaths(undefined, false, request).catch(sceneLoadFailed);
});

function sceneURL() {
  const link = new URL(location.href);
  link.searchParams.set('ip', target.x.toFixed(3));
  link.searchParams.set('aciklik', target.open.toFixed(3));
  return link.href;
}

share.addEventListener('click', () => {
  shareStatus.textContent = '';
  shareLink.value = sceneURL();
  shareLink.hidden = true;
  shareDialog.showModal();
});
document.querySelector('#copy-link').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(shareLink.value);
    shareStatus.textContent = 'Sahne bağlantısı kopyalandı.';
  } catch {
    shareLink.hidden = false;
    shareLink.focus();
    shareLink.select();
  }
});
savePrint.addEventListener('click', () => {
  savePrint.disabled = true;
  const postcard = document.createElement('canvas');
  const inset = 45;
  const artWidth = 900 - inset * 2;
  const artHeight = Math.round((artWidth * canvas.height) / canvas.width);
  postcard.width = 900;
  postcard.height = inset + artHeight + 112;
  const context = postcard.getContext('2d');
  context.imageSmoothingQuality = 'high';
  context.fillStyle = view.open >= 0.89 ? '#dceccd' : '#ece4d2';
  context.fillRect(0, 0, postcard.width, postcard.height);
  context.drawImage(canvas, inset, inset, artWidth, artHeight);
  context.fillStyle = view.open >= 0.89 ? '#153a35' : '#261d17';
  const emblem = homeLink.querySelector('img');
  if (emblem.naturalWidth) context.drawImage(emblem, inset, artHeight + inset + 12, 64, 64);
  context.textAlign = 'right';
  context.font = 'italic 26px Georgia, serif';
  context.fillText('Siteler ve otomasyonlar', postcard.width - inset, artHeight + 104);
  postcard.toBlob((blob) => {
    savePrint.disabled = false;
    if (!blob) {
      shareStatus.textContent = 'Görsel hazırlanamadı. Bir kez daha dene.';
      return;
    }
    const file = URL.createObjectURL(blob);
    const download = document.createElement('a');
    download.href = file;
    download.download = 'miloruna-iz.png';
    document.body.append(download);
    download.click();
    download.remove();
    setTimeout(() => URL.revokeObjectURL(file), 5000);
    shareStatus.textContent = 'Görsel hazır.';
  }, 'image/png');
});

const contactCard = contactDialog.querySelector('.contact-card');
const contactLinks = contactDialog.querySelector('.contact-links');

function resetCardAngle() {
  contactCard.style.removeProperty('transform');
}

contactDialog.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
  const bounds = contactDialog.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - 0.5;
  const y = (event.clientY - bounds.top) / bounds.height - 0.5;
  if (Math.abs(x) > 0.5 || Math.abs(y) > 0.5) return resetCardAngle();
  contactCard.style.transform = `rotateX(${3 - 7 * y}deg) rotateY(${8 * x - 2}deg)`;
});
contactDialog.addEventListener('pointerleave', resetCardAngle);
contactDialog.addEventListener('close', resetCardAngle);

arrival.querySelector('.contact-links').replaceWith(contactLinks.cloneNode(true));

function setMailSubject(links, service) {
  const subject = service ? services[service].title : 'Yeni proje';
  links.querySelector('a[href^="mailto:"]').search = '?subject=' + encodeURIComponent('Miloruna — ' + subject);
}

contact.addEventListener('click', () => {
  setMailSubject(contactLinks, activeRoom);
  contactDialog.showModal();
});

reducedMotion.addEventListener('change', () => {
  if (playing?.goal !== undefined || playing?.target !== undefined) {
    travelTo(playing.goal ?? (studio.journey > 0.5 ? 1 : 0));
  } else if (playing) holdStep(2);
  if (reducedMotion.matches) {
    resetCardAngle();
    sheetDrag.reset();
    stopPageTurn();
  }
  needsPaint = true;
  schedule();
});

const platePromises = new Map();
function plate(name, fallback) {
  if (!platePromises.has(name)) {
    const request = loadPlate(name, 'webp').catch(() => loadPlate(name, name === 'valve' ? 'png' : 'jpg'))
      .catch(error => fallback ? loadPlate(fallback, 'jpg') : Promise.reject(error))
      .catch(error => {
        platePromises.delete(name);
        throw error;
      });
    platePromises.set(name, request);
  }
  return platePromises.get(name);
}

async function prepareRoom(id) {
  if (studios.has(id)) return;
  if (id === 'product') images.product = await plate('gallery', 'atelier-sites');
  else {
    [images.growth, images.valve] = await Promise.all([
      plate('cistern', 'atelier-automation'),
      plate('valve').catch(() => null),
    ]);
  }
  if (!studios.has(id)) studios.set(id, createStudio(id, images, world, reducedMotion));
}

async function loadOverview() {
  const [face] = await Promise.all([
    plate('entrance', 'atelier-entrance'), prepareRoom('product'), prepareRoom('growth'),
  ]);
  images.face = face;
  if (!stage) measure();
}

async function loadMoon() {
  images.moon ??= await plate('moon');
}

function idle(task) {
  if (window.requestIdleCallback) requestIdleCallback(task, { timeout: 1200 });
  else setTimeout(task, 240);
}

let stairsLoading;
function loadStairs() {
  stairsLoading ??= import('./stair-renderer.js?v=living-28')
    .then(({ createAscent }) => createAscent())
    .then(renderer => {
      images.ascent = renderer;
      needsPaint = true;
      schedule();
    }).catch(error => console.warn('3B merdiven açılamadı. Sahne çizimle devam ediyor.', error));
}

let valveLoading;
function loadValve() {
  valveLoading ??= import('./valve.js?v=living-20')
    .then(({ createValve }) => createValve(images.growth))
    .then(spin => {
      images.spin = spin;
      needsPaint = true;
      schedule();
    }).catch(() => {});
}

function sceneLoadFailed(error) {
  console.error(error);
  sceneStatus.textContent = 'Sahne açılamadı. Sayfayı yenileyip tekrar deneyin.';
  if (!initialized) document.body.classList.add('plain-mode');
}

async function boot() {
  const id = routeInURL();
  if (id) {
    await prepareRoom(id);
    measure();
    initialized = true;
    showRoom(id, undefined, false);
  } else {
    images.face = await plate('entrance', 'atelier-entrance');
    if (target.open > 0) await loadOverview();
    measure();
    initialized = true;
    paint();
    needsPaint = false;
    schedule();
    // Fetch the next scene after the first view is already usable.
    if (!navigator.connection?.saveData) idle(() => loadOverview().catch(() => {}));
  }
  const resize = new ResizeObserver(measure);
  resize.observe(world);
}

boot().catch(sceneLoadFailed);
