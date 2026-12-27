// What the stations of the North East Line share: the tall opening over the platform, the faces of the floor round it, long friezes in pieces.
import { back, xf, fwd, clip, rect, ccw } from '../station/geo.js';
import { tools } from './kit.js';
const PI = Math.PI, D = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1]);
export const NE = look => ({ NE: { band: false, ...look, accentHex: '#a4a8a9' } }); // no coloured band round the halls: none of the photographs show one
export const slot = (top, w, flip) => ({ NE: flip ? [[-top, -w, -4.1, w], [3.4, -w, top, w]] : [[-top, -w, -3.4, w], [4.1, -w, top, w]] }); // round both flights, with the bridge and the lift between them
export const all = (...f) => p => { for (const q of f) q(p); return p; };
export const noCols = (...ids) => p => { p.columns = p.columns.filter(c => !ids.includes(c.level)); };

export function neTools(k, plan, c) {
  const T = tools(k, plan, c), { lv, Z, mat, M } = T; T.G = M.gloss;
  // the faces round the openings in the floor `id`. fn(L, H, e): x along the face from -L/2, y from the ceiling of the room below up to the floor, +z into the opening. e: { side 's'|'t', sign, i }
  T.brinks = (id, fn, o = {}) => { const up = lv(id), body = plan.bodies.find(b => b.id == up.body), v = (plan.voids || []).filter(q => q.levels?.[0] == id || q.levels?.slice(0, -1).includes(id)); v.forEach((q, i) => { const lo = lv(q.levels[q.levels.indexOf(id)+1]), y0 = lo.y+lo.h, H = up.y-y0; q.ring.forEach((a, j) => { const b = q.ring[(j+1)%q.ring.length], L = D(a, b); if (L < (o.min ?? 5)) return; const m = [(a[0]+b[0])/2, (a[1]+b[1])/2], out = [(b[1]-a[1])/L, -(b[0]-a[0])/L], mid = q.ring.reduce((r, p) => [r[0]+p[0]/q.ring.length, r[1]+p[1]/q.ring.length], [0, 0]); if ((m[0]-mid[0])*out[0]+(m[1]-mid[1])*out[1] < 0) { out[0] *= -1; out[1] *= -1; } const l = back(body.f, m), w = back(body.f, mid), ds = l[0]-w[0], dt = l[1]-w[1], side = Math.abs(ds) > Math.abs(dt) && Math.abs(dt) < .3 ? 's' : 't'; Z(up); k.at(m[0]-out[0]*.012, y0, m[1]-out[1]*.012, Math.atan2(out[0], -out[1]), () => fn(L, H, { side, sign: Math.sign(side == 's' ? ds : dt), i, s: l[0], t: l[1] })); }); }); };
  // a long picture cut into pieces that fit a page. x, y the middle, z the plane. draw(g, W, H) sees the whole of it
  T.frieze = (name, x, y, z, w, h, draw, o = {}) => { const n = Math.ceil(w/(o.piece || 12)), pw = w/n, ppm = Math.min(o.ppm || 60, 2000/pw); for (let i = 0; i < n; i++) k.sign(k.text.cell(`fr-${plan.slug}-${name}-${i}`, pw, h, (g, W, H) => { g.save(); g.translate(-i*W, 0); draw(g, W*n, H); g.restore(); }, { ppm }), x-w/2+pw*(i+.5), y, z, pw, h, o.sign); };
  T.curve = (d, H, h) => [[.12, H+.04], [d*.35, H+.14], [d*.62, H+.4], [d*.84, H+.8], [d*.96, H+1.3], [d, h]].filter(p => p[1] <= h+.01);
  // dashes along both edges of a platform or a hall
  T.dashes = (id, x0, x1, ts, { step = 2.4, len = 1.2, w = .3, mt, at0 = 0, y }) => { for (const t of ts) for (let x = x0+at0; x+len <= x1; x += step) T.inlay(id, [[x, t-w/2], [x+len, t-w/2], [x+len, t+w/2], [x, t+w/2]], mt, y); };
  T.band = (id, x0, t0, x1, t1, mt, y) => T.inlay(id, [[x0, t0], [x1, t0], [x1, t1], [x0, t1]], mt, y);
  // sleeves round the columns of a level: rings [y0, y1, extra radius, material]; round or square
  T.sleeves = (id, key, R, o = {}) => T.columns(id, key, (q, H, r) => { for (const [y0, y1, e, mt] of R(H, r)) o.square ? q.box(0, y0, 0, (r+e)*2, y1-y0, (r+e)*2, mt) : q.cyl(0, 0, y0, y1, r+e, r+e, mt, { n: 28, cap: true, cap0: true }); });
  // a coffered ceiling: ribs both ways under every piece of a level, in plan coordinates
  T.waffle = (id, step, mt, { w = .16, d = .28 } = {}) => { const R = T.room(id); for (const c of R.l.ceilings) { const s = c.map(p => p[0]), t = c.map(p => p[1]), a = [Math.min(...s), Math.min(...t), Math.max(...s), Math.max(...t)], put = r => { const q = clip(ccw(r), ccw(c)); if (q) k.prism(q, null, R.top-d, R.top-.01, mt); }; for (let x = Math.ceil(a[0]/step)*step; x < a[2]; x += step) put(rect(x-w/2, a[1], x+w/2, a[3])); for (let y = Math.ceil(a[1]/step)*step; y < a[3]; y += step) put(rect(a[0], y-w/2, a[2], y+w/2)); } };
  // the two end walls of a platform. fn(w, h) with x along the wall and +z towards the platform
  T.ends = (id, fn) => { const p = plan.platforms.find(q => q.level == id), l = lv(id); Z(l); for (const e of [-1, 1]) { const q = fwd({ s: p.s, t: p.t, yaw: p.yaw }, [e*(p.length/2-.12), 0]); k.at(q[0], l.y, q[1], p.yaw+e*PI/2, () => fn(p.width, l.h, e)); } };
  // a polished sheet with upright waves, from x -L/2 to L/2 on the plane z
  T.wavy = (L, y0, h, z, mt, amp = .05, per = 1.1) => { const n = Math.ceil(L/per)*8, P = i => { const x = -L/2+L*i/n; return [x, z+amp*Math.sin(x/per*2*PI), -amp*2*PI/per*Math.cos(x/per*2*PI)]; }; for (let i = 0; i < n; i++) { const a = P(i), b = P(i+1), N = q => { const l = Math.hypot(q[2], 1); return [q[2]/l, 0, 1/l]; }; k.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y0+h, b[1]], [a[0], y0+h, a[1]], mt, { ns: [N(a), N(b), N(b), N(a)] }); } };
  // black joints over a face of panels
  T.joints = (L, H, y0, { step = 2.4, rows = 1.2, z = .008, w = .03, mt = mat(M.gloss, '#2a2a2c') } = {}) => { const n = Math.round(L/step); for (let i = 0; i <= n; i++) k.box(-L/2+L*i/n, y0, z, w, H, .012, mt, { skip: '-z top bottom' }); for (let y = y0; y <= y0+H+.01; y += rows) k.box(0, y-w/2, z, L, w, .012, mt, { skip: '-z +x -x' }); };
  return T; }
// ---- drawing
export const mark = { // simple figures for the friezes. g canvas, x y the foot, h the height, all in pixels
  walker: (g, x, y, h, col, step = .5, lean = 0) => { g.save(); g.translate(x, y); g.fillStyle = g.strokeStyle = col; g.lineCap = 'round'; g.beginPath(); g.ellipse(lean*h*.1, -h*.92, h*.06, h*.075, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-h*.1+lean*h*.07, -h*.81); g.quadraticCurveTo(lean*h*.08, -h*.86, h*.1+lean*h*.07, -h*.81); g.lineTo(h*.085, -h*.45); g.lineTo(-h*.085, -h*.45); g.fill(); g.lineWidth = h*.075; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q*h*.03, -h*.46); g.lineTo(q*h*.1*step+h*.02, -h*.24); g.lineTo(q*h*.17*step, -h*.02); g.stroke(); } g.lineWidth = h*.05; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q*h*.09, -h*.78); g.lineTo(q*h*(.1+.06*step), -h*.6); g.lineTo(q*h*(.08+.1*step), -h*.45); g.stroke(); } g.restore(); },
  brush: (g, pts, w, col) => { g.strokeStyle = col; g.lineCap = g.lineJoin = 'round'; for (let i = 1; i < pts.length; i++) { g.lineWidth = w*(.55+.6*Math.abs(Math.sin(i*1.7+pts[0][0]))); g.beginPath(); g.moveTo(...pts[i-1]); g.lineTo(...pts[i]); g.stroke(); } },
  fill: (g, W, H, col) => { g.fillStyle = col; g.fillRect(0, 0, W, H); },
  blob: (g, x, y, r, col, R, n = 9, wob = .3) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i <= n; i++) { const a = i%n/n*6.283, q = r*(1-wob/2+wob*((Math.sin(i%n*2.4+x)+1)/2)); i ? g.lineTo(x+Math.cos(a)*q, y+Math.sin(a)*q) : g.moveTo(x+Math.cos(a)*q, y+Math.sin(a)*q); } g.closePath(); g.fill(); } };
export const rng = seed => { let n = seed*7919+13; return () => (n = (n*16807)%2147483647)/2147483647; };
