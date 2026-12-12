import { canvasDensity, compactRendering } from './render-quality.js?v=living-28';
// A tile of wave slopes, shared by the swells, the finer capillary waves
// and the narrow bands of sunlight. Integer wave vectors make it seamless.
function slopeField() {
  const n = 256;
  const data = new Float32Array(n * n * 4);
  const table = Float32Array.from({ length: n }, (_, i) => Math.cos(i * 2 * Math.PI / n));
  for (let i = 1; i <= (compactRendering ? 32 : 48); i++) {
    const angle = 2.399963 * i;
    const frequency = 2.5 + i * i / 95;
    const kx = Math.round(Math.cos(angle) * frequency);
    const kz = Math.round(Math.sin(angle) * frequency);
    const scale = 11 / (1 + frequency * 0.035);
    for (let y = 0; y < n; y++) {
      let phase = i * i * 37 + y * kz;
      for (let j = y * n * 4, end = j + n * 4; j < end; j += 4, phase += kx) {
        const slope = table[phase & 255] * scale;
        data[j] += slope * kx / frequency;
        data[j + 1] += slope * kz / frequency;
        data[j + 2] += table[(phase + 64) & 255] * scale;
        data[j + 3] += table[(phase + i * 43) & 255] * scale;
      }
    }
  }
  return new Uint8Array(new Uint8ClampedArray(data.map(v => v + 128)).buffer);
}

const vertex = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = vec2(p.x, 1.0-p.y);
  gl_Position = vec4(p*2.0-1.0, 0, 1);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 pixel;
uniform sampler2D waves, stone, sky;
uniform float aspect, time, progress, level;
uniform vec4 frame;

vec3 outside(vec2 coords) {
  vec2 st = clamp(coords, 0.001, 0.999);
  return mix(texture(stone, st).rgb, texture(sky, st).rgb, smoothstep(.4,.64,progress));
}

void main() {
  float t = time;
  float p = progress;
  float along = (uv.x-.5)*aspect;
  float swell = .038*sin(6.3*along-t*1.9) + .021*sin(11.2*along+t*1.36)
              + .008*sin(26.0*along-t*2.6);
  float rough = texture(waves,vec2(along*.42-.032*t,.059*t)).b-.5;
  float capillary = texture(waves,vec2(along*1.92+.09*t,.044*t)).a-.5;
  float d = uv.y-level-swell-.058*rough-.013*capillary;
  if (d < -.016) { pixel = vec4(0); return; }

  // Cast the view ray up to the water ceiling. As the eye dives it pitches
  // down, then turns towards the shafts of light on the way back up.
  float dive = smoothstep(.22,.46,p)*(1.0-smoothstep(.57,.86,p));
  float rising = smoothstep(.42,.7,p);
  float pitch = .17 + .26*dive + .22*rising - .12*sin(p*7.2);
  vec2 q = vec2(along, .5-uv.y);
  float roll = .04*sin(9.*p) + .015*sin(t*1.27);
  q = mat2(cos(roll),sin(roll),-sin(roll),cos(roll)) * q;
  vec3 ray = normalize(vec3(q.x, q.y*cos(pitch)+sin(pitch), cos(pitch)-q.y*sin(pitch)));
  float depth = .45 + 1.36*dive;
  float height = max(.07, ray.y);
  vec2 pos = ray.xz * (depth/height) + vec2(.13*sin(p*9.), 5.6*p);
  vec4 a = texture(waves, pos*.098 + t*vec2(.017,.012))-.5;
  vec4 b = texture(waves, pos.yx*.223 + t*vec2(-.035,.016) + a.rg*.027)-.5;
  vec4 c = texture(waves, pos*.571 + t*vec2(-.025,-.034) + b.gr*.017)-.5;
  vec2 slope = 1.19*a.rg + .67*b.gr + .32*c.rg;
  vec3 normal = normalize(vec3(-slope.x, 1., -slope.y));
  // Light beyond the critical angle is reflected back into the pool.
  float incidence = max(0., dot(ray,normal));
  float transmit = smoothstep(.653,.734,incidence);
  vec3 through = refract(ray, -normal, 1.333);
  vec2 skyUV = vec2(.53 + through.x*.47, .57 - through.z*.37);
  vec3 daylight = outside(skyUV);
  float warm = smoothstep(.45,.78,p);
  vec3 light = mix(vec3(.64,1.,.91), vec3(1.,.94,.72),warm);
  vec3 sun = normalize(vec3(.07+.16*sin(p*8.), .79, .61));
  float spark = pow(max(0., dot(through,sun)), 26.);
  float caustic = pow(max(0.,1.-abs(a.b+b.a*.8+c.b*.33)*3.),4.);
  vec3 ceiling = mix(vec3(.044,.21,.24),vec3(.24,.59,.58), incidence*incidence);
  ceiling += (.82 + .38*b.b)*transmit*(daylight*vec3(.59,.83,.88)+.115*light);
  ceiling += light*(.115*caustic+.48*spark+.15*pow(incidence,8.));

  // Suspended particles scatter light along a fan of directions. Different
  // frequencies drift independently so the shafts open and close under waves.
  vec2 source = vec2(.08+.13*sin(8.*p),.82-.36*rising);
  vec2 toSun = q-source;
  float theta = atan(toSun.x, -toSun.y);
  float cone = exp(-.72*abs(theta));
  float beam = texture(waves, vec2(.145*theta-.013*t,.013*t)).b;
  float fine = texture(waves, vec2(.57*theta+.009*t,-.019*t)).a;
  float bands = pow(max(.0, .55*beam+.45*fine), 2.6);
  float column = exp(-1.64*length(toSun));
  vec3 deep = mix(vec3(.009,.058,.097),vec3(.018,.29,.32),smoothstep(-.35,.56,ray.y));
  vec3 color = mix(deep, ceiling, smoothstep(.035,.63,ray.y)*(.96-.24*dive));
  color += vec3(.48,.97,.95)*cone*(.035+bands*.72)*(.33+column);
  color += light * (.36+.29*warm)*column*column;
  color *= 1.0 - .14*min(1., dot(q,q));

  // Light bends twice in the curved film as it meets the lens. Thin ridges
  // show an inverted reflection of the room or sky just above the water.
  float edge = exp(-abs(d)*18.);
  vec2 reflected = (vec2(uv.x,level+swell-abs(d)*1.66)-frame.xy)/frame.zw;
  reflected += vec2(rough*.046, .055*sin(31.*d+rough)*edge) + a.rg*.042;
  vec3 film = outside(reflected);
  color = mix(color, film*vec3(.68,.96,.94), .72*edge);
  float rim = d + .004*rough;
  color *= 1.-.42*exp(-abs(rim-.013)*143.);
  float filmWidth = .019 + .023*rough + .016*capillary;
  float glint = .8 + 1.3*rough + .65*capillary;
  color += light*(.86*exp(-abs(rim)*465.) + .25*exp(-abs(rim+.006)*580.)
                     + .23*exp(-abs(rim-filmWidth)*280.))*glint;
  // Roll off specular highlights so the ripples survive the bright exit.
  vec3 excess = max(vec3(0.), color-.73);
  color = min(color,vec3(.73)) + .27*(1.-exp(-excess/.27));
  float alpha = smoothstep(-.014,-.002,d);
  pixel = vec4(color, alpha);
}`;

export function createWaterSurface(assets) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const gl = canvas.getContext('webgl2', {
    antialias: false, depth: false, alpha: true, premultipliedAlpha: false,
  });
  if (!gl) return;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('Water surface unavailable', gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const location = name => gl.getUniformLocation(program, name);
  for (const [index, name] of ['waves', 'stone', 'sky'].entries()) {
    gl.activeTexture(gl.TEXTURE0 + index);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    if (index === 0) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, slopeField());
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, index === 1 ? assets.growth : assets.moon);
      for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
        gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
      }
    }
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1i(location(name), index);
  }
  const uniforms = ['aspect', 'time', 'progress', 'level', 'frame'].map(location);
  return function surface(w, h, t, p, line, frame) {
    if (gl.isContextLost()) return;
    const ratio = canvasDensity(w, h, { desktopRatio: 1.5, desktopPixels: 980000,
      compactRatio: 1, compactPixels: 360000 });
    const width = Math.round(w * ratio), height = Math.round(h * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    gl.uniform1f(uniforms[0], w / h);
    gl.uniform1f(uniforms[1], t);
    gl.uniform1f(uniforms[2], p);
    gl.uniform1f(uniforms[3], line);
    gl.uniform4fv(uniforms[4], frame);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return canvas;
  };
}
