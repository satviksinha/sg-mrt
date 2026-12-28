// What the station planner needs to know about exits. Plain data and arithmetic: no three.js here, so it also runs in node.
// Re-exported by exits.js (entrances) and shells.js (openings).
import { clamp } from '../core/math.js';

export const wallLevels = plan => (plan.levels || []).filter(l => l.ring?.length > 2 && l.y > -1.2 && ['street', 'concourse', 'transfer'].includes(l.kind) && !plan.platforms.some(p => Math.abs(p.y-l.y) < .6));
export function shellOpenings(plan) { // where the shell leaves the concourse wall open: one per exit. { exit, level, s, t, yaw (outwards), w, h }
  const out = []; for (const l of wallLevels(plan)) for (const e of plan.exits || []) { if (e.level && e.level != l.id) continue; if (!e.level && Math.abs((e.top?.y ?? 0)-l.y) > 3) continue; const R = l.ring, n = R.length, path = e.path?.length ? [...e.path, ...(e.top ? [[e.top.s, e.top.t]] : [])] : e.top ? [[0, 0], [e.top.s, e.top.t]] : null; if (!path) continue; let best = null; let A = 0; R.forEach((p, i) => { const q = R[(i+1)%n]; A += p[0]*q[1]-q[0]*p[1]; });
    for (let i = 0; i < n; i++) { const a = R[i], b = R[(i+1)%n], L = Math.hypot(b[0]-a[0], b[1]-a[1]); if (L < 2.5) continue; const ux = (b[0]-a[0])/L, uz = (b[1]-a[1])/L, nx = A > 0 ? uz : -uz, nz = A > 0 ? -ux : ux; for (let j = 0; j+1 < path.length; j++) { const p = path[j], q = path[j+1], d0 = (p[0]-a[0])*nx+(p[1]-a[1])*nz, d1 = (q[0]-a[0])*nx+(q[1]-a[1])*nz; if ((d0 <= 0) == (d1 <= 0)) continue; const f = d0/(d0-d1), x = p[0]+(q[0]-p[0])*f, z = p[1]+(q[1]-p[1])*f, u = (x-a[0])*ux+(z-a[1])*uz; if (u < -.1 || u > L+.1) continue; best = { u, L, a, ux, uz, nx, nz, i }; } }
    if (!best && e.top) { let bd = 1e9; for (let i = 0; i < n; i++) { const a = R[i], b = R[(i+1)%n], L = Math.hypot(b[0]-a[0], b[1]-a[1]); if (L < 2.5) continue; const ux = (b[0]-a[0])/L, uz = (b[1]-a[1])/L, u = clamp((e.top.s-a[0])*ux+(e.top.t-a[1])*uz, 0, L), d = Math.hypot(a[0]+ux*u-e.top.s, a[1]+uz*u-e.top.t); if (d < bd) { bd = d; best = { u, L, a, ux, uz, nx: A > 0 ? uz : -uz, nz: A > 0 ? -ux : ux, i }; } } if (bd > 30) best = null; }
    if (best) { const w = clamp(e.width || 5, 2, best.L-.6), u = clamp(best.u, w/2+.3, best.L-w/2-.3); out.push({ exit: e.code, level: l.id, edge: best.i, u, s: best.a[0]+best.ux*u, t: best.a[1]+best.uz*u, yaw: Math.atan2(best.nz, best.nx), w, h: Math.min(3, l.h-.5) }); } }
  return out; }
// a passage between two halls at the street goes through their walls too
export const linkOpenings = plan => { const E = (plan.links || []).flatMap(q => { const l = plan.levels.find(v => v.id == q.id); return l?.path?.length > 1 && l.y > -1.5 ? [q.a, q.b].map(level => ({ code: null, level, path: l.path, width: l.width })) : []; }); return E.length ? shellOpenings({ ...plan, exits: E }).map(o => ({ ...o, link: true })) : []; };

// ---- entrances: one line per style, with the exits it copies
export const ENTRANCE_STYLES = {
  // North South and East West lines
  wedge: 'Toa Payoh D: small pavilion under a thick white wedge that slopes up to the street, yellow walls inside',
  'panel-pavilion': 'Somerset A: white panelled pavilion with a dark blue soffit',
  brick: 'Braddell A to C: red-brown brick, grey grid windows, deep flat white roof edge',
  truss: 'City Hall B: broad flat canopy of grey tubular space truss on short columns, granite steps and bollards',
  colonial: "Raffles Place A and B: white front of the old John Little building: broad gable with shoulders, panels and finials on square piers, glass above the way in",
  'glass-box': 'Orchard Road, Promenade A, Buona Vista, Caldecott 1, Bras Basah, Bayfront B: glass box, thin flat roof',
  'black-fold': 'Orchard 13: dark stone box with steep folded roof planes and a logo sign on top',
  'cream-hip': 'Bugis A, Lavender: low cream pavilion, round corner columns, dark louvres, light hipped roof',
  bubble: 'Marina Bay 2: branching grey tubes carrying clear air cushions, glass lift tower',
  'dark-fold': 'Marina South Pier B: big folded roof with a grey slatted soffit on dark square columns',
  'glass-drum': 'Dhoby Ghaut E: curved glass front above wide granite steps, round white columns',
  atrium: 'Toa Payoh A and B: no roof of its own, the stairs come up inside the covered hall of the bus interchange, under a round yellow ceiling',
  hall: 'Newton B, Dhoby Ghaut, Woodlands 6 and 7: open pavilion, white grid ceiling on round white columns',
  // North East Line
  'arch-glass': 'Boon Keng A: long arched glass canopy on white tubes',
  wave: 'Clarke Quay A: dark green roof with a red edge rising to a teal roll, white ribbed underside, leaning grey posts, stone walls',
  curve: 'Kovan C: curved aluminium roof on fat round steel columns over wide steps',
  'stone-eaves': 'Farrer Park G: rough grey granite walls under a dark green metal roof edge',
  'flat-white': 'Outram Park (2003), Paya Lebar (Circle Line): flat white slab on slim columns over black granite',
  portico: 'Little India A, Potong Pasir B: low portico over broad steps, ribbed side walls',
  saucer: 'Hougang A: round disc roof like a flying saucer over a wide flight of steps',
  tents: 'Buangkok A: white fabric humps stretched on steel, fat white columns',
  cube: 'Serangoon A to D: white concrete wedge caught in a big open cube frame, blue, red, yellow or dark green',
  tree: 'Bartley A, Serangoon E: white steel tree columns under a glass and steel roof',
  'white-portal': 'Woodleigh A and B: white portal with a curved zinc and louvre canopy',
  // Circle Line
  skylight: 'Haw Par Villa, Pasir Panjang, Labrador Park, Telok Blangah, Kent Ridge, Farrer Road, MacPherson: flat roof with a slatted skylight, red inner edge, wide grey steps',
  plate: 'Lorong Chuan B, Marymount A: thin plate roof tilted up over a glass box, dark louvres',
  kite: 'Keppel 1: folded pale metal roof like a paper plane, timber-look soffit, slim white posts',
  leaning: 'Mountbatten A and B (a pale stone wedge that climbs to the street), Dakota A, Tai Seng A, Nicoll Highway (tall leaning box in pale square panels)',
  oval: 'one-north A: oval glazed ring with white fins above wide grey steps',
  dome: 'Cantonment 1: round drum, pale green dome, wide dark brim',
  horn: 'Stadium A: very wide flared dark ribbed opening for match crowds',
  'raking-glass': 'Prince Edward Road 1: clear glass box with leaning dark steel columns above wide steps',
  'small-portal': 'Esplanade C, Holland Village: small steel portal, granite steps, flag post',
  // Downtown Line
  'dtl-rake': 'Bukit Panjang A and B, Downtown C: raking flat canopy, navy glass corner posts, slats in charcoal and blues',
  'station-steps': 'Bukit Panjang A1: the north end of the station building, steps with a ramp on their left between walls of blue and clear panes',
  'station-level': 'Bukit Panjang A2: the same building, level with the covered way in front, a row of blue panes across the back',
  'bedok-north-a': 'Bedok North A: long low wedge, silver roof edge, chocolate-brown horizontal louvres above glazing, white canopy and ramp',
  'bedok-north-c': 'Bedok North C: louvred low pavilion with a seven-riser forecourt stair, glazed balustrades and round white column',
  'louvre-hall': 'Bedok North B: long house in brown louvres with a roof that slopes down over the flights, a door in each long side near one end, a covered hall in front',
  terracotta: 'Cashew A, Mattar, Expo A: low building in orange terracotta panels, grey flat canopy, logo on top',
  tower: 'Hillview, Hume, King Albert Park, Bright Hill: tall ribbed or stone box beside a long glazed hall',
  folded: 'Beauty World B, Tan Kah Kee A: slanted concrete walls, triangular windows, tilted canopy',
  'big-hall': 'Sixth Avenue A, Kaki Bukit, Bedok Reservoir, Tampines West and East: open hall behind steps, square columns, coloured tile wall',
  bands: 'Newton C: curved glass under a floating ring of upright grey-green fins, gold logo on top',
  ellipse: 'Telok Ayer, Chinatown F and G, Rochor B: oval glazed pavilion',
  lattice: 'Jalan Besar, Ubi, Bendemeer, Geylang Bahru, Woodlands South: stone walls with a patterned metal screen, flat white roof',
  'white-frame': 'Botanic Gardens B, Fort Canning A, Downtown: long transparent box in a slim white frame',
  'rib-shell': 'Tampines E: tube of curved white ribs with orange end panels',
  // Thomson-East Coast Line
  timber: 'Woodlands North 2, Woodlands 1 to 5: tall glass, raking roof with a deep timber-look soffit, branching white columns',
  fan: 'Gardens by the Bay 1: layered grey shells with a timber-look underside, opening like a fan to the garden',
  'stone-tower': 'Woodlands North 1, Springleaf, Lentor, Maxwell, Bayshore: stone box and canopy beside a glass lift tower with the logo',
  louvre: 'Upper Thomson, Havelock, Stevens 4 and 5, Katong Park: long flat roof on brown posts, horizontal louvre screens',
  facet: 'Napier: faceted canopy, green and white underside, perforated green screens, planted walls',
  'white-box': 'Great World, Caldecott 2 to 4, Shenton Way, Marina Bay 3, Marine Parade: white stone portal, flat canopy, tall glass',
  'siglap-link': 'Siglap 1: long low house of grey granite and white panels, entered from the side by a way that goes through it, steps to the escalators on one hand, a ramp to the lift on the other',
  'siglap-end': 'Siglap 2 to 4: the same house entered at its end, at Exit 2 beside a bus stop under a broad white roof',
  'pp-c': 'Potong Pasir C: broad flat roof of pale metal with round skylights over a raised floor, steps of grey stone and red tiles on three sides, a ramp along the road, lily pads in the floor',
  'pp-b': 'Potong Pasir B: the same house across the road, five metres of steps between a concrete wall and a block in ribbed metal',
  'pp-a': 'Potong Pasir A: the same roof level with the ground, low concrete walls round the stairs, plants on all sides',
  // built into something else
  'corner-block': 'Telok Ayer A: two-storey corner building, white frame with dark panels and a gold logo',
  chequer: 'Bedok South: long dark hall behind yellow, orange and grey panels, level with the pavement',
  'long-glass': 'Xilin 1 and 2, Sungei Bedok: long glazed hall under one deep flat roof with square columns outside the glass, at Sungei Bedok beside a white tower',
  'mesh-block': 'Xilin 3: three storeys in perforated grey metal with yellow squares over a dark canopy with a yellow underside',
  'rust-wedge': 'Tanjong Pagar A: rust-brown steel wedge, white underside, leaning rust wall beside the stairs, level with the paving',
  'street-arch': 'Chinatown A in Pagoda Street: tall arched glass canopy on fat white columns down the middle of the street, ramps instead of steps',
  terminal: 'Changi Airport A and B: a bay of the terminal hall, tan and black polished floor, high pale ceiling with small lamps, glass wall with raking white columns, black hanging signs',
  portal: 'Exits inside malls and towers: a framed opening with folding shutter and name board, no canopy of its own',
};
// height of the landing above the pavement in metres, counted from steps in photographs (0.15 m each) where there is one: see the notes
const PLINTH = { 'bedok-north-a': .45, 'bedok-north-c': 1.05, 'pp-c': .9, 'pp-b': .9, 'pp-a': 0, 'siglap-link': 1.35, 'siglap-end': .9, 'long-glass': .45, 'mesh-block': .45, wedge: .6, 'panel-pavilion': .45, brick: .6, truss: .75, colonial: .6, 'glass-box': .6, 'black-fold': .45, 'cream-hip': .75, bubble: .6, 'dark-fold': .45, 'glass-drum': .9, hall: .45, atrium: 0, 'arch-glass': .6, wave: .75, curve: 1.05, 'stone-eaves': .75, 'flat-white': .75, portico: .9, saucer: 1.2, tents: .75, cube: .75, tree: .3, 'white-portal': .6, skylight: 1.05, plate: .75, kite: .75, leaning: .9, oval: .9, dome: 1.05, horn: .6, 'raking-glass': 1.35, 'small-portal': .9, 'dtl-rake': .9, 'station-steps': .75, 'station-level': 0, terracotta: .45, tower: .3, folded: .9, 'big-hall': 1.05, bands: .6, ellipse: .75, lattice: .9, 'white-frame': .9, 'rib-shell': .45, timber: .6, fan: .15, 'stone-tower': .75, louvre: .75, facet: .9, 'white-box': .75, 'corner-block': .3, chequer: .15, 'louvre-hall': .15, portal: .15, 'rust-wedge': .15, terminal: .15, 'street-arch': .6 };
const FRONT = { 'pp-c': 7.5, 'pp-b': 6.5, 'pp-a': 6, 'siglap-link': 7, 'siglap-end': 6.4, 'long-glass': 5, 'mesh-block': 5, 'louvre-hall': 6, hall: 5, horn: 5, tree: 6, 'big-hall': 5.5, bubble: 5.5, 'dark-fold': 5, saucer: 5, bands: 4.6, oval: 4.6, dome: 4.6, ellipse: 4.6, 'glass-drum': 4.6, timber: 4.6, fan: 6, portal: 2.6, colonial: 4.2, terminal: 3, 'rust-wedge': 4.2, 'station-steps': 9.6, 'station-level': 8.6 };
export const RAMPED = { 'street-arch': 12 }; // styles that end in a ramp as wide as the exit: metres along per metre of height
// rows of houses that stand along an exit's street on the map: front line in world metres from, to, and how many. The street is on the right hand going from `from` to `to`
export const STREET_FRONTS = { 'chinatown:A': [[[2708.9, 7591.9], [2642.9, 7553], 15], [[2653.8, 7544.8], [2730.8, 7589.4], 17]] };
export const entranceInfo = (style, { w = 5.6, well = 5.7 } = {}) => { const plinth = PLINTH[style] ?? .6, front = FRONT[style] ?? 3.8, run = RAMPED[style] ? plinth*RAMPED[style] : Math.round(plinth/.15)*.3; // metres in the frame of entrance(): origin at the top of the flight, x out to the street
  return { plinth, front, side: w/2+.5, back: well+.6, steps: run, reach: front+run, clear: w/2+2.6 }; };

// which style each real exit has. '*' is the rest of the station's exits. Taken from data/facts (look.entrance) and photographs
const P = 'portal', AT = {
  braddell: 'brick', 'toa-payoh': { A: 'atrium', B: 'atrium', D: 'wedge', '*': P }, novena: P, newton: { C: 'bands', '*': 'hall' }, orchard: { 13: 'black-fold', 11: 'glass-box', 12: 'hall', 1: 'glass-box', 2: 'glass-box', '*': P }, somerset: { A: 'panel-pavilion', '*': P }, 'dhoby-ghaut': { E: 'glass-drum', A: 'hall', B: 'hall', '*': P }, 'city-hall': { B: 'truss', A: 'truss', '*': P }, 'raffles-place': { A: 'colonial', B: 'colonial', '*': P },
  'marina-bay': { 2: 'bubble', 3: 'white-box', '*': 'glass-box' }, 'marina-south-pier': 'dark-fold', lavender: 'cream-hip', bugis: { A: 'cream-hip', B: 'cream-hip', C: P, D: P, '*': 'dtl-rake' }, 'tanjong-pagar': { A: 'rust-wedge', '*': P }, 'outram-park': { 6: 'saucer', 7: 'white-box', 8: 'white-box', '*': 'flat-white' }, 'tiong-bahru': P, 'changi-airport': 'terminal',
  harbourfront: { C: P, E: P, '*': 'hall' }, chinatown: { A: 'street-arch', C: 'plate', D: 'glass-box', E: 'flat-white', F: 'ellipse', G: 'ellipse', '*': P }, 'clarke-quay': 'wave', 'little-india': { A: 'portico', B: 'portico', E: 'stone-eaves', '*': 'glass-box' }, 'farrer-park': { C: P, H: 'ellipse', I: P, '*': 'stone-eaves' }, 'boon-keng': 'arch-glass', 'potong-pasir': { A: 'pp-a', B: 'pp-b', C: 'pp-c' }, woodleigh: { C: P, '*': 'white-portal' }, serangoon: { E: 'tree', F: P, G: P, H: P, '*': 'cube' }, kovan: 'curve', hougang: { A: 'saucer', B: 'curve', C: 'white-box' }, buangkok: { A: 'ellipse', C: P, '*': 'tents' }, sengkang: P, punggol: 'glass-box', 'punggol-coast': P,
  'bras-basah': 'glass-box', esplanade: { F: P, '*': 'small-portal' }, promenade: 'glass-box', 'nicoll-highway': 'leaning', stadium: 'horn', mountbatten: 'leaning', dakota: 'leaning', 'paya-lebar': 'flat-white', macpherson: { D: 'glass-box', E: 'glass-box', '*': 'skylight' }, 'tai-seng': 'leaning', bartley: 'tree', 'lorong-chuan': 'plate', bishan: { '*': 'hall' }, marymount: 'plate', caldecott: { 1: 'glass-box', '*': 'white-box' }, 'botanic-gardens': { A: 'skylight', '*': 'white-frame' }, 'farrer-road': 'skylight', 'holland-village': 'small-portal', 'buona-vista': { C: 'well', '*': 'glass-box' }, 'one-north': 'oval', 'kent-ridge': 'skylight', 'haw-par-villa': 'skylight', 'pasir-panjang': 'skylight', 'labrador-park': 'skylight', 'telok-blangah': 'skylight', keppel: 'kite', cantonment: 'dome', 'prince-edward-road': 'raking-glass', bayfront: { A: 'glass-box', B: 'glass-box', '*': P },
  'bukit-panjang': { A1: 'station-steps', A2: 'station-level', '*': 'dtl-rake' }, cashew: 'terracotta', hillview: 'tower', hume: 'tower', 'beauty-world': 'folded', 'king-albert-park': 'tower', 'sixth-avenue': 'big-hall', 'tan-kah-kee': 'folded', stevens: { 4: 'louvre', 5: 'louvre', '*': 'glass-box' }, rochor: { B: 'ellipse', '*': 'glass-box' }, downtown: { A: 'white-frame', C: 'dtl-rake', '*': P }, 'telok-ayer': { A: 'corner-block', C: P, '*': 'ellipse' }, 'fort-canning': 'white-frame', bencoolen: { C: P, '*': 'big-hall' }, 'jalan-besar': 'lattice', bendemeer: 'lattice', 'geylang-bahru': 'lattice', mattar: 'terracotta', ubi: 'lattice', 'kaki-bukit': 'big-hall', 'bedok-north': { A: 'bedok-north-a', B: 'louvre-hall', C: 'bedok-north-c' }, 'bedok-reservoir': 'big-hall', 'tampines-west': 'big-hall', tampines: 'rib-shell', 'tampines-east': 'big-hall', 'upper-changi': { E: 'glass-box', '*': 'big-hall' }, expo: 'terracotta', xilin: 'glass-box', 'sungei-bedok': 'white-box',
  'woodlands-north': { 1: 'stone-tower', '*': 'timber' }, woodlands: { 6: 'hall', 7: 'hall', '*': 'timber' }, 'woodlands-south': 'lattice', springleaf: 'stone-tower', lentor: 'stone-tower', mayflower: 'glass-box', 'bright-hill': 'tower', 'upper-thomson': 'louvre', napier: 'facet', 'orchard-boulevard': { 2: 'louvre', '*': 'white-box' }, 'great-world': 'white-box', havelock: 'louvre', maxwell: 'stone-tower', 'shenton-way': 'white-box', 'gardens-by-the-bay': { 1: 'fan', '*': 'stone-tower' }, 'tanjong-rhu': 'stone-tower', 'katong-park': 'louvre', 'tanjong-katong': { 3: 'leaning', '*': 'raking-glass' }, 'marine-parade': 'white-box', 'marine-terrace': 'louvre', siglap: { 1: 'siglap-link', '*': 'siglap-end' }, bayshore: 'plate', 'bedok-south': 'chequer',
};
const BY_LINE = { NS: 'hall', EW: 'hall', CG: 'hall', NE: 'flat-white', CC: 'skylight', CE: 'skylight', DT: 'big-hall', TE: 'white-box' };
export function styleFor(slug, code, line) { const s = AT[slug]; return typeof s == 'string' ? s : s?.[code] || s?.['*'] || BY_LINE[line] || 'white-box'; }
// colours that make a shared style belong to one station. clad walls, tile inner wall, soffit, roof, frame, floor, accent
export const EXIT_LOOK = {
  'haw-par-villa': { roof: '#4a4d50', accent: '#b03a30' }, 'pasir-panjang': { roof: '#e3e4e0', accent: '#b8342c' }, 'labrador-park': { roof: '#a9aaa6', accent: '#8f9290', clad: '#9a978f', stone: 1 }, 'telok-blangah': { roof: '#9fa19e', accent: '#b8342c' }, 'kent-ridge': { roof: '#b9b8b2', accent: '#a83229' }, 'botanic-gardens': { roof: '#4b4a47', accent: '#d6c7a5', clad: '#d6c7a5', stone: 1 }, 'farrer-road': { roof: '#45484a', accent: '#a3312a', clad: '#8e8d89', stone: 1 }, macpherson: { roof: '#d5d7d6', accent: '#d5d7d6', clad: '#2d2d2f', stone: 1 },
  mountbatten: { clad: '#dcd8cd', low: 1 }, dakota: { clad: '#c9cbc7', louvre: 1 }, 'tai-seng': { clad: '#d8d4c8', floor: '#a8644c' }, 'nicoll-highway': { clad: '#8f979b' }, marymount: { soffit: '#8a6a45' }, 'lorong-chuan': { soffit: '#b9bcbc' },
  promenade: { glass: '#4f9f8c', frame: '#cfd3d2' }, 'bras-basah': { frame: '#1e2022', roof: '#25282a', floor: '#4a4a4a' }, caldecott: { frame: '#70787c', soffit: '#a63a30', glass: '#9db8b4' }, 'buona-vista': { frame: '#9aa1a3' }, orchard: { frame: '#dfe1e0', glass: '#a9c6c4' }, mayflower: { frame: '#8d9496', kerb: '#55524f' }, serangoon: { accent: '#e2b32a' }, 'serangoon:A': { accent: '#2a62a3' }, 'serangoon:B': { accent: '#c0302a' }, 'serangoon:D': { accent: '#1f5540' }, 'holland-village': { frame: '#8a8f92', perf: 1 }, esplanade: { frame: '#6d7f8c' },
  'tanjong-pagar:A': { clad: '#8d6552', soffit: '#ecebe6', floor: '#a7a39b' }, 'changi-airport': { floor: '#c08a48', kerb: '#8f8a82' }, 'boon-keng': { glass: '#5fa7a0' }, chinatown: { glass: '#b9d2ce' }, 'little-india': { clad: '#8a7a6a', floor: '#b58f84' }, 'paya-lebar': { kerb: '#b0aca4' },
  hillview: { clad: '#9a9196' }, hume: { clad: '#c9b78f', stone: 1 }, 'king-albert-park': { clad: '#7fc4b4', stripe: '#1d5a5c' }, 'tan-kah-kee': { clad: '#d5d3cc', accent: '#3f9a6a' }, 'beauty-world': { clad: '#cfd2d0', accent: '#8fa0a0' },
  'sixth-avenue': { tile: '#23407a', tile2: '#e4e6e6', col: '#e9e6da' }, 'kaki-bukit': { tile: '#8c9092', col: '#c9cac6' }, 'bedok-reservoir': { tile: '#aeb8bb', col: '#8f9496', glassy: 1 }, 'tampines-west': { tile: '#e07a26', col: '#e07a26' }, 'tampines-east': { tile: '#6d4a86', col: '#6d4a86' }, 'upper-changi': { tile: '#9b9d9c', accent: '#d9782c', col: '#b5b7b6' }, bencoolen: { tile: '#3f66a0', tile2: '#d9782c', col: '#ecebe6' },
  cashew: { clad: '#b5613a' }, mattar: { clad: '#8f6248', accent: '#d9d4c8' }, 'bedok-north': { clad: '#775443', louvre: '#765343', roof: '#898d91', rim: '#b5b8b9', soffit: '#e4e4df', col: '#dadbd7', floor: '#aaa9a5', kerb: '#babbbc' }, expo: { clad: '#a34a2f' }, xilin: { tile: '#e0b100', col: '#4b4f52', roof: '#4c4f52', rim: '#33373a', soffit: '#8b8e90', clad: '#9da1a1', frame: '#33373a' }, 'sungei-bedok': { tile: '#35a047', col: '#e4e5e2', roof: '#4d5154', rim: '#5a5e61', soffit: '#8d9194', frame: '#8f9598', glass: '#7d8f92', tower: '#e4e5e2' },
  'bedok-south:1': { pal: ['#2f6f78', '#6f9aa6', '#c3d0d3', '#4a8792', '#1f4a55', '#9fb8c0'] }, 'bedok-south:2': { pal: ['#5d4a7c', '#76669a', '#8f9099', '#4b5f8c', '#2b2d2f', '#a5a3b0'] }, 'bedok-south:3': { pal: ['#24508a', '#2f62a0', '#3a6fae', '#1f4274', '#2b2d2f', '#5f8ab8'] }, 'bedok-south:4': { pal: ['#b01e24', '#8d1b20', '#b01e24', '#6e171b', '#2b2d2f', '#7a1a1f'] }, 'bedok-south:5': { pal: ['#e9b91d', '#dd7f1c', '#f0c93a', '#c9661a', '#2b2d2f', '#e0a01c'] },
  'jalan-besar': { clad: '#c9a99b', screen: '#8a6a4a' }, ubi: { clad: '#c3ab9a', screen: '#b7ad9c' }, bendemeer: { clad: '#8d7f74', screen: '#5b7f9a' }, 'geylang-bahru': { clad: '#a5654c', screen: '#d9d6cd' }, 'woodlands-south': { clad: '#d3cab8', screen: '#3a3c3e', tower: 1 }, 'fort-canning': { frame: '#e6e6e1', clad: '#6f5a45' },
  'woodlands-north:1': { clad: '#454b52', tile: '#454b52', roof: '#5a6066', rim: '#5a6066' }, springleaf: { clad: '#4d5a68', tile: '#4d5a68' }, lentor: { clad: '#cdbf9f' }, 'bright-hill': { clad: '#a9abac', vent: 1, kerb: '#4a4f55' }, 'great-world:2': { stoneBox: '#b59382' }, maxwell: { clad: '#b7502f', soffit: '#e6e4dd' }, bayshore: { clad: '#a9a7a2', soffit: '#8a4f36', roof: '#55585a', kerb: '#8d8b87' }, 'downtown:C': { roof: '#c9cccd', rim: '#c9cccd', soffit: '#c3c5c5', fin1: '#6b4d3c', fin2: '#8a6750', fin3: '#4a3a32', post: '#a5a7a3' }, 'tanjong-rhu': { clad: '#8f8f8b', soffit: '#8a6346', kerb: '#7f7f7b' }, 'upper-thomson': { frame: '#7a4a35', louvre: '#6d4430' }, havelock: { frame: '#8a8379', louvre: '#a89c8c', floor: '#b08e80', clad: '#c8b99f' }, stevens: { frame: '#5d6467', louvre: '#c8743a' }, 'katong-park': { frame: '#55585a', louvre: '#8f9393', clad: '#a8502f' }, siglap: { kerb: '#77797a', roof: '#d9dad7' }, 'siglap:2': { slab: { side: -1, at: [-44, 9.5, 9] } }, 'siglap:4': { brown: 1 }, 'orchard-boulevard': { soffit: '#cf8f5e', frame: '#c9ccca', louvre: '#d3d4d0' }, 'gardens-by-the-bay:2': { clad: '#8d9092' }, 'gardens-by-the-bay:3': { clad: '#8d9092' }, 'tanjong-katong': { frame: '#4a4e50', roof: '#84898b', kerb: '#6d6c69' }, 'tanjong-katong:3': { clad: '#2b2c2f', tile: '#8f7f68' }, 'marine-parade': { stoneBox: '#d2d3d0', frame: '#8f9698' }, 'marine-terrace': { frame: '#5a5e60', louvre: '#a3a6a7', clad: '#8f9192', roof: '#3d4143', rim: '#4a4e50', kerb: '#7d7f80' },
};
