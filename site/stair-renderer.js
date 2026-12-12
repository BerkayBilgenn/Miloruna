import { canvasDensity, compactRendering } from './render-quality.js?v=living-28';
import * as T from './vendor/three.module.min.js';
import {
  stride,
  top,
  run,
  gate,
  lane,
  finishes,
  buildStairs,
  buildGate,
  surroundings,
  atmosphere,
  drawSky,
  airAndLanterns,
} from './stair-space.js?v=living-28';

const { PI, sin, cos, min, max } = Math;
const smooth = (lo, hi, n) => T.MathUtils.smoothstep(n, lo, hi);
const lerp = T.MathUtils.lerp;
const distPerUnit = (gate + 0.11 + 3.7) / 0.655;
// Hand over while the aperture still covers the lens, before near-plane clipping.
export const crossing = 0.857;

// One continuous camera from the wide illustration to the threshold.
// The cubic has zero speed at the overview and joins the stair at walking speed.
export function placeCamera(camera, w, h, p, mx, my, entry = 1, landingBottom = 0) {
  const aspect = w / h;
  const portrait = aspect < 1;
  const t = min(1, p / 0.21);
  const wide = 1 - smooth(0, 1, t);
  // Back away just enough to frame both the first tread and the top of the
  // doorway below the actual text. This offset fades before the first step.
  const lift = portrait ? min(0.14, max(0, landingBottom - 0.39)) : 0;
  const start = portrait ? -11.75 - 25 * lift : -9.6;
  const s =
    p < 0.21
      ? lerp(-3.7, start, wide) + distPerUnit * 0.21 * t * t * (t - 1)
      : -3.7 + (p - 0.21) * distPerUnit;
  const stepping = smooth(-0.55, 0.62, s) * (1 - smooth(run - 0.35, run + 0.55, s));
  const stridePhase = (PI * s) / stride;
  const look = 1 - smooth(run - 4, run + 1.15, s);
  const distance = max(0, min(run, s + 0.17));
  // Keep the camera steady during the tracking shot. Ease the last rise
  // onto the level landing instead of abruptly stopping vertical travel.
  const leveling = 0.54;
  const landing = max(0, 1 - Math.abs(s + 0.17 - run) / leveling);
  const elevation = ((distance - leveling * landing * landing / 4) * top) / run;
  const eye = 1.54 + elevation + 0.008 * sin(2 * stridePhase) * stepping;
  const orbit = wide * (1 - entry) * 1.62;
  const x =
    lane(s) +
    wide * (portrait ? 1.65 : 2.86) +
    0.016 * sin(stridePhase) * stepping +
    mx * (wide * 0.28 + 0.067) * look +
    orbit;
  const y = lerp(eye, portrait ? 5.46 : 4.02, wide) - my * 0.2 * wide + orbit * 0.24;
  const aim = lane(s + 3.75) * (portrait ? 0.79 : 0.92) - lane(s);
  let yaw = Math.atan2(aim, 3.75) * (portrait ? 0.79 : 0.91) * look;
  yaw = lerp(yaw, Math.atan2((portrait ? -1.24 : -1.83) - x, 6.2 - s), wide);
  const pitch = lerp((0.146 + 0.031 * stepping - 0.019 * my) * look, portrait ? -0.025 : 0.081, wide);
  camera.position.set(x, y, -s);
  camera.rotation.set(pitch, -yaw, stepping * (0.004 * cos(stridePhase) + 0.016 * yaw), 'YXZ');
  camera.fov = lerp(lerp(76, 62, smooth(0.56, 1.5, aspect)), portrait ? 59 : 45, wide);
  const slide = (portrait ? 0 : 0.155) * wide;
  camera.setViewOffset(w, h, -slide * w, portrait ? -(0.171 + lift * 0.8) * h * wide : 0, w, h);
  camera.updateMatrixWorld(true);
  return s;
}

function daylight(scene, direction) {
  const key = new T.DirectionalLight(0xffda9c, 6.65);
  const target = new T.Vector3(-1.8, 3, -7.5);
  key.position.copy(target).addScaledVector(direction, 32);
  key.target.position.copy(target);
  key.castShadow = true;
  const shadow = key.shadow;
  shadow.mapSize.setScalar(compactRendering ? 1024 : 2048);
  Object.assign(shadow.camera, { left: -13, right: 13, bottom: -11, top: 11, near: 8, far: 57 });
  shadow.camera.updateProjectionMatrix();
  shadow.normalBias = 0.008;
  shadow.bias = -0.00013;
  shadow.radius = 2.4;
  const ambient = new T.HemisphereLight(0xbecff6, 0xffb989, 0.56);
  const bounce = new T.DirectionalLight(0xffca97, 0.37);
  bounce.position.set(-3, 4, 6);
  const moon = new T.PointLight(0xffd49e, 0, 7, 2);
  moon.position.set(0, top + 1.6, -gate + 0.55);
  scene.add(key, key.target, ambient, bounce, moon);
  return moon;
}

export async function createAscent() {
  const canvas = document.createElement('canvas');
  canvas.className = 'stair-world';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: !compactRendering,
    powerPreference: compactRendering ? 'default' : 'high-performance',
  });
  if (!gl) return null;
  const loader = new T.TextureLoader();
  const [albedo, grain, arm, sky, clouds] = await Promise.all(
    ['limestone', 'limestone-normal', 'limestone-arm', 'sundown', 'clouds'].map((name) =>
      loader.loadAsync(new URL('./art/' + name + (compactRendering ? '-compact.webp' : '.jpg'), import.meta.url).href),
    ),
  );
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: !compactRendering });
  renderer.setClearColor(0, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.034, 174);
  scene.fog = new T.FogExp2(0xffdfb5, 0.0195);
  clouds.colorSpace = T.SRGBColorSpace;
  clouds.wrapS = T.RepeatWrapping;
  // Keep the high resolution for direct sight and use a small convolution
  // map for reflections on the worn metals.
  const reflectionWidth = compactRendering ? 256 : 512;
  const env = document.createElement('canvas');
  env.width = reflectionWidth;
  env.height = reflectionWidth / 2;
  env.getContext('2d').drawImage(sky.image, 0, 0, env.width, env.height);
  const reflection = new T.CanvasTexture(env);
  reflection.colorSpace = T.SRGBColorSpace;
  reflection.mapping = T.EquirectangularReflectionMapping;
  scene.environment = reflection;
  scene.environmentIntensity = 0.47;
  const { sun, dome } = drawSky(scene, clouds);
  const moon = daylight(scene, sun);
  const material = finishes({ albedo, grain, arm });
  const { touchSurfaces, assemble, lamps } = buildStairs(scene, material);
  const doorway = buildGate(scene, material);
  surroundings(scene, material);
  const lights = airAndLanterns(scene, lamps);
  const animate = atmosphere(scene);
  const ray = new T.Raycaster();
  const mouse = new T.Vector2();
  let lastEntry, lastDoor, lastWidth, lastHeight;
  let lost = false;
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    lost = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    lastEntry = undefined;
  });
  function hit(u, v) {
    mouse.set(2 * u - 1, 1 - 2 * v);
    ray.setFromCamera(mouse, camera);
    return touchSurfaces.some((box) => ray.ray.intersectsBox(box));
  }
  function render(w, h, p, time, mx, my, entry, landingBottom) {
    if (lost || gl.isContextLost()) return false;
    if (lastWidth !== w || lastHeight !== h) {
      lastWidth = w;
      lastHeight = h;
      const dpr = canvasDensity(w, h, { compactRatio: 1.35, compactPixels: 610000 });
      renderer.setSize(Math.round(w * dpr), Math.round(h * dpr), false);
    }
    const s = placeCamera(camera, w, h, p, mx, my, entry, landingBottom);
    dome.position.copy(camera.position);
    // The hinges start as the doorway comes into view and ease to rest
    // before the camera crosses the threshold.
    const swing = T.MathUtils.clamp((p - 0.635) / 0.18, 0, 1);
    const angle = 0.5 - 0.5 * cos(PI * swing);
    assemble(entry);
    doorway.rotate(angle);
    const shadowAngle = compactRendering ? Math.round(angle * 24) / 24 : angle;
    if (entry !== lastEntry || shadowAngle !== lastDoor) {
      renderer.shadowMap.needsUpdate = true;
      lastEntry = entry;
      lastDoor = shadowAngle;
    }
    moon.intensity = angle * 22;
    lights(entry, angle, time);
    dome.material.uniforms.clock.value = time;
    animate(time, s, p);
    renderer.render(scene, camera);
    return true;
  }
  // Prewarm shaders and the shadow atlas offscreen before the first pull.
  placeCamera(camera, 720, 480, 0, 0, 0);
  await renderer.compileAsync(scene, camera);
  render(window.innerWidth, window.innerHeight, 0, 0, 0, 0, 1);
  return { canvas, render, hit, crossing };
}
