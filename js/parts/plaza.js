// The open ground between JEM and Westgate at Jurong East, under the railing of the ticket hall: paving, trees, seats and the two storey
// restaurant that stands on its own between the malls. The map gives its outline, its two floors and its name; walls, colours, seats and trees are ours.
import { M, mat } from '../core/kit.js';
import { lit, tree, planter, railing, binPair, bikeRack } from './street.js';
const PI = Math.PI, FONT = '"Noto Sans",Arial,sans-serif', D = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1]);
// station metres. HOUSE is the outline on the map; GROUND what lies open between the malls, west (JEM) to east (Westgate)
const HOUSE = [[21, 90.6], [14.6, 90.4], [-9.1, 46.9], [22.6, 47.8]], GROUND = [[-22.4, 28.6], [33, 28.6], [32.8, 41], [31, 101], [14.8, 101], [-22.2, 38.4]];
const grow = (R, d) => { const c = [R.reduce((a, p) => a+p[0], 0)/R.length, R.reduce((a, p) => a+p[1], 0)/R.length], L = R.map((p, i) => { const q = R[(i+1)%R.length], l = D(p, q); let n = [(q[1]-p[1])/l, -(q[0]-p[0])/l]; if ((p[0]-c[0])*n[0]+(p[1]-c[1])*n[1] < 0) n = [-n[0], -n[1]]; return { n, c: p[0]*n[0]+p[1]*n[1]+d }; }); return R.map((_, i) => { const a = L[(i+R.length-1)%R.length], b = L[i], q = a.n[0]*b.n[1]-a.n[1]*b.n[0]; return [(a.c*b.n[1]-b.c*a.n[1])/q, (a.n[0]*b.c-b.n[0]*a.c)/q]; }); };

const inside = (k, up) => k.text.cell('je-eat-'+up, 6, 4, (g, W, H) => { // what one sees through a window at dusk or by day: lamps, a counter or tables
  const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#f3e3bf'); q.addColorStop(.5, '#d9b98a'); q.addColorStop(1, '#8d6f52'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.fillStyle = '#5b4636'; g.fillRect(0, H*.8, W, H*.2);
  if (!up) { g.fillStyle = '#2f2a27'; g.fillRect(W*.08, H*.2, W*.6, H*.17); for (let i = 0; i < 4; i++) { g.fillStyle = ['#e9b63c', '#efe6d2', '#c65b32', '#efe6d2'][i]; g.fillRect(W*(.1+i*.145), H*.225, W*.12, H*.12); } g.fillStyle = '#ece5d6'; g.fillRect(W*.05, H*.58, W*.66, H*.24); g.fillStyle = '#7a5538'; g.fillRect(W*.05, H*.56, W*.66, H*.03); }
  const T = up ? [.12, .36, .6, .85] : [.84]; for (const x of T) { g.fillStyle = '#6e4a30'; g.fillRect(W*(x-.07), H*.66, W*.14, H*.025); g.fillRect(W*(x-.006), H*.68, W*.012, H*.17); g.fillStyle = '#b3422c'; g.fillRect(W*(x-.1), H*.6, W*.02, H*.22); g.fillRect(W*(x+.08), H*.6, W*.02, H*.22); }
  for (let i = 0; i < 5; i++) { const x = W*(.1+i*.2); g.strokeStyle = '#4a3b30'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H*.09); g.stroke(); g.fillStyle = '#fff6d8'; g.beginPath(); g.ellipse(x, H*.11, W*.03, H*.025, 0, 0, 7); g.fill(); }
}, { ppm: 90 });
const letters = (k, w, h) => k.text.cell(`je-name-${w}`, w, h, (g, W, H) => { g.fillStyle = '#2b2a29'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `600 ${H*.62}px ${FONT}`; g.fillText('McDonald\'s', W/2, H*.7, W*.94); }, { ppm: 110 });

function house(k, far) {
  const R = grow(HOUSE, .4), c = [R.reduce((a, p) => a+p[0], 0)/4, R.reduce((a, p) => a+p[1], 0)/4], dark = mat(M.gloss, '#2b2a29', { rough: .5 }), slats = mat(M.slats, '#a9794d', { size: [.16, 4], rough: .7 }), pale = mat(M.panel, '#d9d4c9', { size: [1.2, 1.2] }), warm = lit(mat(M.gloss, '#c9a878', { rough: .5 }), .3), TOP = 13.6;
  k.poly(R, null, TOP, mat(M.concretePlain, '#b7b2a8'));
  for (let i = 0; i < 4; i++) { let a = R[i], b = R[(i+1)%4]; const L = D(a, b); if (-(b[1]-a[1])*((a[0]+b[0])/2-c[0])+(b[0]-a[0])*((a[1]+b[1])/2-c[1]) < 0) [a, b] = [b, a]; const front = L > 30 && Math.abs(b[1]-a[1]) < 5, small = L < 8;
    k.at((a[0]+b[0])/2, 0, (a[1]+b[1])/2, Math.atan2(b[1]-a[1], b[0]-a[0]), () => {
      const W = (y0, y1, m, z = 0) => k.quad([-L/2, y0, z], [L/2, y0, z], [L/2, y1, z], [-L/2, y1, z], m); W(-.4, .25, dark); W(4, 5.3, dark); W(9.2, 9.7, dark); W(9.7, TOP, i%2 && !front ? slats : pale); k.box(0, TOP-.12, 0, L+.3, .16, .3, dark); k.solid(0, -.2, L, .4, 0, 9);
      const n = Math.max(1, Math.round(L/3)), w = L/n; for (const [y0, y1, up] of [[.25, 4, 0], [5.3, 9.2, 1]]) { if (far || small) { W(y0, y1, warm); } else for (let j = 0; j < Math.max(1, Math.round(L/6)); j++) { const m = Math.max(1, Math.round(L/6)), v = L/m; k.sign(inside(k, up), -L/2+(j+.5)*v, (y0+y1)/2, .01, v, y1-y0, { glow: .55 }); }
        if (!far) { k.glass([-L/2, y0, .13], [L/2, y0, .13], [L/2, y1, .13], [-L/2, y1, .13], { color: '#93a5a2', alpha: .16 }); for (let j = 0; j <= n; j++) k.box(-L/2+j*w, y0, .1, .09, y1-y0, .16, dark, { skip: 'top bottom' }); k.box(0, y0+(up ? 1.05 : 2.6), .1, L, .06, .14, dark); } }
      if (front) { k.sign(letters(k, 6, 1), 0, 4.65, .03, 6, 1, { glow: 1 }); k.box(0, 3.72, .95, L-.6, .14, 1.9, mat(M.gloss, '#3a3836', { rough: .6 })); k.box(0, 3.66, .95, L-1.4, .06, 1.5, slats, { skip: 'top' });
        if (!far) { for (const x of [-1, 1]) { k.box(x*1, .25, .14, .05, 2.3, .05, M.steel); k.box(x*2.05, .05, .16, .12, 3.6, .22, dark); } for (let x = -L/2+2; x < L/2-1; x += 3.4) k.box(x, 3.62, .95, .3, .05, .3, lit(M.lampSoft, 2)); } }
      else if (!small) k.sign(letters(k, 4.5, .8), front ? 0 : L/2-7, 4.65, .03, 4.5, .8, { glow: 1 }); }); } }

const table = (k, x, z, a, c) => k.at(x, 0, z, a, () => { k.instance('je-table-'+c, 0, 0, 0, 0, q => { const m = mat(M.wood, '#9a6e46'), s = mat(M.steel, '#55595b'); q.cyl(0, 0, .06, .72, .035, .035, s, { n: 8 }); q.cyl(0, 0, 0, .06, .26, .22, s, { n: 14, cap: true }); q.cyl(0, 0, .72, .76, .42, .42, m, { n: 20, cap: true, cap0: true });
  for (const e of [0, 1, 2, 3]) { const u = e*PI/2+.78; q.push(Math.cos(u)*.82, 0, Math.sin(u)*.82, u); q.box(0, .43, 0, .4, .04, .4, m, { bevel: .01 }); q.box(.19, .47, 0, .03, .4, .38, m, { bevel: .01 }); for (const i of [-.16, .16]) for (const j of [-.16, .16]) q.box(i, 0, j, .03, .43, .03, s); q.pop(); }
  if (c) { q.cyl(0, 0, .7, 2.55, .025, .025, s, { n: 8 }); const n = 8, r = 1.45; for (let i = 0; i < n; i++) { const p = i/n*2*PI, u = (i+1)/n*2*PI; q.tri([0, 2.72, 0], [Math.cos(u)*r, 2.28, Math.sin(u)*r], [Math.cos(p)*r, 2.28, Math.sin(p)*r], mat(M.paint, c, { rough: .8 }), { two: true }); } } }); k.solid(0, 0, 1.1, 1.1, 0, .8); });

/** The plaza of Jurong East in the frame of the station: y = 0 is the street. */
export function malls(k, plan, far) {
  if (plan.slug != 'jurong-east') return; house(k, far); const y = .05, pale = mat(M.granite, '#b9b2a5', { size: [1.2, .6] }), band = mat(M.granite, '#77716a', { size: [1.2, .6] }); k.poly(GROUND, [HOUSE], y, far ? mat(M.concretePlain, '#b9b2a5') : pale); GROUND.forEach((a, i) => { const b = GROUND[(i+1)%GROUND.length]; k.wall(a[0], a[1], b[0], b[1], y-.4, y, mat(M.granite, '#8d877d'), { two: true }); });
  if (far) return; const at = (f, a, b) => a+(b-a)*f, west = t => t < 38.4 ? -22.4 : at((t-38.4)/62.6, -22.2, 14.8), east = t => at((t-41)/60, 32.8, 31);
  for (let t = 31.4; t < 46; t += 3.6) k.rect(west(t+.35)+.1, t, Math.min(33, east(t))-.1, t+.35, y+.004, band); // dark strips that run on from mall to mall
  for (const t of [52, 60, 68, 76, 84, 92]) { k.rect(east(t)-9.6, t, east(t)-.3, t+.35, y+.004, band); }
  k.push(0, y, 0);
  for (const [s, t, w, d, i] of [[-15.5, 34.5, 5, 2.2, 0], [-3.5, 34.5, 5, 2.2, 1], [8.5, 34.5, 5, 2.2, 2], [20.5, 34.5, 5, 2.2, 3]]) { k.at(s, 0, t, 0, () => { planter(k, { w, d, h: .5, wall: mat(M.granite, '#8f887c'), plants: i%2 ? 'mixed' : 'hedge', ph: .45 }); k.at(0, .3, 0, 0, () => tree(k, { kind: 'young', h: 5.2, seed: i })); k.solid(0, 0, w, d, 0, 1); for (const e of [-1, 1]) k.instance('je-bench', 0, 0, e*(d/2+.32), 0, q => { for (let j = 0; j < 4; j++) q.box(0, .41, -.18+j*.12, 4.2, .045, .095, mat(M.wood, '#9c7248'), { bevel: .01 }); for (const x of [-1.7, 0, 1.7]) q.box(x, 0, 0, .08, .41, .44, mat(M.steel, '#5b6062')); q.solid(0, 0, 4.2, .5, 0, .47); }); }); }
  for (const [s, t, a, c] of [[-4, 42.6, .2, '#8f2f27'], [-.4, 43.6, .9, 0], [3.4, 42.4, .5, '#8f2f27'], [11.4, 43.6, .1, 0], [14.8, 42.4, .7, '#8f2f27'], [18.6, 43.4, .3, 0], [25.8, 52, .2, '#d8cdb6'], [26, 56.4, .8, 0], [25.6, 60.6, .4, '#d8cdb6'], [-12.4, 41.8, .3, '#d8cdb6'], [-9.8, 38.8, .8, 0]]) table(k, s, t, a, c);
  for (const [s, t] of [[7.4, 44.6], [-19.6, 37.2], [29.6, 44]]) k.at(s, 0, t, 0, () => binPair(k)); k.at(30.6, 0, 33, PI/2, () => bikeRack(k, { n: 6 }));
  for (const [s, t] of [[-19.4, 32], [2.5, 32], [26.5, 32], [28.6, 48], [27.6, 72], [26.8, 94]]) k.instance('je-lamp', s, 0, t, 0, q => { const m = mat(M.gloss, '#3d4144'); q.cyl(0, 0, 0, 4.1, .06, .045, m, { n: 10 }); q.cyl(0, 0, 4.1, 4.2, .3, .26, m, { n: 18, cap: true, cap0: true }); q.cyl(0, 0, 4.05, 4.1, .24, .24, lit(M.lampSoft, 2), { n: 18, cap: true, cap0: true }); q.solid(0, 0, .2, .2, 0, 4); });
  k.pop(); }
