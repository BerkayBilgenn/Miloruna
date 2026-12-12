// A bead on the lens has a rounded lower edge. Once it starts slipping, the
// top stays pinned a little longer and stretches into the film left behind.
const { sin, cos, min, max, random, PI } = Math;
const body = new Path2D('M0 -1 C.48 -1 .94 -.36 .99 .17 C1.02 .75 .55 1 -.07 1 C-.72 1 -1 .64 -.99 .2 C-.96 -.36 -.49 -1 0 -1Z');

function shading() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 112;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(46,0,0,46,56,56);
  ctx.shadowBlur = 5;
  ctx.shadowColor = '#000c1b95';
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#00112618';
  ctx.fill(body);
  ctx.shadowColor = 'transparent';
  ctx.clip(body);
  const rim = ctx.createRadialGradient(0,.09,.26,0,0,1.01);
  rim.addColorStop(0,'#b6ebff00');
  rim.addColorStop(.55,'#0123320f');
  rim.addColorStop(.84,'#03152361');
  rim.addColorStop(.96,'#06131fb8');
  rim.addColorStop(1,'#e7ffffa8');
  ctx.fillStyle = rim;
  ctx.fill(body);
  const caustic = ctx.createRadialGradient(.15,.91,.02,.15,1.06,.85);
  caustic.addColorStop(0,'#fff7dfff');
  caustic.addColorStop(.23,'#ffefcda1');
  caustic.addColorStop(.62,'#def9fb36');
  caustic.addColorStop(1,'#e6fffe00');
  ctx.fillStyle = caustic;
  ctx.fill(body);
  ctx.fillStyle = '#fcfff8ed';
  ctx.fill(new Path2D('M-.76 -.14 Q-.55 -.76 -.09 -.83 C-.05 -.75 -.13 -.65 -.29 -.58 Q-.58 -.43 -.76 -.14Z'));
  ctx.beginPath();
  ctx.ellipse(.14,-.76,.068,.044,.19,0,2*PI);
  ctx.fill();
  return canvas;
}

let gloss;
function paintDrop(ctx, moon, frame, x, y, r, stretch, skew, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.transform(r, 0, r*skew, r*stretch, x, y);
  if (r > 3) {
    // The convex water surface forms an inverted, wider view of the same
    // moving sky. Sample the original painting, never the text or controls.
    const [left,top,width,height] = frame;
    const span = min(height*.24, r*10);
    const sx = max(span, min(width-span, x-left));
    const sy = max(span, min(height-span, y-top));
    ctx.save();
    ctx.clip(body);
    ctx.globalAlpha *= .62;
    ctx.scale(-1,-1);
    ctx.drawImage(moon, (sx-span)*moon.width/width, (sy-span)*moon.height/height,
      2*span*moon.width/width, 2*span*moon.height/height, -1,-1,2,2);
    ctx.restore();
  }
  ctx.drawImage(gloss, -1.22,-1.22,2.44,2.44);
  ctx.restore();
}

function trail(ctx, d, w, h, r, alpha) {
  if (d.path.length < 2) return;
  // Wet tracks thin from the top as the film breaks up behind the moving bead.
  ctx.lineCap = 'round';
  for (let i=1; i<d.path.length; i++) {
    const a = d.path[i-1], b = d.path[i];
    const film = max(0, 1 - (d.age - b.time)/1.05);
    ctx.globalAlpha = alpha * film * .16;
    ctx.lineWidth = max(.5, r * .59 * film);
    ctx.strokeStyle = '#001120';
    ctx.beginPath();
    ctx.moveTo(a.x*w, a.y*h);
    ctx.lineTo(b.x*w, b.y*h);
    ctx.stroke();
    ctx.globalAlpha = alpha * film * .31;
    ctx.lineWidth = max(.45,r*.12*film);
    ctx.strokeStyle = '#ceeff7';
    ctx.stroke();
    if (b.residue) {
      const size = r * .36 * film;
      ctx.globalAlpha = alpha * film * .75;
      ctx.drawImage(gloss, b.x*w - size/2, b.y*h - size/2, size, size);
    }
  }
}

export function wetLens(w, compact) {
  gloss ??= shading();
  const drops = [];
  const count = compact ? 7 : Math.round(min(20,max(9,w/85)));
  function bead(x, y, radius, moving) {
    drops.push({
      x,y, origin:x, radius, moving, age:0, speed:0, path:[],
      release:.18 + random()*1.35, seed:random()*2*PI,
      life:moving ? 8 + 3*random() : 3.4 + 4.7*random(),
    });
  }
  // Unevenly spaced rivulets and groups of smaller droplets held by surface tension.
  for (let i=0; i<count; i++) {
    const x = (i+.13+.74*random())/count;
    const y = .02+.78*random()**1.65;
    bead(x,y,.008+.012*random(),true);
    for (let j=0; j<(compact ? 2 : 4); j++) {
      bead(x+(random()-.5)*.08, y+(random()-.5)*.13, .0016+.004*random(),false);
    }
  }
  for (let i=0; i<count*(compact ? 4 : 8); i++) bead(random(),random(),.0012+.005*random()**3,false);

  let last;
  return (ctx, moon, frame, width, height, t, level) => {
    const dt = last === undefined ? 0 : min(.09,max(0,t-last));
    last = t;
    const unit = min(1080, height, width*1.54);
    const view = [frame[0]*width,frame[1]*height,frame[2]*width,frame[3]*height];
    ctx.save();
    for (const d of drops) {
      if (d.age >= d.life) continue;
      // The falling waterline leaves each bead in place at a different time.
      if (!d.age && level < d.y) continue;
      d.age += dt;
      const drying = min(1, max(0,(d.life-d.age)/1.75));
      const r = d.radius * unit * (.48+.52*drying);
      const alpha = drying * min(1,d.age/.13) * (d.moving ? .93 : .74);
      if (d.moving && d.age > d.release) {
        // Drag limits terminal velocity. Local pinning briefly slows each run.
        const drag = .76 + .24*sin(48*d.y+d.seed);
        const target = drag * min(.21, .155*(d.radius/.015)**1.6);
        d.speed += (target-d.speed) * (1-Math.exp(-dt*4));
        d.y += d.speed*dt;
        d.x = d.origin + (r/width)*(.54*sin(19*d.y+d.seed)+.13*cos(51*d.y)) * min(1,(d.age-d.release)*2);
        for (const small of drops) {
          if (small.moving || !small.age || small.age >= small.life) continue;
          const dx = (d.x-small.x)*width, dy = (d.y-small.y)*height;
          if (dx*dx+dy*dy < (r+small.radius*unit)**2) {
            d.radius = Math.cbrt(d.radius**3 + small.radius**3);
            small.age = small.life;
          }
        }
        const tail = d.path.at(-1);
        if (!tail || d.age-tail.time > .047) d.path.push({ x:d.x, y:d.y, time:d.age, residue:random()<.18 });
        if (d.age-d.path[0].time > 1.05) d.path.shift();
        trail(ctx,d,width,height,r,alpha);
      }
      if (d.y < 1.05) {
        const stretch = 1 + d.speed*2.3 + .06*sin(d.seed+36*d.y);
        paintDrop(ctx,moon,view,d.x*width,d.y*height,r,stretch,.11*sin(d.seed+25*d.y),alpha);
      } else if (d.path[0]?.y > 1.04) d.age = d.life;
    }
    ctx.restore();
    return drops.some(d => d.age < d.life);
  };
}
