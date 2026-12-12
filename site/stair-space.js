import { compactRendering } from './render-quality.js?v=living-28';
// Dimensions in metres. Each straight cut is perpendicular to the centreline.
import * as T from './vendor/three.module.min.js';
import { RoundedBoxGeometry } from './vendor/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from './vendor/addons/utils/BufferGeometryUtils.js';

const { PI, sin, cos, atan, abs, min, max } = Math;
const TAU = 2 * PI;
const clamp = (n) => max(0, min(n, 1));
const smooth = (lo, hi, n) => T.MathUtils.smoothstep(n, lo, hi);
export const nSteps = 34,
  stride = 0.44,
  rise = 0.19,
  top = nSteps * rise,
  run = nSteps * stride,
  gate = run + 2.65;
export const lane = (s) => -3.05 * sin(PI * clamp(s / run)) ** 2;
const heading = (s) => atan(((-3.05 * PI) / run) * sin(TAU * clamp(s / run)));
const at = (s, d) => [lane(s) + d * cos(heading(s)), -s + d * sin(heading(s))];
const vec = (x, y, z) => new T.Vector3(x, y, z);

export function finishes(maps) {
  const { albedo, grain, arm } = maps;
  for (const m of [albedo, grain, arm]) {
    m.wrapS = m.wrapT = T.RepeatWrapping;
    m.anisotropy = compactRendering ? 2 : 4;
  }
  albedo.colorSpace = T.SRGBColorSpace;
  const rock = (color, bump, roughness, intensity = 1) => {
    const m = new T.MeshStandardMaterial({
      color,
      map: albedo,
      normalMap: grain,
      normalScale: new T.Vector2(bump, bump),
      roughness,
      roughnessMap: arm,
      aoMap: arm,
      aoMapIntensity: 0.78,
    });
    m.color.multiplyScalar(intensity);
    return m;
  };
  const metal = (color, roughness, metalness = 0.83) =>
    new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      normalMap: grain,
      normalScale: new T.Vector2(0.13, 0.13),
    });
  return {
    stone: rock(0xfffaf2, 0.55, 0.84, 1.67),
    buff: rock(0xe5c8a7, 0.68, 0.9, 1.26),
    pale: rock(0xfff9e9, 0.37, 0.62, 2.35),
    earth: rock(0x9a755c, 0.84, 0.93),
    red: rock(0xbb3b21, 0.33, 0.56, 1.43),
    cord: metal(0xb42610, 0.42, 0.24),
    bronze: metal(0x87502d, 0.48),
    gold: metal(0xf3af49, 0.28),
    black: metal(0x392c26, 0.57, 0.51),
    glow: new T.MeshBasicMaterial({ color: 0xffda8c, toneMapped: false }),
  };
}

// Bake non-uniform sizes into the UVs before merging. A stone grain keeps
// the same physical size on a plinth, a riser and the edge of a tread.
function block(w, h, d, r, offset = 0) {
  const g = r
    ? new RoundedBoxGeometry(w, h, d, 1, min(r, w * 0.49, h * 0.49, d * 0.49))
    : new T.BoxGeometry(w, h, d).toNonIndexed();
  const { uv, position } = g.attributes;
  const step = position.count / 6;
  for (let i = 0; i < position.count; i++) {
    const face = Math.floor(i / step);
    uv.setXY(
      i,
      offset + uv.getX(i) * (face < 2 ? d : w) * 0.58,
      offset * 3 + uv.getY(i) * (face === 2 || face === 3 ? d : h) * 0.58,
    );
  }
  return g;
}

// The same GPU displacement is shared by the visible and shadow passes.
// Once assembled, the tread positions never need another buffer upload.
function displace(material, entry) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.assembly = entry;
    shader.vertexShader =
      'attribute float tier; uniform float assembly;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      if(tier>=0.){
        float start=tier*0.015;
        transformed.y-=(1.-smoothstep(start,start+.46,assembly))*(4.55+tier*.04);
      }`,
      );
  };
  material.customProgramCacheKey = () => 'stair-tier';
}

function masonry(parent, cast = true) {
  const pieces = new Map();
  let order = 0;
  function add(mat, geometry, index = -1) {
    if (!pieces.has(mat)) pieces.set(mat, []);
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    pieces.get(mat).push({ g, index });
  }
  function box(mat, w, h, d, x, y, z, r = 0, angle = 0) {
    add(
      mat,
      block(w, h, d, r, ++order * 0.732)
        .rotateY(angle)
        .translate(x, y, z),
    );
  }
  function finish() {
    const entry = { value: 1 };
    let depth;
    for (let [mat, parts] of pieces) {
      if (parts.some((p) => p.g.attributes.color)) {
        for (const { g } of parts) {
          if (!g.attributes.color)
            g.setAttribute(
              'color',
              new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3),
            );
        }
        mat = mat.clone();
        mat.vertexColors = true;
      }
      const geometry = mergeGeometries(
        parts.map((p) => p.g),
        false,
      );
      const mesh = new T.Mesh(geometry, mat);
      mesh.castShadow = cast && !mat.isMeshBasicMaterial;
      mesh.receiveShadow = cast;
      parent.add(mesh);
      if (!parts.some((p) => p.index >= 0)) continue;
      const tier = new Float32Array(geometry.attributes.position.count);
      let start = 0;
      for (const { g, index } of parts) {
        const end = start + g.attributes.position.count;
        tier.fill(index, start, end);
        start = end;
      }
      geometry.setAttribute('tier', new T.BufferAttribute(tier, 1));
      if (!depth) {
        depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
        displace(depth, entry);
      }
      mesh.customDepthMaterial = depth;
      mesh.material = mat.clone();
      displace(mesh.material, entry);
    }
    return (value) => {
      entry.value = value;
    };
  }
  return { box, add, finish };
}

export function buildStairs(scene, m) {
  const stairs = new T.Group();
  stairs.name = 'Travertine stair';
  scene.add(stairs);
  const { add, box, finish } = masonry(stairs);
  const touchSurfaces = [];
  const lamps = [];
  const width = 3.12;
  for (let i = 0; i < nSteps; i++) {
    const a = i * stride,
      b = a + stride,
      y = (i + 1) * rise;
    const [firstX, firstZ] = at(a, -1.63),
      [lastX, lastZ] = at(a, 1.63);
    const [backX, backZ] = at(b, -1.63),
      [endX, endZ] = at(b, 1.63);
    touchSurfaces.push(
      new T.Box3().setFromPoints([
        vec(firstX, y - 0.42, firstZ),
        vec(lastX, y - 0.42, lastZ),
        vec(backX, y + 0.1, backZ),
        vec(endX, y + 0.1, endZ),
      ]),
    );
    // Bilinear mapping between two neighbouring cross sections makes real
    // wedge-shaped treads without joints opening up on the outside of a turn.
    function slab(mat, w, h, front, back, cx, cy, bevel = 0) {
      const d = back - front;
      const g = block(w, h, d, bevel, i * 0.431 + cy);
      const { position, normal } = g.attributes;
      const colors = [];
      for (let j = 0; j < position.count; j++) {
        const u = cx + position.getX(j);
        const t = ((front + back) * 0.5 - position.getZ(j)) / stride;
        const [x1, z1] = at(a, u),
          [x2, z2] = at(b, u);
        const edge = position.getY(j) / h + 0.5;
        const contact =
          mat === m.stone
            ? 1 - 0.38 * smooth(0.78, 1, t)
            : mat === m.buff
              ? 0.64 - 0.21 * smooth(0.8, 1, edge)
              : 1;
        colors.push(contact, contact, contact);
        position.setXYZ(j, x1 + (x2 - x1) * t, position.getY(j) + cy + y, z1 + (z2 - z1) * t);
        const angle = heading(a) * (1 - t) + heading(b) * t,
          nx = normal.getX(j),
          nz = normal.getZ(j);
        normal.setXYZ(
          j,
          nx * cos(angle) - nz * sin(angle),
          normal.getY(j),
          nx * sin(angle) + nz * cos(angle),
        );
      }
      g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      add(mat, g, i);
    }
    slab(m.buff, width - 0.082, 0.39, 0.009, stride + 0.002, 0, -0.276, 0.019);
    slab(m.earth, width - 0.057, 0.035, 0.003, stride, 0, -0.084, 0.004);
    slab(m.stone, width, 0.079, -0.017, stride - 0.001, 0, -0.0395, 0.013);
    slab(m.cord, 0.046, 0.006, -0.02, stride - 0.001, 0, 0.002, 0.0018);
    slab(m.cord, 0.046, rise, -0.021, -0.017, 0, -rise / 2);
    for (const side of [-1, 1]) {
      slab(m.gold, 0.006, 0.003, -0.011, stride - 0.003, side * 0.029, 0.001);
      slab(m.gold, 0.019, 0.004, 0.002, stride - 0.005, side * 1.37, 0.002);
      slab(m.earth, 0.009, 0.002, 0.002, stride - 0.002, side * 1.326, 0.001);
      if (i % 8 === 1) {
        const [x, z] = at(a + 0.22, side * 1.416);
        lamps.push({ x, y, z, i });
        function piece(mat, r1, r2, h, cy) {
          add(mat, new T.CylinderGeometry(r1, r2, h, 16).translate(x, y + cy, z), i);
        }
        piece(m.bronze, 0.091, 0.116, 0.044, 0.023);
        piece(m.black, 0.045, 0.072, 0.21, 0.143);
        piece(m.gold, 0.071, 0.088, 0.032, 0.256);
        piece(m.glow, 0.059, 0.059, 0.095, 0.319);
        for (let pin = 0; pin < 5; pin++) {
          const u = (TAU * pin) / 5;
          add(
            m.bronze,
            new T.CylinderGeometry(0.006, 0.006, 0.109, 6).translate(
              x + 0.061 * cos(u),
              y + 0.32,
              z + 0.061 * sin(u),
            ),
            i,
          );
        }
        piece(m.bronze, 0.029, 0.089, 0.052, 0.392);
      }
    }
  }
  // Wide apron at the foot. Individual slabs, thin recessed seams.
  for (let i = -4; i <= 4; i++)
    for (let j = 0; j < 6; j++) {
      box(m.stone, 1.594, 0.3, 1.397, i * 1.6, -0.15, j * 1.4 + 0.7, 0.012);
    }
  box(m.buff, 14.35, 0.62, 8.4, 0, -0.61, 4.2, 0.05);
  box(m.cord, 0.046, 0.009, 8.4, 0, 0.003, 4.2);
  for (const side of [-1, 1]) {
    box(m.gold, 0.009, 0.008, 8.4, side * 0.031, 0.002, 4.2);
    box(m.gold, 0.026, 0.007, 8.4, side * 1.37, 0.002, 4.2);
  }
  for (let j = 0; j < 3; j++) {
    box(m.pale, 3.18, 0.27, 0.891, 0, top - 0.135, -run - 0.45 - j * 0.9, 0.02);
  }
  box(m.cord, 0.046, 0.009, 2.68, 0, top + 0.003, -run - 1.34);
  for (const side of [-1, 1]) box(m.gold, 0.017, 0.007, 2.68, side * 1.37, top + 0.002, -run - 1.34);
  box(m.buff, 3.03, 0.6, 3.5, 0, top - 0.55, -run - 1.72, 0.024);
  touchSurfaces.push(
    new T.Box3(vec(-1.65, -0.12, 0), vec(1.65, 0.1, 8)),
    new T.Box3(vec(-1.68, top - 0.23, -gate - 0.14), vec(1.68, top + 5.36, -gate + 0.34)),
    new T.Box3(vec(-1.61, top - 0.42, -gate), vec(1.61, top + 0.12, -run)),
  );
  return { stairs, touchSurfaces, lamps, assemble: finish() };
}

function flutedColumn(stack, m, x, y, z, h, r) {
  const { add, box } = stack;
  const column = new T.CylinderGeometry(r * 0.88, r, h, compactRendering ? 48 : 96, compactRendering ? 2 : 5);
  const pos = column.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const a = Math.atan2(pos.getZ(i), pos.getX(i));
    const k = 0.952 + 0.048 * cos(a * 16);
    column.attributes.uv.setXY(
      i,
      column.attributes.uv.getX(i) * r * 3.1,
      column.attributes.uv.getY(i) * h * 0.56,
    );
    pos.setXYZ(i, pos.getX(i) * k, pos.getY(i), pos.getZ(i) * k);
  }
  column.computeVertexNormals();
  add(m.pale, column.translate(x, y + h / 2, z));
  for (const end of [0, 1]) {
    const cy = y + h * end,
      dir = end ? -1 : 1;
    box(m.stone, r * 2.89, 0.27, r * 2.89, x, cy, z, 0.03);
    for (const [offset, width, size, mat] of [
      [0.21, 1.37, 0.128, m.pale],
      [0.32, 1.19, 0.107, m.stone],
      [0.404, 1.09, 0.057, m.gold],
    ]) {
      add(mat, new T.CylinderGeometry(r * width, r * width, size, 40).translate(x, cy + dir * offset, z));
    }
  }
}

const opening = 1.52;
const doorHeight = 5.25;
function buildLeaf(m, side) {
  const leaf = new T.Group();
  leaf.position.set(side * opening, top, -gate);
  const { add, box, finish } = masonry(leaf);
  const mid = (-side * opening) / 2;
  box(m.bronze, opening, doorHeight, 0.14, mid, doorHeight / 2, 0, 0.018);
  box(m.red, opening - 0.12, doorHeight - 0.15, 0.065, mid, doorHeight / 2, 0.092, 0.017);
  for (const y of [0.14, 0.32, doorHeight - 0.18, doorHeight - 0.34]) {
    box(m.gold, opening - 0.15, 0.044, 0.03, mid, y, 0.141, 0.009);
  }
  for (const s of [-1, 1]) {
    box(
      m.gold,
      0.036,
      doorHeight - 0.08,
      0.16,
      mid + s * (opening / 2 - 0.052),
      doorHeight / 2,
      0.056,
      0.01,
    );
    box(
      m.bronze,
      0.079,
      doorHeight - 0.2,
      0.06,
      mid + s * (opening / 2 - 0.151),
      doorHeight / 2,
      0.128,
      0.008,
    );
    for (let j = 0; j < 17; j++) {
      add(
        m.gold,
        new T.SphereGeometry(0.031, 10, 6).translate(mid + s * (opening / 2 - 0.15), 0.23 + 0.3 * j, 0.16),
      );
    }
  }
  // Split the celestial instrument along the door seam, including the hub.
  const x = -side * opening,
    y = doorHeight * 0.467;
  const angle = side > 0 ? -PI / 2 : PI / 2;
  for (const [radius, thick, mat] of [
    [1.145, 0.025, m.gold],
    [1.044, 0.036, m.bronze],
    [0.88, 0.012, m.gold],
    [0.642, 0.037, m.gold],
    [0.56, 0.012, m.gold],
    [0.305, 0.046, m.bronze],
    [0.232, 0.015, m.glow],
  ]) {
    add(mat, new T.TorusGeometry(radius, thick, 8, 64, PI).rotateZ(angle).translate(x, y, 0.158));
  }
  for (let i = 1; i < 48; i++) {
    const a = angle + (PI * i) / 48;
    const size = i % 6 === 0 ? 0.35 : i % 2 === 0 ? 0.13 : 0.065;
    const radius = 1.02 - size / 2;
    add(
      m.gold,
      block(size, 0.017, 0.02, 0)
        .rotateZ(a)
        .translate(x + radius * cos(a), y + radius * sin(a), 0.148),
    );
    if (i % 6 === 0)
      add(
        m.gold,
        new T.SphereGeometry(0.048, 12, 8).translate(x + 0.88 * cos(a), y + 0.88 * sin(a), 0.169),
      );
  }
  add(
    m.gold,
    new T.SphereGeometry(0.255, 32, 12, side > 0 ? PI / 2 : -PI / 2, PI)
      .scale(1, 1, 0.47)
      .translate(x, y, 0.157),
  );
  finish();
  return leaf;
}

export function buildGate(scene, m) {
  const stack = masonry(scene),
    { box, add } = stack;
  // Carved arch and keystones tie the pier feet together below the stair.
  const arch = new T.Shape();
  arch.moveTo(-1.58, -1.9);
  arch.lineTo(-1.58, -0.21);
  arch.lineTo(1.58, -0.21);
  arch.lineTo(1.58, -1.9);
  arch.absarc(0, -1.9, 1.58, 0, PI, false);
  arch.closePath();
  add(
    m.buff,
    new T.ExtrudeGeometry(arch, { depth: 1.98, bevelEnabled: false, curveSegments: 28 }).translate(
      0,
      top,
      -gate - 1.02,
    ),
  );
  for (let i = 0; i < 19; i++) {
    const slice = new T.RingGeometry(1.51, 1.83, 5, 1, (i * PI) / 19, PI / 19 - 0.004);
    add(i === 9 ? m.buff : m.pale, slice.translate(0, top - 1.9, -gate + 1.004));
  }
  for (const side of [-1, 1]) {
    const cx = side * (opening + 0.9);
    // Deep stepped returns instead of a single front-facing wall.
    box(m.earth, 1.87, 18, 2.15, cx, top - 2.96, -gate - 0.4, 0.038);
    for (let i = -14; i < 7; i++) {
      box(i % 3 === 0 ? m.stone : m.pale, 1.86, 0.87, 2.02, cx, top + i * 0.88 + 0.44, -gate + 0.01, 0.02);
    }
    box(m.stone, 0.52, 12, 0.22, cx, top - 6.38, -gate + 1.105, 0.024);
    for (const side of [-1, 1])
      box(m.buff, 0.058, 12, 0.064, cx + side * 0.196, top - 6.38, -gate + 1.217, 0.012);
    box(m.stone, 2.03, 0.19, 2.55, cx, top - 1.935, -gate + 0.101, 0.026);
    box(m.bronze, 0.125, 5.52, 1.35, side * 1.588, top + 2.65, -gate + 0.348, 0.025);
    box(m.pale, 0.24, 5.61, 0.28, side * 1.635, top + 2.79, -gate + 1.11, 0.009);
    box(m.gold, 0.038, 5.7, 0.09, side * 1.63, top + 2.785, -gate + 1.265, 0.014);
    flutedColumn(stack, m, cx, top + 0.075, -gate + 1.26, 5.58, 0.391);
    box(m.buff, 2.13, 0.26, 2.83, cx, top - 0.118, -gate + 0.45, 0.034);
    box(m.pale, 2.09, 0.14, 2.75, cx, top - 0.32, -gate + 0.45, 0.029);
  }
  for (const [y, w, h, d, mat] of [
    [5.43, 6.6, 0.35, 2.14, m.stone],
    [5.7, 7.24, 0.22, 3.15, m.pale],
    [5.86, 7.0, 0.085, 3.04, m.bronze],
    [6.11, 6.73, 0.42, 2.89, m.stone],
    [6.36, 7.2, 0.12, 3.12, m.pale],
    [6.52, 7.53, 0.22, 3.34, m.buff],
  ]) {
    box(mat, w, h, d, 0, top + y, -gate + 0.45, 0.019);
  }
  for (let i = -18; i <= 18; i++)
    box(m.pale, 0.095, 0.135, 0.133, i * 0.185, top + 6.219, -gate + 1.939, 0.004);
  for (const r of [0.41, 0.66, 0.79, 0.815, 1.32]) {
    add(m.gold, new T.TorusGeometry(r, 0.013, 6, 96).translate(0, top + 6.645, -gate + 0.51));
  }
  add(m.bronze, new T.SphereGeometry(0.34, 32, 24).translate(0, top + 6.65, -gate + 0.51));
  stack.finish();
  const leaves = [-1, 1].map((side) => buildLeaf(m, side));
  scene.add(...leaves);
  // A depth-tested, unblended aperture opens onto the animated lunar canvas.
  const aperture = new T.Mesh(
    new T.PlaneGeometry(3.14, 5.36),
    new T.ShaderMaterial({
      blending: T.NoBlending,
      vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'void main(){gl_FragColor=vec4(0.);}',
    }),
  );
  aperture.position.set(0, top + 2.625, -gate - 0.109);
  scene.add(aperture);
  return {
    leaves,
    rotate(open) {
      leaves[0].rotation.y = -open * 1.61;
      leaves[1].rotation.y = open * 1.61;
    },
  };
}

// Open colonnades recede through the haze. All the openings are cut through
// so that the opposite bank and the sky move independently as we walk.
export function surroundings(scene, m) {
  const stack = masonry(scene, false);
  function arcade(x, y, z, span, bays, angle) {
    const arch = new T.Shape();
    const half = span / 2,
      r = half * 0.742;
    arch.moveTo(-half, -16);
    arch.lineTo(-half, 1.25);
    arch.lineTo(half, 1.25);
    arch.lineTo(half, -16);
    arch.lineTo(r, -16);
    arch.lineTo(r, -r);
    arch.absarc(0, -r, r, 0, PI, false);
    arch.lineTo(-r, -16);
    arch.closePath();
    const g = new T.ExtrudeGeometry(arch, { depth: 1.44, bevelEnabled: false, curveSegments: 14 });
    for (let i = 0; i < bays; i++) {
      const a = (i - (bays - 1) / 2) * span;
      const cx = x + a * cos(angle),
        cz = z - a * sin(angle);
      stack.add(m.buff, g.clone().translate(0, 0, -0.72).rotateY(angle).translate(cx, y, cz));
      stack.box(m.stone, span + 0.006, 0.24, 1.96, cx, y + 1.25, cz, 0, angle);
      stack.box(m.earth, span + 0.006, 0.12, 1.84, cx, y + 1.06, cz, 0, angle);
    }
  }
  arcade(-6, -1, -29, 5.8, 18, -0.16);
  arcade(-9, -3.3, -8, 5.1, 10, 1.57);
  arcade(9, -2.2, -7, 5.2, 10, 1.65);
  arcade(4, 3.58, -39, 6.9, 16, 0.25);
  arcade(-22, 5, -9, 7, 12, 1.22);
  arcade(25, 6.5, -5, 8, 15, 1.73);
  // Tall fragments of portico on either side act as sundials on the stone.
  const close = masonry(scene);
  for (const [x, z, y, h, r] of [
    [-5.8, -0.15, -1.9, 8.9, 0.39],
    [-7.15, -5.5, -3.9, 11, 0.52],
    [-6.56, -13.8, -1.95, 11.7, 0.47],
    [5.9, -1.8, -2.4, 11.1, 0.54],
    [4.68, -7.03, -3, 9.6, 0.52],
    [5.25, -13.9, -2, 15.1, 0.58],
  ]) {
    flutedColumn(close, m, x, y, z, h, r);
    close.box(m.buff, 1.82, 11, 1.82, x, y - 5.42, z, 0.028);
    close.box(m.stone, 2.05, 0.34, 2.05, x, y - 0.19, z, 0.014);
    close.add(
      m.gold,
      new T.TorusGeometry(r * 1.29, 0.013, 6, 64).rotateX(PI / 2).translate(x, y + h + 0.56, z),
    );
  }
  close.finish();
  let seed = 251;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const foliage = new T.MeshStandardMaterial({
    color: 0x636735,
    flatShading: true,
    roughness: 0.98,
    side: T.DoubleSide,
    vertexColors: true,
  });
  function cypress(x, y, z, h) {
    const g = new T.SphereGeometry(1, compactRendering ? 12 : 24, compactRendering ? 18 : 39);
    const attr = g.attributes.position;
    for (let j = 0; j < attr.count; j++) {
      const t = attr.getY(j),
        radius = h * (0.063 - t * 0.025) * (0.83 + 0.5 * random());
      attr.setXYZ(
        j,
        x + attr.getX(j) * radius,
        y + h * (0.518 + 0.48 * t + 0.03 * random()),
        z + attr.getZ(j) * radius,
      );
    }
    g.setAttribute('color', new T.BufferAttribute(new Float32Array(attr.count * 3).fill(0.27), 3));
    stack.add(foliage, g);
    const points = [],
      greens = [];
    for (let j = 0; j < (compactRendering ? 284 : 1240); j++) {
      const a = random() * TAU,
        v = random() * 0.9 + 0.024;
      const d = h * (0.077 - 0.05 * v) * Math.sqrt(1 - (v * 2 - 1) ** 2);
      const r = d * (1.08 + random() * 0.5);
      const green = (0.2 + random() * 0.87) * (0.71 + 0.44 * v);
      for (let k = 0; k < 3; k++) greens.push(green * 1.08, green, green * 0.86);
      points.push(
        x + d * cos(a - 0.14),
        y + v * h,
        z + d * sin(a - 0.14),
        x + d * cos(a + 0.15),
        y + (v + 0.022) * h,
        z + d * sin(a + 0.15),
        x + r * cos(a),
        y + (v + random() * 0.048) * h,
        z + r * sin(a),
      );
    }
    const sprigs = new T.BufferGeometry();
    sprigs.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    sprigs.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((points.length / 3) * 2), 2));
    sprigs.setAttribute('color', new T.Float32BufferAttribute(greens, 3));
    sprigs.computeVertexNormals();
    stack.add(foliage, sprigs);
    stack.add(m.earth, new T.CylinderGeometry(0.058, 0.105, h * 0.38, 9).translate(x, y + 0.19 * h, z));
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const x = side < 0 ? -9 : 9;
      cypress(x + random() * 0.45, (side < 0 ? -3.3 : -2.2) + 1.28, -19 + i * 2.64, 1.6 + random() * 4.3);
    }
    for (let i = 0; i < 6; i++) {
      const x = side * (6.58 + i * 5.22);
      flutedColumn(stack, m, x, -1, -23 + random() * 3, 4 + random() * 8, 0.51);
    }
  }
  stack.finish();
  // Three receding ridges give scale to the space beneath the stair.
  const ridge = new T.MeshStandardMaterial({ color: 0xb6856c, roughness: 1 });
  const mountains = masonry(scene, false);
  for (let ring = 0; ring < 3; ring++) {
    const geo = new T.PlaneGeometry(1, 1, compactRendering ? 112 : 448, compactRendering ? 6 : 13);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const a = pos.getX(i) * PI * 1.14;
      const t = 0.5 + pos.getY(i);
      const r = 62 + ring * 12 - 8 * (1 - t) + random() * 0.85;
      const amplitude =
        1.7 * sin(a * 9 + ring * 49) +
        0.54 * cos(31 * a + ring) +
        0.37 * sin(70 * a) +
        0.2 * sin(124 * a) +
        0.22 * random();
      const peak = 0.5 + ring * 1.7 + amplitude + abs(sin(3 * a + ring)) * 2;
      pos.setXYZ(i, r * sin(a), -15 + (15 + peak) * t, -r * cos(a) - 7);
    }
    geo.computeVertexNormals();
    mountains.add(ridge, geo);
  }
  mountains.finish();
  const base = new T.Mesh(new T.PlaneGeometry(210, 210), new T.MeshBasicMaterial({ color: 0xffebc5 }));
  base.rotation.x = -PI / 2;
  base.position.y = -9;
  scene.add(base);
}

export function drawSky(scene, sky) {
  // The light direction also sets the centre of the sun on the skydome.
  const sun = vec(0.82, 0.55, -0.46).normalize();
  const dome = new T.Mesh(
    new T.SphereGeometry(126, 40, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { clock: { value: 0 }, sky: { value: sky }, sun: { value: sun } },
      vertexShader: `varying vec3 ray;
    void main(){ ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform sampler2D sky; uniform float clock; uniform vec3 sun; varying vec3 ray;
    void main(){
      vec3 d=normalize(ray);
      float az=atan(d.x,-d.z);
      vec2 uv=vec2(fract(0.699+az*0.179+sin(clock*.023)*.017),clamp(0.593+asin(d.y)*0.43,0.589,0.991));
      vec3 source=texture2D(sky,uv).rgb;
      float cloud=pow(dot(source,vec3(.36,.55,.09)),.71);
      vec3 c=mix(vec3(.065,.132,.179),vec3(1.52,1.,.61),smoothstep(.085,.51,cloud));
      c+=source*vec3(.33,.245,.225);
      c=mix(c,vec3(1.65,1.10,.69),1.-smoothstep(-.045,.23,d.y));
      float a=max(0.,dot(d,sun));
      c+=vec3(1.,.52,.21)*(.72*pow(a,10.)+3.5*pow(a,145.)+10.*pow(a,1850.));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  );
  dome.renderOrder = -10;
  scene.add(dome);
  return { sun, dome };
}

export function atmosphere(scene) {
  const swarm = new T.BufferGeometry();
  const particles = new Float32Array(1320);
  for (let i = 0; i < 440; i++) {
    particles.set([6 * sin(2.3999 * i), ((i * 1.8638) % 12) - 1, 2 - ((i * 0.826) % 19)], 3 * i);
  }
  swarm.setAttribute('position', new T.BufferAttribute(particles, 3));
  const motes = new T.Points(
    swarm,
    new T.ShaderMaterial({
      uniforms: { clock: { value: 0 }, alpha: { value: 1 } },
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `uniform float clock;varying float intensity;
    void main(){
      vec3 v=position+0.47*sin(position.zxy*2.7+vec3(.56,.82,.29)*clock);
      vec4 p=modelViewMatrix*vec4(v,1.);
      intensity=(.57+.43*sin(5.*position.x+clock*1.3))*smoothstep(0.2,1.,-p.z);
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(15./max(.1,-p.z),1.3,6.);
    }`,
      fragmentShader: `uniform float alpha; varying float intensity;
    void main(){ gl_FragColor=vec4(1.,.8,.39,alpha*intensity*(1.-smoothstep(.01,.5,length(gl_PointCoord-.5)))); }`,
    }),
  );
  scene.add(motes);
  const red = new T.MeshStandardMaterial({ color: 0xc82c0c, flatShading: true, side: T.DoubleSide });
  const vermilion = new T.MeshStandardMaterial({ color: 0xff561b, flatShading: true, side: T.DoubleSide });
  function fold(material, points) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    g.computeVertexNormals();
    return new T.Mesh(g, material);
  }
  const flock = Array.from({ length: 3 }, (_, i) => {
    const bird = new T.Group();
    for (const side of [-1, 1]) {
      const wing = fold(vermilion, [
        -0.125,
        0,
        0.11,
        0.029,
        0,
        -0.12,
        0.46 * side,
        0.07,
        0.18,
        0.029,
        0,
        -0.12,
        0.46 * side,
        0.07,
        0.18,
        0,
        0.019,
        0.21,
      ]);
      bird.add(wing);
    }
    bird.add(
      fold(
        red,
        [
          0, 0, -0.42, -0.06, 0, 0.16, 0, -0.081, 0.083, 0, 0, -0.42, 0.06, 0, 0.16, 0, -0.081, 0.083, 0,
          -0.08, 0.069, 0, 0, 0.46, 0, 0, -0.128,
        ],
      ),
    );
    bird.scale.setScalar(0.87 - i * 0.17);
    scene.add(bird);
    return bird;
  });
  return (t, s, p) => {
    motes.material.uniforms.clock.value = t;
    motes.material.uniforms.alpha.value = 1 - smooth(0.68, 0.77, p);
    flock.forEach((bird, i) => {
      const advance = smooth(0, 0.22, p);
      const z = (1 - advance) * (-5 - i * 1.4) + advance * (-s - 4.75 - i * 1.13);
      bird.visible = p < 0.71;
      const ox =
        (1 - advance) * (-3.45 - i * 0.74) +
        advance * (lane(-z) + 0.87 + i * 0.68 + smooth(0.59, 0.73, p) * 7);
      const y = (1 - advance) * (6.29 + i * 0.55) + advance * (clamp(-z / run) * top + 1.47 + i * 0.33);
      bird.position.set(ox + 0.58 * sin(t * 0.6 + i), y + 0.24 * cos(t * 0.98 + i * 2.3), z);
      bird.rotation.set(0.13, -1.19 + advance * (1.19 - heading(-z)), 0.18 * sin(t * 1.2 + i));
      const flap = 0.41 + sin(3.3 * t + 2.1 * i) * 0.69;
      bird.children[0].rotation.z = -flap;
      bird.children[1].rotation.z = flap;
    });
  };
}

// Altitude fog is evaluated in world space, after the standard distance fog.
// View-dependent amber scattering brightens the air towards the low sun.
export function airAndLanterns(scene, lamps) {
  const finishes = new Set();
  scene.traverse((mesh) => {
    if (mesh.isMesh && mesh.material.isMeshStandardMaterial) finishes.add(mesh.material);
  });
  for (const finish of finishes) {
    const displaceVertices = finish.onBeforeCompile.bind(finish);
    finish.onBeforeCompile = (shader) => {
      displaceVertices(shader);
      shader.vertexShader =
        'varying vec3 stairWorld;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n stairWorld=(modelMatrix*vec4(transformed,1.)).xyz;',
        );
      shader.fragmentShader =
        'varying vec3 stairWorld;\n' +
        shader.fragmentShader.replace(
          '#include <fog_fragment>',
          `
        #include <fog_fragment>
        vec3 lineOfSight=stairWorld-cameraPosition;
        float range=length(lineOfSight);
        float floorFog=1.-smoothstep(-6.5,2.85,stairWorld.y);
        float veil=floorFog*smoothstep(4.,23.,range);
        float litAir=pow(max(dot(normalize(lineOfSight),normalize(vec3(.82,.55,-.46))),0.),4.);
        float haze=smoothstep(2.,32.,range)*litAir;
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.873,.685),veil*.93);
        gl_FragColor.rgb+=vec3(.37,.211,.069)*haze;
      `,
        );
    };
  }
  // Small sprites reproduce light diffused by airborne dust. They are
  // depth tested so the lamps disappear correctly behind each nosing.
  const source = document.createElement('canvas');
  source.width = source.height = 96;
  const ctx = source.getContext('2d');
  const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [u, a] of [
    [0, 1],
    [0.11, 0.78],
    [0.28, 0.32],
    [0.66, 0.06],
    [1, 0],
  ])
    g.addColorStop(u, 'rgba(255,255,255,' + a + ')');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 96, 96);
  const map = new T.CanvasTexture(source);
  const light = new T.SpriteMaterial({
    map,
    blending: T.AdditiveBlending,
    color: 0xffb557,
    depthWrite: false,
    transparent: true,
    toneMapped: false,
    opacity: 0.64,
  });
  const shade = new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    color: 0x33190c,
    opacity: 0.94,
  });
  const pool = new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    color: 0xffb15b,
    blending: T.AdditiveBlending,
    opacity: 0.39,
    toneMapped: false,
  });
  const ground = new T.PlaneGeometry(0.51, 0.51).rotateX(-PI / 2);
  const lights = lamps.map(({ x, y, z, i }) => {
    const glow = new T.Sprite(light);
    glow.scale.setScalar(0.94);
    glow.position.set(x, y + 0.327, z + 0.071);
    const foot = new T.Mesh(ground, shade);
    foot.position.set(x, y + 0.004, z);
    const warm = new T.Mesh(ground, pool);
    warm.position.set(x, y + 0.009, z);
    scene.add(glow, foot, warm);
    return { glow, foot, warm, i };
  });
  const shine = new T.Sprite(light.clone());
  shine.position.set(0, top + doorHeight * 0.467, -gate + 0.32);
  scene.add(shine);
  return (entry, opening, t) => {
    for (const { glow, foot, warm, i } of lights) {
      warm.visible = foot.visible = glow.visible = entry >= i * 0.015 + 0.46;
      glow.scale.setScalar(0.89 + sin(t * 2.1 + i) * 0.032);
    }
    shine.scale.setScalar(1.74 + opening * 3.6 + 0.16 * sin(t * 1.37));
    shine.material.opacity = (0.24 + opening) * (1 - smooth(0.31, 0.78, opening));
  };
}
