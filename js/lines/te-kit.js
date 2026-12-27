// What the stations of the Thomson-East Coast Line share: a bright curved hood with a line of lamps over the platform doors, a tall opening
// between hall and platform, and one long wall that carries a picture or a material through all the floors.
import { takeWall, tools } from './kit.js';
import { kit as ccKit } from './cc-kit.js';
import { neTools } from './ne-kit.js';
import { back } from '../station/geo.js';
const PI = Math.PI;
// light surfaces come out brighter than their colour, ceilings most of all: tone them down in one place
export const tone = (hex, f) => '#'+[1, 3, 5].map(i => Math.round(Math.min(255, parseInt(hex.slice(i, i+2), 16)*f)).toString(16).padStart(2, '0')).join('');
const dim = q => q && { ...q, ...(q.ceilingHex ? { ceiling: /gr[ea]y|dark/i.test(q.ceiling) ? q.ceiling : 'Grey-'+q.ceiling[0].toLowerCase()+q.ceiling.slice(1), ceilingHex: tone(q.ceilingHex, .92) } : null), ...(q.floorHex ? { floorHex: tone(q.floorHex, .86) } : null) };
export const te = o => ({ TE: { band: false, lights: 'bars', ...dim(o), hall: dim(o.hall), plat: dim(o.plat) } });
// openings round both flights with the bridge to the lift between them. b: lift opens towards -s. t0, t1 the two long edges
export const slot = (top, t0, t1, b, top1 = top) => b ? [[-top, t0, -4.1, t1], [3.4, t0, top1, t1]] : [[-top, t0, -3.4, t1], [4.1, t0, top1, t1]];
// the usual arrangement: gates at both ends, one long wall of the hall flush with the doors below (on `side`), the hall open to the platform there
export const tall = (side, top, near, far, o = {}) => ({ hall: { TE: { kind: 'ends', side: -side, notch: [side], plat: 3.9, h: o.h ?? 5, ...o.hall } }, voids: { TE: slot(top, ...(side < 0 ? [-far, near] : [-near, far]), o.back, o.top1) } });
// the same from the width of the platform and of the flight
export const deep = (side, W, w, top, o = {}) => tall(side, top, o.near ?? w/2+1, Math.min(W/2-.06, w/2+2.62), o);
// two flights in a row with a landing hung in between: openings of the hall before, over and behind the landing. mid: its two ends; end: how far the hall is open on the far side
export const landing = (side, near, far, { top, mid: [a, b], lift, back, end }, o = {}) => { const [t0, t1] = side < 0 ? [-far, near] : [-near, far], g0 = lift-(back ? 4.1 : 3.4), g1 = lift+(back ? 3.4 : 4.1), lo = Math.min(top, end), hi = Math.max(top, end), v = []; const add = (x, y) => { if (y-x > .5) v.push([x, t0, y, t1]); }; for (const [x, y] of [[lo, g0], [g1, hi]]) { add(x, Math.min(y, a)); add(Math.max(x, a), Math.min(y, b)); add(Math.max(x, b), y); }
  return { ...tall(side, 1, 1, 1, o), voids: { TE: v } }; };
export const bare = (p, ...ids) => { p.columns = p.columns.filter(c => !ids.includes(c.level)); return p; };
// maps, extinguishers and lit posters on a wall with depth stand in front of its slats, d further out
export const proud = (p, side, d, id = 'TE') => { const l = p.levels.find(l => l.id == id), f = l && p.bodies.find(b => b.id == l.body)?.f; if (f) for (const q of p.stuff) if (q.level == id && ['network', 'locality', 'fire', 'ad'].includes(q.kind) && Math.cos(q.yaw-f.yaw)*side < -.9) { q.s -= Math.sin(q.yaw)*d; q.t += Math.cos(q.yaw)*d; } return p; };
export const noAds = (p, id, side) => { p.stuff = p.stuff.filter(q => !(q.kind == 'ad' && q.level == id && (!side || Math.sign(back(p.bodies.find(b => b.id == (p.levels.find(l => l.id == id).body)).f, [q.s, q.t])[1]) == side))); return p; };
export const wall = (p, name, id, w, o) => { takeWall(p, name, id, w, o); return p; };
export const rnd = seed => { let n = seed*7919+13; return () => (n = (n*16807)%2147483647)/2147483647; };

// a lift tower one can look into: a frame of posts and bars round clear or tinted glass, from the lowest floor in `ids` to `top` above the floor it ends at. board: lit poster boards at its foot
export const glassLift = (T, k, plan, c, ids, { frame, glass = '#8fa09c', alpha = .16, top = 2.7, step = 1.15, post = .16, bar = .07, board, r = 1.42 } = {}) => ids.forEach((id, n) => plan.moves.filter(m => m.kind == 'lift' && m.lvl0 == id).forEach(m => { const l = T.lv(id), h = m.rise+(n == ids.length-1 ? top : 0); T.Z(l); k.at(m.from[0], l.y, m.from[2], m.yaw, () => { for (const x of [-r, r]) for (const z of [-r, r]) k.box(x, 0, z, post, h, post, frame); const rows = Math.round(h/step);
    for (const [x, z, a] of [[0, r, 0], [0, -r, PI], [-r, 0, -PI/2], [r, 0, PI/2]]) k.at(x, 0, z, a, () => { const y0 = x > 0 ? 2.5 : .12; for (let j = 0; j <= rows; j++) { const y = j*h/rows; if (y < y0-.1 && j || x > 0 && Math.abs(y-m.rise-1.2) < 1.2) continue; k.box(0, Math.max(0, Math.min(y, h-bar)), 0, r*2, bar, bar, frame); } if (x > 0) return; for (const u of [-r/3, r/3]) k.box(u, 0, 0, bar*.8, h, bar*.8, frame); k.glass([-r, y0, 0], [r, y0, 0], [r, h, 0], [-r, h, 0], { color: glass, alpha }); if (board && !n) { k.box(0, .35, .05, r*1.5, 1.7, .08, c.mat(c.M.gloss, '#26282a', { rough: .5 })); k.box(0, .45, .095, r*1.38, 1.5, .012, c.mat(c.M.lampSoft, board, { glow: .9 }), { skip: '-z' }); } }); }); }));

export function kit(k, plan, c) {
  const T = Object.assign(neTools(k, plan, c), ccKit(k, plan, c)), { M, mat, lv, Z } = T, bodyOf = id => plan.bodies.find(b => b.id == lv(id).body) || plan.bodies[0]; T.lampM = mat(M.lamp, '#fffdf6', { glow: 2.4 });
  // the hood over the doors: a curved bright metal sheet with lamps, closed up to the ceiling of the low strip. Where the opening reaches the wall
  // over the doors, a sloping white ledge covers its back, so that nothing is hollow when one looks down from the hall
  T.apron = (plat, mid, a, b, t0, t1, mt) => T.in('TE', () => { const H = T.lv('TE').y, P = T.lv(plat), m = T.lv(mid), y0 = P.y+P.h-H-.05, h = m.y-H-y0; if (h > .1) for (const s of [a, b]) k.box(s, y0, (t0+t1)/2, .12, h, t1-t0, mt); }); // the two ends of a hung landing, from the platform's ceiling up to its floor
  T.hood = (id, { mt = mat(M.enamel, '#bcbebd', { rough: .24, metal: .3, size: [2.4, 9] }), ledge = mat(M.enamel, '#bfbfbb', { size: [2.4, 9] }), side = 0, lamps = true, out = 1.3, top } = {}) => { const h = lv(id).h, y = top ?? Math.min(3.84, h-.03), v = (plan.voids || []).some(q => q.levels?.at(-1) == id), prof = [[.34, 3.06], [.34+(out-.34)*.15, 3.06+(y-3.06)*.42], [.34+(out-.34)*.4, 3.06+(y-3.06)*.72], [.34+(out-.34)*.7, 3.06+(y-3.06)*.92], [out, y]]; T.hoodY = y; T.hoodOut = out;
    T.over(id, side, prof, mt); T.over(id, side, v ? [[out, y], [out, y+.16], [.12, y+.95]] : [[out, y], [out, h]], ledge); if (lamps) T.doors(id, (L, H, hh, p, tr) => { if (side && tr.side != side) return; for (let x = -L/2+1.2; x < L/2-1; x += 2.35) k.instance('te-hoodlamp', x, y-.035, out-.2, 0, g => g.quad([-.8, -.05, -.12], [.8, -.05, -.12], [.8, 0, .12], [-.8, 0, .12], T.lampM)); }); };
  // every upright face on one long side (+1 or -1 across the platform, in the frame of the hall): above the doors, the edge of the floor of the hall, the wall of the hall.
  // fn(L, H, u, v, part): local x from -L/2, y from 0 up, +z into the room. u: metres along the wall as one reads it, v: metres above the platform
  T.faces = (side, fn, { hall = 'TE', plat = 'P:TE', parts = 'brink hall', min = 1, mids = [] } = {}) => { const f = bodyOf(hall).f, y0 = lv(plat).y;
    if (parts.includes('hall')) T.walls(hall, (L, H, w) => { const d = T.dir(w); if (d[1]*side < .8) return; const a = back(f, w.a)[0], b = back(f, w.b)[0], sg = Math.sign(b-a); k.at(L/2, 0, 0, 0, () => fn(L, H, sg*(a+b)/2, lv(hall).y-y0, 'hall')); }, { min });
    if (parts.includes('brink')) for (const id of [hall, ...mids]) T.brinks(id, (L, H, e) => { if (e.side == 't' && e.sign == side) k.at(0, 0, .014, 0, () => fn(L, H, -side*e.s, lv(id).y-H-y0, 'brink')); });
    if (parts.includes('door')) T.doors(plat, (L, H, h, p, tr) => { const flip = Math.cos(p.yaw-f.yaw) < 0 ? -1 : 1; if (tr.side*flip != side) return; const q = { z: .35, y: 3.06 }, c0 = back(f, [p.s, p.t])[0]; k.at(0, q.y, q.z+.012, 0, () => fn(L, h-q.y, -side*c0, q.y, 'door')); }); };
  // one picture over all these faces, drawn in metres: draw(g, u0, u1, v0, v1), x = u, y = -v
  T.mural = (name, side, draw, { ppm = 44, piece = 12, z = .012, y0 = 0, glow, ...o } = {}) => { let n = 0; T.faces(side, (L, H, u, v, part) => { const a = part == 'hall' ? Math.max(y0, .1) : 0, h = H-a, m = Math.ceil(L/piece), w = L/m; for (let i = 0; i < m; i++) { const u0 = u-L/2+w*i; k.sign(k.text.cell(`mu-${plan.slug}-${name}-${n++}`, w, h, (g, W, HH) => { g.save(); g.scale(W/w, HH/h); g.translate(-u0, v+a+h); draw(g, u0, u0+w, v+a, v+a+h); g.restore(); }, { ppm: Math.min(ppm, 2000/w) }), -L/2+w*(i+.5), a+h/2, z, w, h, glow ? { glow } : {}); } }, o); };
  // the same faces in one material, and upright or level ribs standing on them
  T.cover = (side, mt, { d = .02, y0 = .12, ...o } = {}) => T.faces(side, (L, H, u, v, part) => { const a = part == 'hall' ? y0 : 0; k.box(0, a, d/2, L, H-a, d, mt, { skip: '-z' }); }, o);
  T.ribs = (side, mts, { step = .6, w = .1, d = .16, y0 = .12, seed = 5, jitter = 0, z = 0, ...o } = {}) => { const R = rnd(seed); mts = [].concat(mts); T.faces(side, (L, H, u, v, part) => { const a = part == 'hall' ? y0 : 0, n = Math.floor(L/step); for (let i = 0; i < n; i++) { const q = d*(1+jitter*(R()-.5)); k.box(-L/2+(i+.5)*L/n, a, z+q/2, w, H-a, q, mts[Math.floor(R()*mts.length)], { skip: '-z top bottom' }); } }, o); };
  T.bars = (side, fn, o = {}) => T.faces(side, (L, H, u, v, part) => { const a = part == 'hall' ? .12 : 0; for (const [y, h, d, mt] of fn(H-a, v+a, part)) k.box(0, a+y, d/2, L, h, d, mt, { skip: '-z +x -x' }); }, o); // level bands: [y, height, depth, material]
  // a dark block of stone before every door, as on the whole line; fn or material
  const doorsAt = (p, tr) => c.P.doorOffsets(tr.line).map(x => x+(tr.side > 0 ? -1 : 1)*tr.stop).filter(x => Math.abs(x) < p.length/2-1).sort((a, b) => a-b);
  T.atDoors = (id, fn) => T.doors(id, (L, H, h, p, tr) => doorsAt(p, tr).forEach((x, i) => fn(x, i, h, tr)));
  T.stones = (id, mt, { w = 1.9, t0 = .3, t1 = 2, y = .0024 } = {}) => T.atDoors(id, x => k.rect(x-w/2, t0, x+w/2, t1, y, mt));
  T.gl = (hex, rough = .4, o = {}) => mat(M.gloss, hex, { rough, ...o });
  T.box4 = b => [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]];
  // loose pieces of stone in the floor: list of [s, t, length, width, yaw?]
  T.planks = (id, area, n, mts, { seed = 3, len = [1, 2.6], w = [.14, .3], yaw = 0, y } = {}) => { const R = rnd(seed); mts = [].concat(mts); for (let i = 0; i < n; i++) { const l = len[0]+(len[1]-len[0])*R(), h = w[0]+(w[1]-w[0])*R(), s = area[0]+(area[2]-area[0])*R(), t = area[1]+(area[3]-area[1])*R(), a = typeof yaw == 'function' ? yaw(R) : yaw, C = Math.cos(a), S = Math.sin(a), p = (u, v) => [s+C*u-S*v, t+S*u+C*v]; T.inlay(id, [p(-l/2, -h/2), p(l/2, -h/2), p(l/2, h/2), p(-l/2, h/2)], mts[Math.floor(R()*mts.length)], (y || .003)+.0002*(i%5)); } };
  // broad boards under a ceiling with dark gaps between them. across: they lie across the platforms
  T.boards = (id, area, { step = 1.5, w = 1.25, d = .09, mt, dark = mat(M.gloss, '#2b2c2d', { rough: .7 }), across = false, gap = 0 } = {}) => { T.lining(id, T.box4(area), dark, .02); T.beams(id, area, { step, w, d, mt, across, gap }); };
  T.hall = (b = 0) => plan.bodies[b].hall;
  T.level = id => T.room(id);
  // pictures or cladding on three sides of the lift shaft: draw(g, W, H, i) or a material
  T.tower = (id, what, { top = 2.7, y0 = .12, ppm = 60, gap = .06, faces = 3 } = {}) => p0lifts(id).forEach((m, n) => { const l = lv(id); Z(l); const h = m.rise+top-y0, w = 2.4, r = 1.18+gap; k.at(m.from[0], l.y+y0, m.from[2], m.yaw, () => [[0, r, 0], [0, -r, PI], [-r, 0, PI/2]].slice(0, faces).forEach(([x, z, a], i) => k.at(x, 0, z, a, () => { if (typeof what != 'function') { k.box(0, 0, .02, w, h, .05, what); return; } k.box(0, 0, .01, w+.08, h, .05, mat(M.gloss, '#2b2c2e')); k.sign(k.text.cell(`${plan.slug}-tower${n}-${i}`, w, h, (g, W, H) => what(g, W, H, i), { ppm: Math.min(ppm, 1900/h) }), 0, h/2, .04, w, h); }))); });
  T.glassLift = (ids, o) => glassLift(T, k, plan, c, ids, o);
  const p0lifts = id => plan.moves.filter(m => m.kind == 'lift' && m.lvl0 == id);
  // walls of one exit passage in one colour or with one drawing
  T.passage = (id, fn, o = {}) => { if (plan.levels.some(l => l.id == id)) T.walls(id, (L, H, w) => k.at(L/2, 0, 0, 0, () => fn(L, H, w)), { min: 1.2, ...o }); };
  T.tint = (id, mt, { y0 = .1, y1 } = {}) => T.passage(id, (L, H) => k.box(0, y0, .01, L, (y1 ?? H-.03)-y0, .016, mt, { skip: '-z' }));
  T.scene = (id, name, draw, { ppm = 40, piece = 10, max = 6, z = .02, y0 = .1 } = {}) => T.passage(id, (L, H) => { const m = Math.ceil(L/piece), w = L/m, h = H-y0-.03; for (let i = 0; i < m; i++) k.sign(k.text.cell(`sc-${plan.slug}-${name}-${i%max}-${w.toFixed(1)}`, w, h, (g, W, HH) => { g.save(); g.scale(W/w, HH/h); g.translate(-(i%max)*w, h); draw(g, (i%max)*w, (i%max+1)*w, 0, h); g.restore(); }, { ppm }), -L/2+(i+.5)*w, y0+h/2, z, w, h); }, { min: 3 });
  return T; }

// ---- drawing in metres, x along the wall, y = -height
export const fill = (g, u0, u1, v0, v1, col) => { g.fillStyle = col; g.fillRect(u0-.1, -v1-.1, u1-u0+.2, v1-v0+.2); };
export const poly = (g, P, col, line, w = .03) => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], -p[1]) : g.moveTo(p[0], -p[1])); g.closePath(); if (col) { g.fillStyle = col; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke(); } };
export const joints = (g, u0, u1, v0, v1, a, b, col = 'rgba(40,40,40,.35)', w = .018) => { g.fillStyle = col; for (let x = Math.ceil(u0/a)*a; x <= u1; x += a) g.fillRect(x-w/2, -v1, w, v1-v0); for (let y = Math.ceil(v0/b)*b; y <= v1; y += b) g.fillRect(u0, -y-w/2, u1-u0, w); };
export const ngon = (x, y, r, n, a = 0) => Array.from({ length: n }, (_, i) => [x+Math.cos(a+i*2*PI/n)*r, y+Math.sin(a+i*2*PI/n)*r]);
