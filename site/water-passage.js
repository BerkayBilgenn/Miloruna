import { compactRendering } from './render-quality.js?v=living-28';
import { createWaterSurface } from './water-surface.js?v=living-28';

const { sin, cos, PI } = Math;
const tau = 2 * PI;
const fract = n => n - Math.floor(n);
const sample = n => fract(sin(n * 87.931 + 41) * 12345.67);

export function smooth(start, end, p) {
  const u = Math.max(0, Math.min(1, (p - start) / (end - start)));
  return u * u * (3 - 2 * u);
}

// Cache the thin reflective skin, the dark lower rim and the two specular
// highlights. Each bubble then needs just one draw, even in the foreground.
function bubbleSprite() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 112;
  const ctx = canvas.getContext('2d');
  ctx.translate(56, 56);
  ctx.beginPath();
  ctx.arc(0, 0, 51, 0, tau);
  const skin = ctx.createRadialGradient(0, -5, 7, 0, 0, 52);
  skin.addColorStop(0, '#90fcff08');
  skin.addColorStop(.63, '#0024392b');
  skin.addColorStop(.84, '#01172a84');
  skin.addColorStop(.94, '#b6f9ef91');
  skin.addColorStop(1, '#faffffc9');
  ctx.fillStyle = skin;
  ctx.fill();
  for (const [x,y,a,b,tilt,color] of [
    [-12,-33,27,9,-.36,'#d7ffff96'], [-18,-36,12,5,-.48,'#ffffff'],
    [28,-26,3,4,.2,'#e4ffffed'], [10,40,18,3,-.2,'#defffbc9'],
  ]) {
    ctx.beginPath();
    ctx.ellipse(x, y, a, b, tilt, 0, tau);
    ctx.fillStyle = color;
    ctx.fill();
  }
  return canvas;
}

// Project a volume of air and silt. Bubbles rise independently of the camera
// and the near ones spread out much faster than the distant suspended dust.
function spray(ctx, sprite, w, h, t, p, line) {
  const amount = smooth(.18,.32,p) * (1 - smooth(.77,.91,p));
  if (!amount) return;
  const travel = smooth(.18,.85,p);
  const surge = 1 - smooth(.29,.47,p);
  const lift = .29 * sin(tau * travel);
  const focal = Math.min(h, 1.45*w);
  ctx.save();
  for (let i = 0; i < 880; i += compactRendering ? 3 : 1) {
    // A few trails of trapped air break loose at the surface. The smaller
    // bubbles lag behind the buoyant lead bubble rather than drifting in sync.
    const air = i < 310;
    const cluster = i < 112;
    const n = cluster ? Math.floor(i / 7) : i;
    const tail = cluster ? i % 7 : 0;
    const size = tail ? .46 * sample(i+180) : sample(n+812);
    const z = fract(sample(n) - travel * .82);
    const depth = cluster ? .40 + 1.28*z : .18 + z*4.6;
    const scale = focal / depth;
    const speed = air ? .31 + .41*sample(n+812) : .032;
    const u = sample(n+1401) - .5;
    const v = fract(sample(n+2711) - speed*t/3.7) - .5;
    const sway = sin(n + t*2.25) * .034 + tail*.015*sin(1.5*t+i);
    const x = w*.5 + scale * (u*(cluster ? 1.94 : 5.3) + sway - .16*sin(travel*PI));
    const y = h*.5 + scale * (v*3.7 - lift + .017*cos(t*2.1+i) + tail*.045);
    if (x < -60 || x > w+60 || y < -60 || y > h+60) continue;
    const along = (x - .5*w) / h;
    const waterline = line + .038*sin(6.3*along-t*1.9) + .021*sin(11.2*along+t*1.36) + .008*sin(26*along-t*2.6);
    const fog = amount * smooth(waterline+.02,waterline+.11,y/h) * (1 - z*z) * smooth(0,.055,z) * (1 - smooth(.4,.5,Math.abs(v)));
    if (fog < .01) continue;
    if (air) {
      const radius = Math.min(.046*focal, scale * (.0035 + size**2 * .021) * (1 + .34*surge));
      const ratio = .91 + .095*sin(5*t+i);
      ctx.globalAlpha = fog * (.84 + .16*surge) * (i < 216 ? 1 : surge);
      ctx.drawImage(sprite, x-radius, y-radius*ratio, 2*radius, 2*radius*ratio);
    } else {
      ctx.globalAlpha = fog * (.32 + .17*cos(i + t));
      ctx.fillStyle = '#c9fff9';
      const r = Math.min(2.4, .7 + scale*.0019);
      ctx.fillRect(x,y,r,r);
    }
  }
  ctx.restore();
}

// The same dive and air volume remain available without a WebGL context.
function paintedSurface(ctx, w, h, t, p, line) {
  ctx.save();
  ctx.beginPath();
  for (let x = 0; x <= w+3; x+=3) {
    const u = (x - .5*w)/h;
    const y = line + .038*sin(6.3*u-t*1.9) + .021*sin(11.2*u+t*1.36) + .008*sin(26*u-t*2.6);
    ctx.lineTo(x,h*y);
  }
  ctx.lineTo(w,h);
  ctx.lineTo(0,h);
  ctx.closePath();
  ctx.clip();
  const start = Math.max(0,line*h);
  const water = ctx.createLinearGradient(0,start,0,h+4);
  water.addColorStop(0,'#8ed9c7');
  water.addColorStop(.25,'#17717c');
  water.addColorStop(1,'#03182b');
  ctx.fillStyle = water;
  ctx.fillRect(0,0,w,h);
  for (let i = 0; i < 38; i += compactRendering ? 2 : 1) {
    const angle = .85*sin(i*15.4 + t*.045);
    const x = w*(.52+.07*sin(p*8));
    const light = ctx.createLinearGradient(0,start,0,h);
    light.addColorStop(0,'#c7ffef28');
    light.addColorStop(1,'#89faff00');
    ctx.beginPath();
    ctx.moveTo(x + h*angle*.4, start);
    ctx.lineTo(x + h*angle*1.45, h);
    ctx.lineTo(x + h*(angle+.08)*1.45, h);
    ctx.lineTo(x + h*(angle+.08)*.4, start);
    ctx.fillStyle = light;
    ctx.fill();
  }
  ctx.restore();
}

export function waterLevel(p) {
  return 1.13 - 1.34 * smooth(.12,.39,p) * (1 - smooth(.665,.94,p));
}

export function createPassage(assets) {
  const surface = createWaterSurface(assets);
  const bubble = bubbleSprite();
  // Compile and upload while the room is idle, before the first full frame.
  surface?.(8,8,0,0,1,[0,0,1,1]);
  return (ctx, w, h, t, p, frame) => {
    const line = waterLevel(p);
    if (line >= 1.105) return;
    const water = surface?.(w,h,t,p,line,frame);
    if (water) ctx.drawImage(water,0,0,w,h);
    else paintedSurface(ctx,w,h,t,p,line);
    spray(ctx,bubble,w,h,t,p,line);
  };
}
