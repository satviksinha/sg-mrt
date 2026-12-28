// Pasir Ris, East West Line: the hall and the platform, from two films (2022 and March 2026) and photographs. docs/notes/exits.md, "Pasir Ris".
// Behind the gates: grey metal panels, a row of lamps along the top of the walls, a dusky pink ceiling with broad fans. Before the gates: cream walls and a second pink ceiling.
// Between the two a lower cream ceiling runs across over the gates. No column stands free in either half.
import { tools } from './kit.js'; import { back } from '../station/geo.js';
import { lit, box, hallOf, murals, raised, clerestory, parapet, pictures as PIC } from './ew-kit.js';
const PI = Math.PI, GATE = 17, EDGE = [12.6, 19.2], PINK = '#a37f73', CREAM = '#e9dfbf';

export function override(p) { murals('EW', 9)(p); p.columns = p.columns.filter(c => c.level != 'EW'); p.ownFront = true; p.wellStone = { EW: '#a09a90' }; for (const l of p.levels) if (l.id == 'exit-A' || l.id == 'exit-B') l.own = l.housed = true;
  // the machines stand along the far wall in March 2026; the information boards on posts stand in the middle, so the walls keep only one of each map
  const one = new Set(); p.stuff = p.stuff.filter(f => { if (f.level != 'EW') return true; if (f.kind == 'tickets' || f.kind == 'shop') return false; if (f.kind == 'ad' && f.s > 35) return false; if (['locality', 'network'].includes(f.kind) && f.s > GATE) { const no = one.has(f.kind); one.add(f.kind); return !no; } return true; });
  p.stuff.push({ kind: 'tickets', level: 'EW', s: 36, t: 2.6, yaw: PI/2, w: 5.4, n: 4 }); return p; }

// a ceiling fan with eight long blades
const fan = (k, M, mat, x, y, z, rod, r = 2.1) => k.instance(`pr-fan${rod.toFixed(1)}`, x, y, z, .2, q => { const g = mat(M.gloss, '#77756b', { rough: .5 }), b = mat(M.gloss, '#8b877a', { rough: .55 }); q.cyl(0, 0, .1, rod, .035, .035, g, { n: 8 }); q.cyl(0, 0, -.1, .16, .2, .2, g, { n: 20, cap: true, cap0: true }); q.cyl(0, 0, -.12, -.1, .16, .16, mat(M.gloss, '#c9c6ba'), { n: 20, cap0: true }); for (let i = 0; i < 8; i++) q.at(0, 0, 0, i*PI/4, () => q.box(r*.55, .02, 0, r*.9, .025, .17, b)); });

export function extra(k, plan, c) { const T = tools(k, plan, c), { M, mat } = T, P = c.P, b = hallOf(plan), [, t0, s1, t1] = b.hall, s0 = -9.5; /* behind it only the first stairs, between granite walls */ T.gaps = P.shellOpenings(plan);
  const cream = mat(M.enamel, CREAM, { rough: .6 }), stone = mat(M.granite, '#a09a90', { size: [.9, .6] }), frame = mat(M.gloss, '#8f9493', { rough: .45, metal: .3 }), pink = mat(M.gloss, '#b98f8c', { rough: .5 });
  // ---- ceilings
  raised(T, 'EW', [s0, t0, EDGE[0], t1], PINK, { band: 1.1, cream: '#ddd8c9' }); raised(T, 'EW', [EDGE[1], t0, s1, t1], PINK, { band: 1.5, cream: CREAM });
  T.lining('EW', box(EDGE[0]-1.1, t0, EDGE[1]+1.5, t1), mat(M.paint, '#e6dfc9', { rough: .7 }), .004); T.spots('EW', [EDGE[0]-.4, t0+.8, EDGE[1]+.8, t1-.8], { step: [2.6, 2.6], r: .1 });
  for (const s of [EDGE[0]-1.1, EDGE[1]+1.5]) T.beam('EW', [s, t0+.05], [s, t1-.05], .3, 1.0, cream); // the lower edge that one walks under
  T.in('EW', R => { for (const [s, t] of [[-4.2, -7.2], [-4.2, 5.8], [5.4, -7.2], [5.4, 5.8], [28, -5.6], [28, 4]]) if ([[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].every(([u, v]) => T.roofed('EW', s+u, t+v))) fan(k, M, mat, s, R.h-.75, t, .75); });
  clerestory(T, 'EW', { frame: '#565d5c', y0: 3.55, y1: 4.35, step: .82, glow: .85 });
  // ---- walls. spans(a, b, y1, fn): the free stretches of the long walls between two places along the hall
  const spans = (lo, hi, h, fn) => T.walls('EW', (L, H, w) => { const u = p => back(b.f, p)[0], a = u(w.a), e = u(w.b), d = (e-a)/L; if (Math.abs(d) < .5) { if (a > lo-.1 && a < hi+.1) fn(0, L, H, w); return; } let p = Math.max(0, Math.min((lo-a)/d, (hi-a)/d)), q = Math.min(L, Math.max((lo-a)/d, (hi-a)/d)); if (q-p < .1) return;
    const cut = T.gaps.filter(g => g.level == 'EW' && Math.abs((g.s-w.a[0])*w.n[0]+(g.t-w.a[1])*w.n[1]) < .5 && h < 9).map(g => { const v = ((g.s-w.a[0])*(w.b[0]-w.a[0])+(g.t-w.a[1])*(w.b[1]-w.a[1]))/L; return [v-g.w/2, v+g.w/2]; }).filter(g => g[1] > p && g[0] < q).sort((x, y) => x[0]-y[0]); for (const [x, y] of [...cut, [q, q]]) { if (x-p > .05) fn(p, x, H, w); p = Math.max(p, y); } }, { min: .5 });
  spans(GATE+.4, s1, 3, (p, q) => { k.box((p+q)/2, .12, .012, q-p, 3.36, .024, cream, { skip: '-z' }); k.box((p+q)/2, 0, .02, q-p, .14, .04, mat(M.granite, '#6f675e'), { skip: '-z' }); });
  spans(s0, EDGE[0]-1, 3, (p, q) => { for (let x = p+.7; x < q-.4; x += 1.25) k.instance('pr-spot', x, 3.36, 0, 0, o => { o.box(0, 0, .16, .05, .04, .32, frame, { skip: '-z' }); o.cyl(0, .32, -.05, .07, .075, .06, frame, { n: 12, cap: true }); o.cyl(0, .32, -.056, -.05, .062, .062, lit(M.lampSoft, 3), { n: 12, cap0: true }); }); k.box((p+q)/2, 3.26, .02, q-p, .03, .03, frame, { skip: '-z' }); });
  T.walls('EW', (L, h, w) => { if (Math.max(w.a[0], w.b[0]) < s0+.1 && Math.max(Math.abs(w.a[1]), Math.abs(w.b[1])) < 2.4) k.box(L/2, 0, .01, L, h, .02, stone, { skip: '-z' });   else if (Math.abs(w.a[0]-s0) < .1 && Math.abs(w.b[0]-s0) < .1) k.box(L/2, 0, .012, L, 3.42, .024, stone, { skip: '-z' }); }, { min: .5 }); // beside the first stairs, and the wall they stand in
  // wall ends beside the gates: a cream round column at each side, where the grey panels stop
  T.in('EW', R => { for (const t of [t0+.45, t1-.45]) { k.cyl(EDGE[0]+.8, t, 0, R.h, .42, .42, cream, { n: 28 }); k.cyl(EDGE[0]+.8, t, 0, .14, .435, .435, M.steel, { n: 28 }); k.solid(EDGE[0]+.8, t, .8, .8, 0, R.h); } });
  // ---- the boards on posts in the middle of the public hall
  T.in('EW', () => { const post = (s, t) => { k.cyl(s, t, 0, 2.5, .035, .035, M.steel, { n: 12 }); k.cyl(s, t, 0, .03, .1, .1, M.steel, { n: 14, cap: true }); };
    for (const [s, w, what] of [[28.6, 1.5, 'map'], [31.1, 1.5, 'net'], [33.4, 1.3, 'ad']]) { for (const e of [-1, 1]) post(s+e*(w/2+.09), -.9); k.box(s, 2.42, -.9, w+.3, .07, .12, frame); k.box(s, 2.4, -.9, w, .02, .07, lit(M.lampSoft, 2), { skip: 'top' }); k.box(s, .85, -.9, w, 1.45, .05, frame); for (const [e, yaw] of [[1, 0], [-1, PI]]) k.at(s, 1.575, -.9+e*.03, yaw, () => what == 'map' ? P.localityMap(k, { station: plan.slug, w: 1.15 }) : what == 'net' ? P.networkMap(k, { w: w-.08 }) : P.adPanel(k, { i: 31+e, w: w-.1, h: 1.36 })); k.solid(s, -.9, w+.3, .2, 0, 2.4); } });
  // ---- the way out: tall doors that fold back in pairs, grey metal below, pink bars above; a strip of ribbed tiles before them
  for (const e of plan.exits) { const l = T.lv('exit-'+e.id); if (!l?.path) continue; T.Z(l); const [p, q] = l.path, yaw = Math.atan2(q[1]-p[1], q[0]-p[0]), w = l.width; k.at(p[0], l.y, p[1], yaw, () => { const H = 2.98, leaf = (z, a, W) => k.at(.95, 0, z, a, () => { k.box(W/2, .02, 0, W, 1.0, .05, frame, { bevel: .01 }); for (const y of [1.0, 1.42, 1.84, 2.26, 2.66, H-.06]) k.box(W/2, y, 0, W, .035, .04, pink); for (let i = 0; i <= 4; i++) k.box(W*i/4, 1.0, 0, .035, H-1.02, .04, pink, { skip: 'top bottom' }); k.glass([0, 1.02, 0], [W, 1.02, 0], [W, H-.05, 0], [0, H-.05, 0], { color: '#c9d2cf', alpha: .12 }); });
      const W = .74; for (let i = 0; i <= 4; i++) { const z = -w/2+.06+(w-.12)*i/4, side = i == 0 ? 1 : i == 4 ? -1 : 0; k.box(.95, 0, z, .1, H, .1, frame); for (const s of side ? [side] : [-1, 1]) leaf(z+s*.07, PI-s*.06, W); k.solid(.95-W/2, z, W+.1, side ? .16 : .24, 0, H); } k.box(.95, H-.02, 0, .12, .1, w, frame); k.quad([1.35, .016, w/2-.2], [1.95, .016, w/2-.2], [1.95, .016, -w/2+.2], [1.35, .016, -w/2+.2], mat(M.tactileDots, '#c4c2ba', { rough: .45, metal: .35 })); }); }
  // ---- the stairs: granite walls with small posters, a granite block between stairs and escalator
  parapet(T, plan, 'P:EW', stone, { cap: stone }); const hall = T.lv('EW');
  for (const g of new Set(plan.moves.filter(m => m.lvl0 == 'EW' && m.lvl1 == 'P:EW' && m.run).map(m => m.group))) { const m = plan.moves.filter(q => q.group == g && q.run), st = m.find(q => q.kind == 'stair') || m[0], es = m.find(q => q != st); if (!es) continue; T.Z(hall); const run = st.run, rise = st.rise;
    k.at(st.from[0], hall.y, st.from[2], st.yaw, () => { const z = ((es.from[0]-st.from[0])*-Math.sin(st.yaw)+(es.from[2]-st.from[2])*Math.cos(st.yaw)), e = Math.sign(z), wz = -e*((st.box || st.width)/2-.005); for (let i = 0; i < 4; i++) { const x = run*(.36+i*.15), y = rise*x/run+1.55; k.at(x, y, wz, e > 0 ? 0 : PI, () => P.adPanel(k, { i: 11+i*5, w: .62, h: .92 })); } }); }
  // ---- platform: fans down the middle
  T.in('P:EW', () => { const p = plan.platforms.find(q => q.level == 'P:EW'); for (let s = -p.length/2+8; s < p.length/2-6; s += 11) fan(k, M, mat, s, 4.5, 0, 2.3, 2.1); });
  T.art('mural', PIC.pasirRis, { h: 2.1, y: 1.65 }); }
