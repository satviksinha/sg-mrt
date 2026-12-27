// What makes each type itself: the shape of its body and nose, the colours along its side, its lamps and its seats.
// y is metres above the rail, z metres from the centre line, h metres to the viewer's right when you look at the front.
import { rr, circ, smrt, smrtRoundel, lta, sbs, pixels, hexes, shards } from './train-art.js';
const mix = (a, b, t) => '#'+[1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i+2), 16)*(1-t)+parseInt(b.slice(i, i+2), 16)*t).toString(16).padStart(2, '0')).join('');
const grad = (y0, y1, a, b, n = 8) => Array.from({ length: n }, (_, i) => [y0+(y1-y0)*i/n, y0+(y1-y0)*(i+1)/n, mix(a, b, (i+.5)/n)]);
const mir = L => [...L, ...L.map(q => q.map(([h, y]) => [-h, y]).reverse())];

// body outlines, right half, bottom to top
const KAWA = [[1.5, .86], [1.56, 1.1], [1.6, 1.7], [1.6, 2.1], [1.5, 3.02], [1.42, 3.28], [1.26, 3.45], [.95, 3.57], [.5, 3.63], [0, 3.65]];
const ALSTOM = [[1.46, .86], [1.54, 1.1], [1.6, 1.62], [1.59, 2.0], [1.44, 3.02], [1.33, 3.3], [1.14, 3.48], [.8, 3.6], [.4, 3.65], [0, 3.66]];
const MOVIA = [[1.5, .89], [1.55, 1.1], [1.6, 1.7], [1.6, 2.05], [1.5, 3.02], [1.43, 3.33], [1.28, 3.52], [1.0, 3.62], [.5, 3.68], [0, 3.7]];
const APM = [[1.3, .72], [1.38, 1.1], [1.4, 1.5], [1.4, 2.6], [1.34, 3.05], [1.22, 3.24], [1.0, 3.33], [.5, 3.38], [0, 3.4]];
const MHI = [[1.2, .78], [1.26, 1.1], [1.345, 1.5], [1.33, 1.9], [1.13, 3.05], [1.06, 3.3], [.92, 3.46], [.6, 3.56], [.3, 3.6], [0, 3.615]];
// noses. X0 = where the body ends and the nose starts, tip = the foremost point of the shell, p = how square it is seen from above,
// F = how far the shell has come forward of X0 at each height, as a share of tip-X0
const nKawa = { taper: 1.1, X0: 11.0, tip: 12.02, p: 3.0, yb: .36, F: [[.36, .80], [.9, .93], [1.4, 1], [1.8, .985], [2.4, .88], [3.0, .69], [3.3, .54], [3.5, .37], [3.65, .1]] };
const nMovia = { taper: 1.25, X0: 10.95, tip: 12.18, p: 3.2, yb: .42, F: [[.42, .86], [.9, .97], [1.25, 1], [1.8, .95], [2.4, .84], [3.0, .69], [3.35, .56], [3.56, .40], [3.7, .1]] };
const nAlstom = { taper: .7, X0: 11.0, tip: 11.98, p: 2.7, yb: .42, F: [[.42, .86], [.9, .97], [1.3, 1], [1.8, .97], [2.4, .86], [3.0, .68], [3.3, .54], [3.52, .34], [3.66, .08]] };
const nAlst2 = { ...nAlstom, p: 3.1 };
const nBomb = { X0: 10.95, tip: 12.02, p: 2.8, yb: .42, F: [[.42, .84], [.9, .95], [1.35, 1], [1.8, .97], [2.4, .86], [3.0, .68], [3.3, .53], [3.54, .34], [3.7, .08]] };
const nApm = { taper: .15, X0: 5.95, tip: 6.24, p: 3.6, yb: .55, F: [[.55, .9], [1.2, 1], [2.0, .95], [2.8, .66], [3.1, .5], [3.3, .3], [3.4, .1]] };
const nApm2 = { taper: .3, X0: 5.4, tip: 6.26, p: 3.2, yb: .55, F: [[.55, .92], [1.3, 1], [1.9, .97], [2.8, .66], [3.1, .5], [3.3, .3], [3.4, .1]] };
const nMhi = { taper: 0, X0: 4.95, tip: 5.84, p: 2.6, yb: .55, F: [[.55, .96], [1.1, 1], [1.8, .9], [2.6, .56], [3.05, .36], [3.4, .2], [3.615, .05]] };

const BLK = '#17191d', WHT = '#eae9e5';
const two = [[-1.32, -.05], [.05, 1.32]], one = [[-1.32, 1.32]];
const lampR = (h, y, r) => mir([circ(h, y, r, 16)]), box = (h0, y0, h1, y1, r = .02) => mir([rr(h0, y0, h1, y1, r)]);
const roundel = (x, y, d = .3) => ({ x, y, w: d*1.4, h: d*1.4, end: 1, draw: (g, W, H) => { g.translate(W/2, H/2); smrtRoundel(g, H/1.4*.98, '#d8232a', '#f2f0ec'); } });
const ltaLogo = (x, y, w = 1.6, c, o) => ({ x, y, w, h: w*.13, draw: (g, W, H) => { g.translate(W/2, H/2); lta(g, H*.6, c); }, ...o });
const sbsLogo = (x, y, w = 1.1, c1, c2, o) => ({ x, y, w, h: w*.28, draw: (g, W, H) => { g.translate(W*.47, H*.55); sbs(g, H*.62, c1, c2); }, ...o });
const S = (a, b, strap) => ({ a, b: b || a, strap }), RED = '#c3222b';
const kawaCars = [S('#d8437f', '#ee9cbd', '#e9e8e4'), S('#2848c0', '#6f8fdc', '#e9e8e4'), S('#1f9c96', '#66cbbd', '#e9e8e4')];
const kawaIn = { cars: kawaCars, order: [0, 1, 2, 2, 1, 0], pri: null, priSame: true, wall: '#e9e8e3', floor: '#9b9d9e', speck: true, lights: 'two', map: 'print', ceil: '#48b8ff', screen: 'clear', strap: 'loop', end: 'seat', vents: true };

export const LOOK = {
  C151A: { face: 'C151A', prof: KAWA, nose: nKawa, roof: '#e6e5e1', bands: [[.8, .95, '#8d8e8c'], [.95, 1.84, '#d3d3d0'], [1.84, 2.02, '#c92a2f'], [2.02, 2.95, BLK], [2.95, 3.4, '#e9e7e2']], win: { y0: 2.08, y1: 2.88, xs: two }, edge: BLK, logos: [roundel(10.2, 1.5, .34)],
    head: lampR(.93, 1.57, .105), tail: lampR(1.23, 1.57, .105), led: [.63, 3.055, 1.01, 3.205], cab: true, in: { ...kawaIn, pole: 'single' } },
  C151B: { face: 'C151B', prof: KAWA, nose: nKawa, roof: '#dfe0e1', bands: [[.8, .95, '#77797b'], ...grad(.95, 1.72, '#b92c18', '#ee7a22'), [1.72, 1.90, '#f2a726'], [1.90, 1.95, '#ececec'], [1.95, 3.4, '#c6c9cd']], win: { y0: 2.08, y1: 2.88, xs: two, frame: .055 }, dwin: { frame: .05 }, edge: BLK, logos: [{ x: 0, y: 1.42, w: 3.5, h: .93, draw: shards }, roundel(10.2, 1.5, .34)], beltTop: '#e6e7e9',
    head: lampR(.92, 1.45, .1), tail: lampR(1.24, 1.56, .1), led: [.64, 3.06, 1.02, 3.215], cab: true, in: { ...kawaIn, pole: 'triple', map: 'lcd' } },
  C151C: { face: 'C151C', prof: KAWA, nose: nKawa, roof: '#e6e5e1', bands: [[.8, .95, '#8d8e8c'], [.95, 1.72, '#e8e7e2'], [1.72, 1.94, '#1f9a50'], [1.94, 2.02, '#cf2b2f'], [2.02, 2.95, BLK], [2.95, 3.4, '#e9e7e2']], win: { y0: 2.08, y1: 2.88, xs: two }, edge: BLK, logos: [ltaLogo(0, 1.36, 1.9), roundel(10.2, 1.4, .34)],
    head: lampR(.90, 1.45, .1), tail: lampR(1.22, 1.56, .1), led: [.64, 3.065, 1.01, 3.215], cab: true, in: { ...kawaIn, cars: [S('#d8437f', '#ee9cbd', '#ece9e2'), S('#2f62c8', '#7fa9e4', '#ece9e2'), S('#1f9c96', '#66cbbd', '#ece9e2')], floor: '#a9b4ba', speck: false, guard: '#f0c81e', pole: 'triple', map: 'lcd' } },
  R151: { face: 'R151', prof: MOVIA, nose: nMovia, roof: '#20232a', bands: [[.8, 1.1, '#7b8083'], [1.1, 1.86, '#eceae6'], [1.86, 1.95, '#1f9a50'], [1.95, 2.92, BLK], [2.92, 3.0, '#cf2b2f'], [3.0, 3.4, '#eceae6']], doorBands: [[.8, 1.1, '#7b8083'], [1.1, 1.62, '#eceae6'], [1.62, 1.71, '#1f9a50'], [1.71, 2.99, BLK], [2.99, 3.07, '#cf2b2f'], [3.07, 3.4, '#eceae6']], jogs: [[1.86, 1.95, -.24, '#1f9a50', BLK], [2.92, 3.0, .07, '#cf2b2f', BLK]], win: { y0: 2.09, y1: 2.87, xs: one, r: .13 }, dwin: { r: .1 }, edge: '#e8e8e6', logos: [roundel(10.05, 1.5, .34)],
    head: mir([[[1.27, 1.72], [1.2, 1.80], [.90, 1.33], [.92, 1.25], [1.18, 1.56]]]), tail: mir([[[1.34, 1.84], [1.22, 1.84], [1.2, 1.80], [1.27, 1.72]]]), led: [.78, 3.115, 1.14, 3.225], cab: true, ledC: '#ffa52a',
    in: { cars: [S('#d42a62', '#d42a62', '#e2356c'), S('#17a39b', '#17a39b', '#1fb3a9'), S('#35b34a', '#1f8a3c', '#3fc050')], order: [0, 1, 2, 2, 1, 0], pri: '#8f1638', priSame: true, wall: '#ebebe8', floor: '#6b6f74', lights: 'rects', map: 'lcd', ceil: 'lcd', screen: 'clear', strap: 'tri', end: 'perch', pole: 'triple' } },
  C751A: { face: 'C751A', prof: ALSTOM, nose: nAlstom, roof: '#26282b', bands: [[.8, .98, '#55595d'], [.98, 1.64, '#eae7e0'], [1.64, 1.86, '#4a2a72'], [1.86, 1.98, '#dc4a2c'], [1.98, 3.4, '#191b1e']], win: { y0: 2.1, y1: 2.9, xs: two }, edge: '#e8e6df', logos: [sbsLogo(0, 1.33, 1.1)],
    head: box(.9, 1.07, 1.12, 1.19), tail: box(1.18, 1.07, 1.4, 1.19), driverless: true, ledC: '#ffa52a',
    in: { cars: [S('#6a3fa8', '#6a3fa8', '#26272a')], order: [0], pri: '#a9a2d8', perchBay: 1, wall: '#eae6dc', floor: '#63676d', lights: 'rows', map: 'lcd', ceil: '#5ce86a', screen: 'striped', strap: 'tri', end: 'seat', pole: 'triple' } },
  C751C: { face: 'C751C', prof: ALSTOM, nose: nAlstom, roof: '#26282b', bands: [[.8, .98, '#55595d'], [.98, 1.64, '#eae7e0'], [1.64, 1.86, '#4a2a72'], [1.86, 1.98, '#dc4a2c'], [1.98, 3.4, '#191b1e']], win: { y0: 2.1, y1: 2.9, xs: two }, edge: '#e8e6df', logos: [sbsLogo(0, 1.33, 1.1)],
    head: box(.9, 1.07, 1.12, 1.19), tail: box(1.18, 1.07, 1.4, 1.19), driverless: true,
    in: { cars: [S('#8f8fd2', '#8f8fd2', '#5a55b4')], order: [0], pri: RED, wall: '#eceae4', floor: '#8f9ba6', lights: 'rows', map: 'print', ceil: '#5ce86a', screen: 'bars', strap: 'tri', end: 'seat', pole: 'triple' } },
  C851E_NE: { face: 'C851E_NE', prof: ALSTOM, nose: nAlst2, roof: '#24272b', bands: [[.8, 1.0, '#7d8186'], ...grad(1.0, 1.78, '#4a2478', '#6d3a9a', 5), [1.78, 1.92, '#ececec'], [1.92, 3.02, '#17191c'], [3.02, 3.1, '#ececec'], [3.1, 3.4, '#24272b']], win: { y0: 2.1, y1: 2.9, xs: two }, edge: '#e9e9e8', logos: [ltaLogo(0, 1.42, 1.7, '#f0eef4', { rib: 1 })],
    head: box(.9, 1.065, 1.14, 1.185), tail: box(1.2, 1.065, 1.43, 1.185), driverless: true,
    in: { cars: [S('#3f64c8', '#3f64c8', '#3a55b8')], order: [0], pri: RED, wall: '#eceae6', floor: '#8b949c', lights: 'rows', map: 'print', ceil: '#a6e84a', screen: 'bars', strap: 'tri', end: 'seat', pole: 'triple' } },
  C830: { face: 'C830', prof: ALSTOM, nose: nAlstom, roof: '#1c1d20', bands: [[.8, .98, '#8c8a86'], [.98, 1.62, '#cf3522'], [1.62, 3.4, '#141518']], win: { y0: 2.1, y1: 2.9, xs: two }, edge: '#cfcac0', logos: [roundel(9.9, 1.32, .3)],
    head: box(.92, 1.03, 1.12, 1.13), tail: box(1.2, 1.03, 1.42, 1.13), driverless: true,
    in: { cars: [S('#6e2450', '#6e2450', '#d9d3c4'), S('#3c63b8', '#3c63b8', '#d9d3c4'), S('#1d8a78', '#1d8a78', '#d9d3c4')], order: [0, 1, 2], pri: RED, wall: '#ebe9e2', floor: '#6f8792', lights: 'rows', map: 'print', ceil: '#ff4fb0', screen: 'bars', strap: 'tri', end: 'seat', pole: 'triple' } },
  C830C: { face: 'C830C', prof: ALSTOM, nose: nAlstom, roof: '#1c1d20', bands: [[.8, .98, '#8c8a86'], [.98, 1.72, '#e0452a'], [1.72, 3.4, '#141518']], win: { y0: 2.1, y1: 2.9, xs: two }, edge: '#d8d4ca', logos: [roundel(9.9, 1.36, .3)],
    head: box(.92, 1.03, 1.12, 1.13), tail: box(1.2, 1.03, 1.42, 1.13), driverless: true,
    in: { cars: [S('#d8d23a', '#d8d23a', '#d6d03c'), S('#b3aa92', '#b3aa92', '#cfc8b2'), S('#2c2a40', '#2c2a40', '#33333c')], order: [0, 1, 2], pri: RED, wall: '#eceae6', floor: '#76838f', lights: 'rows', map: 'print', ceil: '#ff4038', screen: 'bars', strap: 'tri', end: 'seat', pole: 'triple' } },
  C851E: { face: 'C851E', prof: ALSTOM, nose: nAlst2, roof: '#24272b', bands: [[.8, 1.0, '#7d8186'], ...grad(1.0, 1.78, '#f08a18', '#f6b42a', 5), [1.78, 1.92, '#ececec'], [1.92, 3.02, '#17191c'], [3.02, 3.1, '#ececec'], [3.1, 3.4, '#24272b']], win: { y0: 2.1, y1: 2.9, xs: two }, edge: '#e9e9e8', logos: [ltaLogo(0, 1.42, 1.7, '#3a3a44'), roundel(9.9, 1.42, .3)],
    head: box(.9, 1.065, 1.14, 1.185), tail: box(1.2, 1.065, 1.43, 1.185), driverless: true,
    in: { cars: [S('#f0c21c', '#f0c21c', '#e9c02c'), S('#b9cf3a', '#b9cf3a', '#b9cf3a'), S('#3c66c0', '#3c66c0', '#3c66c0')], order: [0, 1, 2], pri: RED, wall: '#eceae6', floor: '#5c646c', lights: 'rows', map: 'print', ceil: '#ff4038', screen: 'bars', strap: 'tri', end: 'seat', pole: 'triple' } },
  C951: { face: 'C951', prof: MOVIA, nose: nBomb, roof: '#dfe2e4', bands: [[.8, 1.0, '#a2a5a7'], [1.0, 1.72, '#ecedec'], [1.72, 1.90, '#23338c'], [1.90, 1.98, '#46b4d4'], [1.98, 2.98, BLK], [2.98, 3.4, '#ecedec']], win: { y0: 2.1, y1: 2.88, xs: one, r: .06 }, edge: BLK, logos: [ltaLogo(0, 1.36, 1.5), sbsLogo(9.9, 1.36, .9)],
    head: mir([[[1.42, 1.72], [1.36, 1.74], [1.22, 1.42], [.93, 1.30], [.93, 1.22], [1.26, 1.33]]]), tail: mir([rr(1.0, 1.02, 1.3, 1.1, .02)]), driverless: true,
    in: { cars: [S('#f2be22', '#f2be22', '#eec23a'), S('#8edc50', '#8edc50', '#9be05c'), S('#93c4ea', '#93c4ea', '#9ecbee')], order: [0, 1, 2], pri: '#cc2229', wall: '#edece9', floor: '#c9c5b8', floor2: '#6a6c70', lights: 'rows', map: 'lcd', ceil: '#5ce86a', screen: 'clear', strap: 'tri', end: 'perch', pole: 'triple' } },
  T251: { face: 'T251', prof: KAWA, nose: { ...nKawa, X0: 10.95, tip: 12.0, p: 2.8 }, roof: '#e6e6e2', bands: [[.8, .95, '#8d8e8c'], [.95, 1.66, '#ecebe7'], [1.66, 1.72, '#f2b51c'], [1.72, 1.92, '#b8652a'], [1.92, 2.0, '#ecebe7'], [2.0, 2.96, BLK], [2.96, 3.4, '#ecebe7']], win: { y0: 2.08, y1: 2.88, xs: [[-.76, .76]], r: .1 }, edge: '#e6e5e2', logos: [ltaLogo(2.28, 1.3, 1.5), roundel(10.25, 1.38, .32)],
    head: mir([[[1.39, 1.57], [1.19, 1.53], [1.07, 1.32], [1.28, 1.35]]]), tail: mir([[[1.26, 1.32], [1.05, 1.29], [.96, 1.15], [1.16, 1.14]]]), led: [-.24, 3.335, .24, 3.485], driverless: true,
    in: { cars: [S('#1c2440', '#1c2440', '#1f2a4c'), S('#f2c012', '#f2c012', '#eec21c'), S('#ece4e2', '#ece4e2', '#ece9e4'), S('#f2c012', '#f2c012', '#eec21c')], order: [0, 1, 2, 3], pri: '#cf2f22', wall: '#ebebea', floor: '#8ea3c4', lights: 'rows', map: 'white', ceil: 'lcd', screen: 'bubble', strap: 'tri', end: 'luggage', pole: 'triple' } },
  C801A: { face: 'C801A', prof: APM, nose: nApm, roof: '#e2e2e2', bands: [[.6, .82, '#3a3c40'], [.82, 3.4, '#e9e8e9']], win: { y0: 1.78, y1: 2.88, xs: [[-1.22, 1.22]], ends: [[4.1, 5.4]], r: .1, frame: .05 }, dwin: { y0: 1.75, y1: 2.85, w: .33, r: .1, frame: .035 }, edge: '#26282a', tint: '#24282c', logos: [{ x: 0, y: 1.42, w: 1.0, h: .3, draw: (g, W, H) => { g.translate(W*.22, H/2); smrt(g, H*.7); } }, { x: 4.9, y: 1.32, w: 2.0, h: .82, both: 1, draw: (g, W, H) => { g.translate(W, 0); g.scale(-1, 1); pixels(g, W, H); } }, { x: 0, y: 3.12, w: 3.0, h: .16, draw: (g, W, H) => { pixels(g, W, H); } }],
    head: lampR(1.02, 1.36, .075), tail: lampR(.76, 1.36, .07), driverless: true, lrt: true, twin: true,
    in: { cars: [S('#b7c92c', '#b7c92c', '#e8b820')], order: [0], pri: '#c0202c', wall: '#e8e8e6', floor: '#8c8f90', lights: 'wide', map: 'black', ceil: '#ff3a3a', screen: 'none', strap: 'tri', end: 'none', pole: 'triple' } },
  C801B: { face: 'C801B', wrap: .012, prof: APM, nose: nApm2, roof: '#e6e7e7', bands: [[.6, .82, '#4a4d50'], [.82, 1.30, '#eef0f0'], [1.30, 3.05, '#17191c'], [3.05, 3.4, '#eef0f0']], win: { y0: 1.82, y1: 2.92, xs: [[-1.3, 1.3]], ends: [[4.05, 5.15]], r: .08 }, dwin: { y0: 1.75, y1: 2.88, w: .36, r: .08 }, edge: '#17191c', tint: '#22272b', logos: [{ x: 2.35, y: 1.44, w: 6.1, h: .72, both: 1, draw: hexes }, ltaLogo(0, 1.6, 1.25, '#eef1f2', { })],
    head: mir([[[1.26, 1.52], [1.2, 1.57], [.76, 1.29], [.78, 1.22], [1.16, 1.3]]]), tail: mir([[[1.24, 1.3], [1.16, 1.3], [.78, 1.22], [.78, 1.19], [1.2, 1.25]]]), led: [-.55, 2.86, .55, 3.02], ledC: '#ff4a3a', driverless: true, lrt: true, twin: true,
    in: { cars: [S('#19b4b4', '#19b4b4', '#1fb0b4')], order: [0], pri: null, wall: '#eaeae8', floor: '#878b8e', lights: 'wide', map: 'lcd', ceil: 'lcd', screen: 'clear', strap: 'tri', end: 'none', pole: 'triple' } },
  C810: { face: 'C810', wrap: .012, rear: 'C810r', prof: MHI, nose: nMhi, roof: '#dfe2e6', bands: [[.7, .9, '#1a1d24'], [.9, 3.08, '#1b2540'], [3.08, 3.4, '#dfe2e6']], win: { y0: 1.92, y1: 2.92, xs: [[-.98, .98]], ends: [[3.15, 4.6]], r: .09, frame: .035 }, dwin: { y0: 1.75, y1: 2.86, w: .30, r: .08, frame: .025 }, edge: '#10131c', tint: '#253330', logos: [sbsLogo(0, 1.5, .95, '#f2f4f8', '#f2f4f8')],
    head: lampR(.86, .9, .055), tail: lampR(.86, .75, .05), driverless: true, lrt: true,
    in: { cars: [S('#2f56b0', '#2f56b0', '#e6e2d8')], order: [0], pri: '#2f56b0', wall: '#e6e3da', floor: '#b9ae98', lights: 'wide', map: 'black', ceil: '#ff5a3a', screen: 'none', strap: 'tri', end: 'none', pole: 'red', poleC: '#c41f3a' } },
  C810D: { face: 'C810D', wrap: .012, rear: 'C810Dr', prof: MHI, nose: nMhi, roof: '#e2e5e8', bands: [[.7, .92, '#24272e'], [.92, 1.74, '#1c2745'], [1.74, 3.0, '#14181f'], [3.0, 3.4, '#e2e5e8']], win: { y0: 1.86, y1: 2.9, xs: [[-1.0, 1.0]], ends: [[3.15, 4.6]], r: .08 }, dwin: { y0: 1.75, y1: 2.86, w: .30, r: .08 }, edge: '#10131c', tint: '#1f262b', logos: [ltaLogo(0, 1.42, 1.3, '#eef1f6'), sbsLogo(4.2, 1.4, .8, '#f2f4f8', '#f2f4f8', { both: 1, words: 1 })],
    head: lampR(.93, .84, .05), tail: lampR(.79, .84, .05), driverless: true, lrt: true,
    in: { cars: [S('#2748b0', '#2748b0', '#c41f3a')], order: [0], pri: '#2748b0', wall: '#ebebe9', floor: '#8a8e92', lights: 'wide', map: 'lcd', ceil: 'lcd', screen: 'clear', strap: 'tri', end: 'none', pole: 'triple' } },
};
LOOK.C810A = { ...LOOK.C810, face: 'C810A' };
