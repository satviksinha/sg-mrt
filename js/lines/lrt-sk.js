// Sengkang LRT. Thirteen stations on two loops; twelve share one plan over the middle of a road, Fernvale stands beside it, Sengkang itself is the end of both loops.
import { tools } from './kit.js';
import { loopOptions, loopOverride, loopHall, loopPlatform, sidePlatforms, link, mouth, loopBoards } from './lrt-loops.js';
const STD = ['compassvale', 'rumbia', 'bakau', 'kangkar', 'ranggung', 'cheng-lim', 'farmway', 'kupang', 'thanggam', 'layar', 'tongkang', 'renjong'];
const BLUE = '#4b7694', LOOK = { walls: 'cream plaster', wallHex: '#cfc8b8', accentHex: BLUE, floor: 'beige tiles', floorHex: '#a39888', band: false, stepHex: '#ab9f8a', hall: { ceiling: 'cream plaster', ceilingHex: '#cfc8b8', lights: 'bars' }, plat: { floorHex: '#a69d92' } };
const LINK = { 'cheng-lim': ['B', 'Sengkang General Hospital'], thanggam: ['A', 'Jalan Kayu'], tongkang: ['A', 'Sengkang Depot'] }; // bridges that lead on from the concourse
export const options = {}, overrides = {}, extras = {};
for (const s of STD) { options[s] = loopOptions('SK', LOOK); overrides[s] = plan => mouth(loopOverride('SK')(plan), LINK[s]?.[0]);
  extras[s] = (k, plan, C) => { const T = tools(k, plan, C), { M, mat } = C, grey = mat(M.tile, '#6b665f', { size: [.3, .3] }), H = plan.bodies.find(b => b.id == 'SK').hall;
    T.stripes('SK', H, { step: 3.6, w: .6, mt: grey }); T.stripes('SK', H, { step: 3.6, w: .6, mt: grey, yaw: Math.PI/2, y: .004 });
    if (LINK[s]) link(k, plan, C, LINK[s][0], LINK[s][1], { color: BLUE, roof: '#8f999c' }); loopHall(k, plan, C, 'SK', { frame: BLUE }); loopPlatform(k, plan, C, 'SK', { col: BLUE, arch: true }); }; }

// Fernvale: the ticket hall is at street level, the two platforms stand to the sides under one vault on branching posts
options.fernvale = { hall: { SK: { gates: 4, booth: false } }, exits: { A: { width: 3.6 } }, look: { SK: { ...LOOK, columns: 'round blue', columnHex: BLUE, stepHex: '#8f8676' } } };
overrides.fernvale = plan => { plan.signs = plan.signs.filter(q => !(q.level == 'SK' && q.kind == 'gate') && q.kind != 'trains'); const g = plan.gates.find(q => q.level == 'SK'); plan.columns = plan.columns.filter(c => c.level != 'SK' || c.s > g.s+3); for (const p of plan.platforms) p.view = [-9.2, .2, 1]; return plan; };
extras.fernvale = (k, plan, C) => { const T = tools(k, plan, C), { M, mat } = C, grey = mat(M.tile, '#6b665f', { size: [.3, .3] }), H = plan.bodies.find(b => b.id == 'SK').hall; T.stripes('SK', H, { step: 3.6, w: .6, mt: grey }); T.stripes('SK', H, { step: 3.6, w: .6, mt: grey, yaw: Math.PI/2, y: .004 }); loopHall(k, plan, C, 'SK', { frame: BLUE }); sidePlatforms(k, plan, C, 'SK', { col: BLUE }); };

// Sengkang: the platform of the LRT only. Black polished floor and white trusses under the arch
options.sengkang = { look: { SK: { floor: 'black polished stone', floorHex: '#45433f', plat: { floorHex: '#4a4846' } } } };
extras.sengkang = (k, plan, C) => { const { M, mat, Z, lv } = C, p = plan.platforms.find(q => q.line == 'SK'); Z(lv(p.level)); const w = mat(M.gloss, '#c4c6c2', { rough: .5 }), a = p.width/2+4.6; k.push(p.s, p.y, p.t, p.yaw); const Y = z => 8.0-3.6*(z/a)**2; for (const x of [-12, -4, 4, 12]) { const n = 10; for (let i = 0; i < n; i++) { const z0 = -a+2*a*i/n, z1 = -a+2*a*(i+1)/n, zm = (z0+z1)/2; k.tube([[x, Y(z0)-1.05, z0], [x, Y(z1)-1.05, z1]], .07, w, { n: 6 }); k.tube([[x, Y(z0)-1.05, z0], [x, Y(zm)-.25, zm]], .045, w, { n: 5 }); k.tube([[x, Y(zm)-.25, zm], [x, Y(z1)-1.05, z1]], .045, w, { n: 5 }); } } for (const s of [-1, 1]) { k.box(0, 3.55, s*(p.width/2-.6), p.length+4, .6, .45, w); } k.pop(); loopBoards(k, plan, C, 'SK', p.width/2-1.7, { code: 'STC', top: 3.6 }); };
