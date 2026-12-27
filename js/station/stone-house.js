// The old station house of Outram Park as photos of 2022 show it: a long low building. Towards the hospital a glass front with a light grey panel band sticking out over it and a
// plain parapet above; towards Outram Road orange-brown stone, strips of window and a pale roof line; louvred boxes on the roof. Its plan is from the map, the heights are read off the photos.
import { M, mat } from '../core/kit.js';
import { entranceBoard } from '../parts/signs.js';
const PANEL = mat(M.panel, '#ccd0d0', { size: [2.4, 1.3] }), STONE = mat(M.tile, '#a5795a', { size: [1.2, .6], rough: .75 }), EDGE = mat(M.panel, '#e6e7e4', { size: [2.4, 1.2] }), SOFFIT = mat(M.panel, '#b9bdbc', { size: [1.2, 1.2] }), ROOF = mat(M.concretePlain, '#a9a8a1'), SLATS = mat(M.slats, '#98a1a5'), DARK = mat(M.gloss, '#2b3336'), STEEL = mat(M.steel, '#b9c0c2'), COLUMN = mat(M.gloss, '#e3e4e1');
const TOP = 5.4, HEAD = 3, O = .3;
export function stoneHouse(k, plan, l) {
  const [s0, t0, s1, t1] = l.box, [g0, g1] = l.glazed, doors = plan.exits.filter(e => e.level == l.id && !e.lost), y = l.y, D = e => { const c = Math.cos(l.f.yaw), n = Math.sin(l.f.yaw), a = e.path[0][0]-l.f.s, b = e.path[0][1]-l.f.t; return [c*a+n*b, -n*a+c*b]; };
  k.zone('out', { inside: false }); k.push(l.f.s, 0, l.f.t, l.f.yaw); const two = { two: true };
  for (const sd of [-1, 1]) { const T = (sd < 0 ? t0 : t1)+sd*O, face = (a, b, y0, y1, m, z = T) => { if (b-a > .02) k.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], m, two); }, own = doors.filter(e => Math.sign(D(e)[1]-(t0+t1)/2) == sd).map(e => ({ e, s: D(e)[0], w: e.width })).sort((p, q) => p.s-q.s), low = sd < 0 ? PANEL : STONE;
    face(s0-O, g0, -.6, HEAD+.1, low); face(g1, s1+O, -.6, HEAD+.1, low);
    if (sd > 0) for (const [a, b] of [[s0, g0], [g1, s1]]) for (let x = a+2; x+4.4 < b; x += 7) { face(x, x+4.4, 1.3, 2.7, DARK, T+.03); for (let i = 0; i <= 4; i++) k.box(x+i*1.1, 1.3, T+.05, .06, 1.4, .06, STEEL); }
    const pane = (a, b, y0, y1) => { if (b-a < .1) return; k.glass([a, y0, T], [b, y0, T], [b, y1, T], [a, y1, T]); const n = Math.max(1, Math.round((b-a)/1.6)); for (let i = 0; i <= n; i++) k.box(a+(b-a)*i/n, y0, T, .07, y1-y0, .12, STEEL); };
    let x = g0; for (const d of [...own, null]) { const a = d ? d.s-d.w/2 : g1; pane(x, a, y+.1, HEAD); face(x, a, -.6, y+.1, mat(M.graniteDark, '#4b4845')); if (!d) break; const b = d.s+d.w/2; pane(a, b, 2.7, HEAD); k.box((a+b)/2, 2.64, T, b-a, .08, .14, STEEL); // the doors stand open, their leaves folded outwards
      for (const [u, q] of [[a+.06, 1], [b-.06, -1]]) { k.quad([u, y+.05, T], [u, y+.05, T+sd*1.05], [u, 2.6, T+sd*1.05], [u, 2.6, T], mat(M.gloss, '#8fa5a3', { alpha: .3 }), two); k.box(u+q*.07, y+.85, T+sd*.9, .05, .75, .05, STEEL); k.solid(u, T+sd*.52, .1, 1.05, -.2, 2.6); }
      x = b; }
    if (sd < 0) { const a = g0-3, b = g1+3; k.box((a+b)/2, HEAD, T+sd*.85, b-a, 1.3, 1.7, PANEL); for (const c of [g0+.4, ...own.map(d => d.s-d.w/2-1), g1-.4]) { k.cyl(c, T+sd*1, -.2, HEAD, .36, .36, COLUMN, { n: 20 }); k.solid(c, T+sd*1, .7, .7, -.2, HEAD); } face(s0-O, s1+O, HEAD+.1, TOP+1.5, PANEL); }
    else { k.box((s0+s1)/2, HEAD+.1, T+.5, s1-s0+2, .55, 1.6, EDGE); face(s0-O, s1+O, HEAD+.6, TOP+.3, PANEL, T-.4); for (const d of own) k.box(d.s, HEAD-.02, T+1.2, d.w+5, .95, 2.8, EDGE); }
    for (const d of own) k.at(d.s, HEAD+(sd < 0 ? .68 : .45), T+sd*(sd < 0 ? 1.8 : 2.7), sd < 0 ? Math.PI : 0, () => entranceBoard(k, { station: plan.slug, exit: { code: d.e.code }, w: 5.2, h: .62 })); }
  for (const [x, q] of [[s0-O, -1], [s1+O, 1]]) { const z0 = t0-O, z1 = t1+O, w = (y0, y1, m) => k.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], m, two); w(-.6, HEAD+.1, STONE); w(HEAD+.1, TOP+.3, PANEL); k.solid(x-q*.15, (z0+z1)/2, .3, z1-z0, -.3, TOP); }
  for (const [a, b] of [[s0, l.open[0]], [l.open[2], s1]]) for (const z of [t0-.15, t1+.15]) k.solid((a+b)/2, z, b-a, .3, -.3, TOP); // the closed rooms beside the public part
  k.rect(s0-O, t0-O, s1+O, t1+O, TOP, ROOF); k.rect(s0-O, t0-O, s1+O, t1+O, TOP-.05, SOFFIT, { down: true }); // roof
  for (const [a, b, h] of [[-9, -2, 3.2], [50, 59, 4.2]]) { k.box((a+b)/2, TOP, (t0+t1)/2+2.5, b-a, h, 7, SLATS); k.box((a+b)/2, TOP+h, (t0+t1)/2+2.5, b-a+.3, .12, 7.3, EDGE); }
  k.pop(); }
