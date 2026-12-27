// Bukit Panjang, Downtown Line: the station building beside the square, with exits A1 and A2 in it, and what B and C share with it.
// From photographs of 2022 to 2025 (docs/notes/exits.md, "Bukit Panjang") and the outline in OpenStreetMap (ways 428901639 and 428901645).
// One flat canopy runs along the road. A1 and A2 both face south under it: A1 has five steps with a ramp on their left, A2 is level. The south end is taller, with a brown stone block that
// carries the station's mark, a screen of blue panes, and the roof over the bridge to the LRT.
import { M, mat } from '../core/kit.js'; import { unplace, lerp } from '../core/math.js';
import { entranceBoard, exitInfoPost, nextTrain } from './signs.js'; import { lit, railing, steps, slope, bikeRack } from './street.js';
const PI = Math.PI, BLUE = '#2b44a6', BLUE2 = '#24398c', PANE = '#7fa3b8', GREY = '#7f8488';
const frame = () => mat(M.gloss, GREY, { rough: .42, metal: .35 }), stone = () => mat(M.granite, '#a59b8d', { size: [.6, .6], rough: .75 });

/** a wall of leaning grey bars with blue and clear panes stacked between them, each bay folded against the next and its joints shifted. Along x from 0 to L; Y(x) its top */
export function panes(k, L, y0, Y, o = {}) {
  const n = Math.max(2, Math.round(L/(o.bay || .62))), w = L/n, fold = o.fold ?? .07, fr = frame(), b = [BLUE, BLUE2].map(c => mat(M.gloss, c, { rough: .3 })), z = i => i%2 ? fold : -fold, rows = o.rows || 1.02;
  for (let i = 0; i <= n; i++) { const x = i*w, q = Y(x)-.06; k.beam([x, y0, z(i)], [x+(i && i < n ? (i%3-1)*.05 : 0), q, z(i)], .07, .14, fr, { caps: false }); }
  for (let i = 0; i < n; i++) { const x0 = i*w+.03, x1 = (i+1)*w-.03, top = Math.min(Y(x0), Y(x1))-.06; let y = y0, j = i%2; const first = rows*(.35+.65*((i*7%5)/4)); for (let c = 0; y < top-.03; c++) { const h = Math.min(top-y, c ? rows : first), P = [[x0, y+.015, z(i)], [x1, y+.015, z(i+1)], [x1, y+h-.015, z(i+1)], [x0, y+h-.015, z(i)]]; if ((c+j)%2) k.quad(...P, b[(i+c)%2], { two: true }); else k.glass(...P, { color: PANE, alpha: .3 }); y += h; } } }
/** the posts beside a door: a box of panes in a grey frame */
export function pillar(k, x, z, y0, y1, s = .74) { const fr = frame(), H = y1-y0, dark = mat(M.gloss, '#33424c', { rough: .15 }), bl = mat(M.gloss, BLUE, { rough: .3 }); for (const d of [-1, 1]) k.box(x, y0, z+d*s/2, s+.1, H, .1, fr); const Q = [[.0, .22, dark], [.22, .48, bl], [.48, .68, dark], [.68, .97, bl]]; for (const [a, b, m] of Q) k.box(x, y0+H*a+.02, z, s-.06, H*(b-a)-.04, s-.1, m); k.box(x, y1-.06, z, s+.12, .1, s+.14, fr); k.solid(x, z, s, s, y0, Math.min(y1, y0+3)); }
const sign = (k, e, o) => entranceBoard(k, { station: e.o.slug, exit: e.o.code, codes: ['DT1'], style: 'first', d: .16, ...o });
const door = (k, e, x, z, y, H, w) => { for (const s of [-1, 1]) pillar(k, x, s*z, y, y+H); k.box(x-.1, y+2.78, 0, .2, .14, z*2-.7, frame()); k.at(x+.02, y+3.2, 0, -PI/2, () => sign(k, e, { w, h: .66 })); for (const s of [-1, 1]) k.cyl(x-.05, s*w*.33, y+3.5, y+H+.3, .03, .03, M.steel, { n: 6 }); k.at(x-1.5, y+2.62, 0, -PI/2, () => nextTrain(k, { w: Math.min(3.2, w*.6), text: 'Sungei Bedok', mins: [2, 7] })); for (const s of [-1, 1]) k.cyl(x-1.5, s*.7, y+2.75, y+H+.1, .025, .025, M.steel, { n: 6 }); k.at(x+.75, y, z+.15, PI/2, () => exitInfoPost(k, { station: e.o.slug, exit: e.o.code })); };
const lampsAt = (k, x0, x1, y, zs) => { for (let x = x0; x < x1; x += 3) for (const z of zs) k.box(x, y-.05, z, 1.5, .05, .12, lit(M.lampSoft, 2.2), { skip: 'top' }); };
const TOP = 4.12; // under the canopy, above the pavement

export const kitOf = ({ wall, sheet, markOn }) => ({
  // A1. Origin at the top of the stairs, x out to the street. The steps take the right side as one goes in, the ramp the left
  'station-steps'(k, e) { const { X0, f, P, run } = e, Z = 3.05, foot = f+run, hw = e.w/2, g = stone(), y = -P, H = TOP-P, fl = mat(M.granite, '#8c8880', { size: [.6, .6], rough: .7 }), x1 = foot+.25, top = f-12*P+run; // top: where the ramp meets the landing
    k.rect(0, -Z, top, Z, 0, fl); k.floor([[0, -Z], [top, -Z], [top, Z], [0, Z]], 0); k.rect(top, -Z, f, .45, 0, fl); k.floor([[top, -Z], [f, -Z], [f, .45], [top, .45]], 0); k.quad([.25, .004, hw], [.55, .004, hw], [.55, .004, -hw], [.25, .004, -hw], mat(M.tactileDots, '#c4c2ba', { rough: .45, metal: .35 }));
    for (const s of [-1, 1]) { const a = hw+.2, w = Z-a; k.box(X0/2, y-.3, s*(a+w/2), -X0, P+.75, w, g); k.solid(X0/2, s*(a+w/2), -X0, w, y, 1.1); }
    k.at(f, 0, -(Z-.45)/2-.1, 0, () => steps(k, { rise: P, w: Z+.25, mat: g, nose: '#4a4a4c', rails: 0 })); k.at(top, 0, (.95+Z)/2, 0, () => slope(k, { rise: P, w: Z-1.05, mat: fl }));
    k.box((top+foot)/2, y-.3, .7, foot-top, P+.62, .5, g); k.solid((top+foot)/2, .7, foot-top, .5, y, 1.2); k.box(foot-.05, y-.3, .7, .7, P+1.0, .62, g); railing(k, [[top+.1, .32, .7], [foot-.1, .32, .7]], { h: .95, bars: 'glass', solid: false });
    for (const s of [-1, 1]) wall(k, e, [X0, s*(Z+.12)], [x1, s*(Z+.12)], 'panes', { ya: H, yb: H, in: -s, kerbH: .32, kerb: g }); wall(k, e, [X0, Z+.1], [X0, -Z-.1], 'panes', { ya: H, yb: H, in: -1, kerbH: .32, kerb: g });
    for (const s of [-1, 1]) for (const x of [X0+.4, .6, top+1]) k.box(x, 0, s*(Z-.12), .16, H, .16, frame(), { skip: 'top bottom' });
    lampsAt(k, X0+1.2, x1-1, H, [-1.4, 1.4]); door(k, e, x1+.1, Z+.4, y, 3.72, 5.6); },
  // A2: no step at all, benches of stone along both walls, panes across the back above the stairwell
  'station-level'(k, e) { const { X0, f } = e, Z = 3.95, hw = Math.max(e.w/2+.12, 2.95), g = stone(), H = TOP, fl = mat(M.granite, '#7f7b74', { size: [.6, .6], rough: .7 });
    k.rect(0, -hw, f, hw, .03, fl); k.floor([[0, -hw], [f, -hw], [f, hw], [0, hw]], .03); k.quad([.25, .034, e.w/2], [.55, .034, e.w/2], [.55, .034, -e.w/2], [.25, .034, -e.w/2], mat(M.tactileDots, '#c4c2ba', { rough: .45, metal: .35 })); k.rect(3.6, -hw, 5.4, hw, .034, mat(M.granite, '#5d5a55', { size: [.05, .3], rough: .6 }));
    for (const s of [-1, 1]) { const w = Z-hw; k.box((X0+f)/2, -.3, s*(hw+w/2), f-X0, .76, w, g, { top: mat(M.granite, '#8f8d88', { size: [1.2, .6], rough: .25 }) }); k.solid((X0+f)/2, s*(hw+w/2), f-X0, w, 0, 1.1); wall(k, e, [X0, s*Z], [f, s*Z], 'panes', { ya: H, yb: H, in: -s, kerbH: .46, kerb: g }); for (const x of [X0+.5, -1.4, 2, 5.4]) k.box(x, .4, s*(Z-.3), .18, H-.4, .18, frame(), { skip: 'top bottom' }); }
    wall(k, e, [X0, Z], [X0, -Z], 'panes', { ya: H, yb: H, in: -1, kerbH: .9, kerb: g }); lampsAt(k, X0+1.2, f-.6, H, [-1.9, 1.9]); door(k, e, f+.1, Z+.42, 0, 3.72, 6.2); },
  // the canopy over both, the tall end and the roof over the bridge
  hall(k, plan, far) { const a = plan.exits.find(q => q.id == 'A1' && !q.lost), b = plan.exits.find(q => q.id == 'A2' && !q.lost); if (!a || !b) return; const G = b.top.y, soft = lit(mat(M.panel, '#e9e9e3', { size: [2.4, 1.2] }), .34), roof = mat(M.concretePlain, '#b9bab2'), rim = mat(M.concretePlain, '#a9aaa1'), white = mat(M.gloss, '#e3dfd2', { rough: .5 }), at = L => L.map(([x, z]) => unplace(plan.frame, x, z)), flat = (R, y, t) => sheet(k, R, () => y, t, roof, soft, rim);
    const S = a.top.s, T = a.top.t, w = a.top.yaw, c = Math.cos(w), n = Math.sin(w), Q = (x, z) => [S+c*x-n*z, T+n*x+c*z], R = (x0, z0, x1, z1) => [Q(x0, z0), Q(x1, z0), Q(x1, z1), Q(x0, z1)], low = G+TOP, high = G+8.9;
    flat(R(-21.8, -5.4, 50, 5.4), low, .42); flat(R(16.6, 5.4, 36, 7.2), low, .42); flat(R(46, -5.6, 78, 5.4), high, .5); // along the road: low over the two doors, tall at the south end
    flat(at([[-6406.5, -2890], [-6388.6, -2840.2], [-6383.6, -2848.4], [-6396.4, -2893]]), high-.02, .46); flat(at([[-6388.6, -2840.2], [-6334.7, -2853], [-6336.2, -2859.3], [-6383.6, -2848.4]]), high-.02, .46);
    k.at(S, 0, T, w, () => { const p = mat(M.granite, '#8f8c86', { size: [.6, .6], rough: .8 }), y = G+.026, D = b.top.s-S, dz = -n*D+c*(b.top.t-T), x2 = c*D+n*(b.top.t-T), pave = (x0, z0, x1, z1) => { k.rect(x0, z0, x1, z1, y, p); k.floor([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y); }; // stone paving under the canopy, round both doors
      const back = x2-9.6, front = x2+8.4; pave(11.4, -5.4, back, 5.4); pave(back, dz+4.05, front, 7.2); pave(back, -5.4, front, dz-4.05); pave(front, -5.5, 60, 5.4); });
    k.at(S, 0, T, w, () => { const br = mat(M.granite, '#8b7b6c', { size: [1.2, .8], rough: .85 }), y = G-.4;
      k.box(70.2, y, -2.9, 7, high-y, 3.6, br, { skip: 'top bottom' }); k.solid(70.2, -2.9, 7, 3.6, G-1, high); k.box(70.2, G+5.2, -4.72, 7.04, .12, .08, mat(M.granite, '#6f6256')); k.at(70.2, G+6.6, -4.72, PI, () => markOn(k, 1.5, -.02, .16, .5)); // the block with the mark, towards the square
      k.at(57.6, 0, -4.55, 0, () => { panes(k, 9, G+.15, () => high, { rows: 1.15, bay: .75 }); k.box(4.5, G-.4, 0, 9, .55, .3, stone()); }); k.solid(62.1, -4.55, 9, .3, G-.5, high);
      for (const x of [44.6, 50, 56, 64, 76.5]) for (const z of x > 60 && x < 76 ? [4.2] : [-4.6, 4.2]) { const t = x > 46 ? high : low; k.box(x, y, z, .34, t-y, .34, white, { skip: 'top bottom' }); k.solid(x, z, .34, .34, G-1, G+3); }
      if (!far) { lampsAt(k, 13.5, 22, low, [-2.6, 2.6]); lampsAt(k, 42, 46, low, [-2.6, 2.6]); lampsAt(k, 48, 77, high, [-2.6, 2.6]); k.at(66, G, -5.7, 0, () => bikeRack(k, { n: 14, seed: 'bukit-panjang-square' })); } });
    // white posts along the bridge, on the side of the square
    for (const [x, z] of [[-6393.5, -2882.5], [-6390.6, -2872.6], [-6387.7, -2862.7], [-6384.8, -2852.8], [-6374.5, -2850.2], [-6363.5, -2852.6], [-6352.5, -2855]]) { const [s, t] = unplace(plan.frame, x, z); k.at(s, 0, t, w, () => { k.box(0, G-.6, 0, .42, high-G+.6, .42, white, { skip: 'top bottom' }); k.solid(0, 0, .42, .42, G-1, G+4); }); }
    // the white ceiling under the bridge beside the square
    { const L = at([[-6386.4, -2843.6], [-6337, -2855.2], [-6338, -2859.2], [-6384.2, -2848.9]]); sheet(k, L, () => 4.72, .12, white, soft, white); } },
});
