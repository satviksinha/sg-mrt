// What each exit is when it is not simply an entrance on the pavement. Two sources, the first one wins:
//   HAND, written here from photos and research;  AUDIT in exit-audit.js, written by tools/apply_audit.mjs from data/audit/*.json.
// An entry: { kind, level, name, doors, ... }
//   kind   mall | interchange | building: a door into a building, with the first 15 to 22 m of it built. bridge: a covered bridge with stairs to the ground,
//          underpass, hall, street, lift: see docs/notes/stations.md, "Exit kinds"
//   level  B4 .. B1, L1, L2, L3: the floor where people leave the station        name  what stands over the doors
//   doors  [[x, z, degrees], ...]: the middle of the opening in the page's metres and the way in (0 east, 90 south), best first
//   also   a second way that leaves from the same passage, an entry of its own ({ kind, name, doors })
//   spot   [x, z]: where the door on the street really is, when the point in the LTA file lies elsewhere        shut  true: closed at present, behind a shutter
//   into   the building as OpenStreetMap names it, when that differs from the name over the doors        add  [x, z]: a new exit that no file has. twin: true with it, and a code: a second end of an exit that is there already
//   gone   true: no such exit today        platform  true: opens from the platform itself, with its own gates
import { AUDIT } from './exit-audit.js'; import { PLACES } from './places.js';
export const HAND = {
  // L1 mall and bus doors remain. L2 free mezzanine connects both sides (SBS Transit Level 2 lease plan); positions are fitted to mapped building outline.
  sengkang: {
    'A-2': { code: 'A', twin: true, add: [8414.47, -4403.46], kind: 'mall', level: 'L2', mezz: 'SK', name: 'Compass One (Level 2)', route: [[8418.24, -4402.15]], doors: [[8414.47, -4403.46, -161]], width: 5 },
    'B-2': { code: 'B', twin: true, add: [8444.48, -4397.84], kind: 'building', level: 'L2', mezz: 'SK', name: 'Compass Heights (Level 2)', route: [[8439.75, -4399.48]], doors: [[8444.48, -4397.84, 19]], width: 5 },
    D: { kind: 'bridge', level: 'L2', mezz: 'SK', also: { way: [], lift: true } },
    B: { doors: [[8440.17, -4389.24, 19]] } // half a metre further into the interchange than the audit has it, so that the name board over the door is clear of the wall
  },
  chinatown: { G: { kind: 'mall', level: 'B1', name: 'Chinatown Point', size: [12, 22], route: [[2793.5, 7477.2], [2785, 7472.3], [2768, 7463.3]], doors: [[2770, 7460, -58]] } }, // 4 m from the mapped doors, so that it clears the public walk to the North East Line
  'buona-vista': { B: { spot: [-3187, 4967.3] } }, // across North Buona Vista Road, at the foot of the mapped stairs (way 188868703); its facts name the southbound side of the road, C the northbound one
  // C joins the public underpass between Plaza Singapura and Istana Park; only that has stairs to the pavement, one at each end (OpenStreetMap ways 46521261 and 474743186)
  'dhoby-ghaut': { B: { spot: [2861.5, 5880.2] }, F: { spot: [2872.5, 5833] }, G: { kind: 'lift', level: 'L1', add: [2884, 5789] }, C: { spot: [2754, 5769.9] }, 'C-2': { code: 'C', twin: true, add: [2721.2, 5825.5, 8.84] } },
  // the sign at the door hangs facing Fusionopolis One: straight on for C, B and D to the left, A to the right; two escalators rise behind the door (film)
  'one-north': { C: { up: 5.4 } },
  'potong-pasir': { A: { spot: [5471.7, 2132.9] }, B: { spot: [5511.5, 2318.8] }, C: { spot: [5447.5, 2308.7] } }, // the heads of the flights, which run along the road inside the mapped entrance houses (films and photographs)
  siglap: { 1: { spot: [12128.2, 4748.8] } }, // the head of the escalators: they start 9 m north of the way through the house, which the map has as a path (films)
  // Kent Ridge, from OpenStreetMap, two photos of exit A and the walk as a daily passenger described it (docs/notes/exits.md, "Kent Ridge"). Out of the gates, right: C, the food shops of the
  // Medical Centre. Straight on: A, level into an open forecourt; there left up the steps to the hospital, right to the underpass below Lower Kent Ridge Road, and before it left up the slope
  // to the bus stop. The far end of the underpass has a slope of its own to the other bus stop. The [x, z, height, ground] of the ways: our ground, metres above sea level
  'kent-ridge': { A: { kind: 'court', route: [[-3938.8, 6430], [-3938.5, 6425.6], [-3937.5, 6402.7]], court: { at: [-3939.3, 6397.7], deg: -23.3, ground: 23.7, floor: [[-9, -6.2, 29.6, 4.2]], roof: [-10.5, -7.4, 30.6, 5.4],
      walls: [[-9, 4.2, -2.55, 4.2], [2.2, 6.52, 3.32, 4.2], [3.32, 4.2, 29.6, 4.2], [29.6, 4.2, 29.6, 2.2], [29.6, -2.2, 29.6, -6.2], [29.6, -6.2, 27.95, -6.2], [24.25, -6.2, -9, -6.2], [-9, -6.2, -9, -5.4], [-9, -.6, -9, 4.2]],
      posts: [[-6, 1.6, .9], [2, -3.4, -.9], [10, 1.6, .9], [18, -3.4, -.9], [25, 2.9, .9]], boards: [[1.2, -2.2, 26, [['left', 'National University Hospital'], ['right', 'Bus stops']], 4], [20.5, -1.2, 90, [['left', 'Bus stop, NUS'], ['ahead', 'Underpass to opposite bus stop']], 4.4]],
      ways: [{ kind: 'steps', w: 4.8, pts: [[-3948.75, 6398.5], [-3952.7, 6400.2, 22.09, 23.7], [-3954.6, 6401, 22.09, 23.7], [-3958.6, 6402.7, 23.72, 23.7]], sign: true }, { kind: 'slope', w: 3.6, pts: [[-3917.65, 6381.7, , 23.6], [-3939, 6344.3, 22.86, 22.86]], sign: true },
        { kind: 'tunnel', w: 4.4, pts: [[-3912.1, 6386], [-3869.9, 6363.2, , 24.2], [-3882.9, 6346.6, , 23.5]] }, { kind: 'slope', w: 4, pts: [[-3882.9, 6346.6, , 23.5], [-3904.3, 6318, 22.85, 22.8]], sign: true }] } },
    B: { kind: 'street', rise: { pts: [[-3931, 6506], [-3923.5, 6508]], top: [-3906.5, 6526.3], y: 25 } },
    C: { kind: 'mall', level: 'B1', name: 'NUH Medical Centre', food: true, size: [12, 22], route: [[-3931, 6433]], doors: [[-3926.2, 6433, 0]] }, D: { kind: 'building', level: 'B1', name: 'NUH Medical Centre', size: [10, 15], route: [[-3931, 6497]], doors: [[-3926.2, 6497, 0]] },
    E: { kind: 'mall', level: 'B1', name: 'Geneo', size: [10, 15], add: [-3855.1, 6587.3, 36], on: 'B', join: 'exit-B', route: [[-3864.9, 6570.4]], doors: [[-3860.2, 6578.5, 60]] } },
  // the street lies a floor lower on this side: a level walk, then stairs, an escalator and a lift down (33 steps on OpenStreetMap; our ground falls 2.8 m here, so ours has fewer)
  'bukit-batok': { D: { kind: 'street', steps: true, also: { way: [], lift: true } } },
  // the hall with the gates is on Level 2 (docs/notes/exits.md, "Jurong East"). A goes down into the hall under the red frame, B to Jurong Gateway Road
  'jurong-east': { A: { kind: 'lift', level: 'L2' }, B: { kind: 'bridge', level: 'L2', also: [{ way: [[-8599.9, 2152.7], [-8588.8, 2165.4], [-8569.3, 2196], [-8661.4, 2235], [-8682.4, 2244], [-8730.5, 2211], [-8745.8, 2225]], down: 10.9 }, { way: [[-8569.3, 2196], [-8532.7, 2253.3], [-8521.3, 2247.7], [-8507.7, 2253.1], [-8487.9, 2274.9]], down: 10.3 }, { way: [[-8730.5, 2211], [-8737.8, 2202.2]], down: 9.9 }, { way: [[-8682.4, 2244], [-8684, 2250.2], [-8680, 2251.4]], down: 10.3 }] }, C: { kind: 'mall', level: 'L2', name: 'JEM' }, D: { kind: 'mall', level: 'L2', name: 'Westgate' } },
  // the bridge of exit A goes on into the mall at its third floor (Wikipedia, Clementi Mall), besides its stairs to the kerb
  clementi: { A: { kind: 'bridge', level: 'L2', also: { kind: 'mall', level: 'L2', name: 'The Clementi Mall', doors: [[-6131.4, 4066.1, 156]] } }, B: { also: { way: [[-6050.9, 4041.4], [-6062.6, 4015.5], [-6077.9, 4006.1], [-6079, 3979.6], [-6105.7, 3934.7]], down: 15.5 } } }, // B: the covered footbridge goes on over Commonwealth Avenue West (way 1099779164)
  // E has its own gates on the northern platform side and opens into the basement (photo ref/exits, landtransportguru.net)
  bishan: { E: { kind: 'mall', level: 'B1', name: 'Junction 8', platform: true, line: 'NS', gates: 4 } },
  serangoon: { G: { kind: 'mall', level: 'B2', name: 'nex' }, H: { kind: 'mall', level: 'B2', name: 'nex', below: -15.8, doors: [[5949, 246, -139]] } }, // both come out on the same floor of the mall
  // four rows of glass doors onto a covered pavement (photos ref/audit/punggol--exit-A, B, C); Waterway Point is across the drop-off road. Places from OpenStreetMap
  punggol: { A: { kind: 'hall', level: 'L1', spot: [9208, -5940] }, B: { kind: 'hall', level: 'L1', spot: [9241, -5923] }, C: { kind: 'hall', level: 'L1', spot: [9168, -5791] }, D: { kind: 'hall', level: 'L1', spot: [9134, -5807] } },
  orchard: { 3: { kind: 'mall', level: 'B1', name: 'Wisma Atria' }, 4: { kind: 'mall', level: 'B1', name: 'ION Orchard' }, 5: { kind: 'mall', level: 'B2', name: 'ION Orchard' }, 6: { kind: 'mall', level: 'B1', name: 'ION Orchard' }, 8: { kind: 'mall', level: 'B1', name: 'ION Orchard' }, 9: { kind: 'mall', level: 'B1', name: 'ION Orchard' } },
  // H is only planned (landtransportguru.net); C has stairs to the street and a second pair of escalators into the mall
  bugis: { C: { kind: 'street', also: { kind: 'mall', level: 'B1', name: 'Bugis Junction' } }, E: { kind: 'mall', level: 'B2', name: 'Duo Galleria', size: [10, 12] } /* really on B1, but the walk there from the upper floor would be 150 m */, F: { kind: 'mall', level: 'B2', name: 'Duo Galleria', doors: [[4169.3, 5800.9, -139]] }, G: { kind: 'mall', level: 'B1', name: 'Guoco Midtown', into: 'Guoco Midtown II' }, H: { gone: true } },
  // the far side of the overhead bridge beside exit A, with escalators and stairs, as mapped in OpenStreetMap. up, down: where the stairs at each end come from and go to
  'king-albert-park': { A: { spot: [-4080, 1830] }, B: { kind: 'bridge', level: 'L2', from: 'A', way: [[-4066.7, 1821.8], [-4022.8, 1764.2], [-4021.4, 1760.5]], up: [-4076.2, 1818.5], down: [-4001.7, 1767.5] } },
  'sixth-avenue': { A: { spot: [-2567, 2350] }, B: { kind: 'bridge', level: 'L2', from: 'A', way: [[-2548.5, 2349], [-2519.7, 2268]], up: [-2563.6, 2343.7], down: [-2544.4, 2259.8] } },
  'tan-kah-kee': { A: { spot: [-1326, 2940] }, B: { kind: 'bridge', level: 'L2', from: 'A', way: [[-1321.9, 2936.6], [-1320.8, 2911.6], [-1293.3, 2869.7]], up: [-1321.7, 2946], down: [-1314.1, 2853.8] } },
  // names that OpenStreetMap spells differently
  bencoolen: { C: { kind: 'building', level: 'B1', name: 'Singapore Management University', into: 'School of Computing and Information Systems 1' } },
  'tanjong-pagar': { D: { spot: [3012.5, 8414.5] }, G: { also: { kind: 'mall', level: 'B1', name: 'Guoco Tower', join: 'exit-G', width: 4, route: [[2947.7, 8326.6], [2919.2, 8329.2]], doors: [[2918.1, 8319, -96]] } }, /* a second way in, way 640764357 */ K: { kind: 'building', level: 'B1', name: 'Frasers Tower', into: 'Fraser Tower', join: 'exit-G', route: [[3015.6, 8255], [3010, 8232], [3064, 8140.5]], doors: [[3068.2, 8134.5, -59]] }, I: { gone: true } },
  // A and G at the mapped points; F on the side of Beach Road, as on the official station map
  esplanade: { A: { spot: [4086.6, 6498.2] }, F: { spot: [3922, 6424] }, G: { kind: 'mall', level: 'B1', name: 'Raffles City Shopping Centre', free: true, doors: [[3884, 6443, -148]] } },
  expo: { A: { spot: [15797, 1854] }, B: { spot: [15825, 1886] }, E: { kind: 'underpass', level: 'B1', spot: [15813, 1962] }, G: { kind: 'building', level: 'B1', name: 'ESR BizPark @ Changi', into: 'UE Bizhub East' } },
  'ang-mo-kio': { C: { kind: 'mall', level: 'B1', name: 'AMK Hub', into: 'Ang Mo Kio Hub' } },
  somerset: { C: { kind: 'mall', level: 'B1', name: 'orchardgateway', into: 'Orchard Gateway' }, D: { kind: 'mall', level: 'B1', name: 'orchardgateway', into: 'Orchard Gateway' } },
  // G at the mapped top of its stairs, J at the mapped mouth of the underpass on the east side; both sides agree with the official station map (data/audit/maps.json). L and M stay at the mapped doors
  'raffles-place': { D: { kind: 'mall', level: 'B1', name: 'Republic Plaza', doors: [[3498, 7577, -175], [3505, 7574, -175], [3511.5, 7569.8, -175]] }, G: { spot: [3492.1, 7407.6] }, J: { kind: 'building', level: 'B1', name: 'One Raffles Quay', free: true, doors: [[3556.2, 7671.5, 3]] }, L: { kind: 'mall', level: 'B1', name: 'One Raffles Place', doors: [[3501.8, 7481, -175]] }, M: { kind: 'mall', level: 'B1', name: 'CIMB Plaza' } },
  // VivoCity has no outline in the map data. E: a wide opening straight ahead of the gates (photos ref/audit/harbourfront--exit-E, official station map)
  harbourfront: { C: { spot: [294.2, 9596.4] }, E: { kind: 'mall', level: 'B2', name: 'VivoCity', free: true, width: 9, size: [16, 18], doors: [[194, 9634.6, 86.3]] } },
  'punggol-coast': { 2: { kind: 'building', level: 'B1', name: 'Punggol Digital District', free: true } },
  // shut since 24 October 2026 for the works next door
  bayfront: { E: { shut: true } },
  'paya-lebar': { B: { kind: 'mall', level: 'B1', name: 'Paya Lebar Square' } }, // Basement 1: the boards at the Circle Line gates send one straight on to it, along the underground passage
  // the mall is west of the point, so only the doors in its east wall
  // steps and a lift up to the bridge over Kim Seng Road into the second floor (landtransportguru.net, OpenStreetMap)
  'great-world': { 3: { also: { kind: 'mall', level: 'L2', name: 'Great World', foot: [1429.8, 6434.3], over: [[1436.4, 6445.3], [1401.6, 6461.8]], doors: [[1399.9, 6462.6, 155]] } }, 6: { kind: 'mall', level: 'B2', name: 'Great World', doors: [[1451.3, 6514.6, 168]] } },
  // new exits. The places are read from the outlines of the buildings, the exact doors were not found
  // Yishun C: a terrace level with the hall to the left of the steps, and a ramp that goes away along its front and comes back on it (film, December 2026). Lengths are guesses at 1 in 12
  yishun: { C: { also: { terrace: { s: 38.7, t: [-8.9, -6.7], w: 1.6, foot: 43.5, end: 1.6 } } }, E: { kind: 'mall', level: 'B2', below: -5.9, name: 'Northpoint City', doors: [[1754.6, -8543.4, 2]] } }, // straight east under the road (ways 188857348, 707603715)
  dover: { A: { also: { kind: 'building', level: 'L2', name: 'Singapore Polytechnic', way: [[-4622.3, 4527.4]], doors: [[-4632.6, 4537, 137]] } } }, // the bridge goes on level into the polytechnic (corridor 104661299)
  // Joo Koon B: the way on the left of the steps is nearly level and runs past the stairs to bicycles (film and photo). It does not climb to the landing
  'joo-koon': { B: { also: { beside: { off: 3.5, w: 1.8, long: 12, bikes: 6 } } }, C: { kind: 'mall', level: 'L2', name: 'FairPrice Hub', add: [-15686.7, 2733.1], join: 'exit-A', width: 3.4, route: [[-15686.5, 2721.6]], doors: [[-15686.7, 2733.1, 90]] } }, // the bridge with the stairs A and B runs on into the mall (ways 660546880, 1579137880)
  'gul-circle': { 'A-2': { code: 'A', twin: true, add: [-17695, 3629.6] } }, // two stairs from one head, one each way along the road (ways 812631306, 812631310)
  // from the mezzanine between the lines to Lot One, with a covered slope beside the LRT platforms down to the street (OpenStreetMap way 1523243725)
  'choa-chu-kang': { E: { kind: 'mall', level: 'L2', name: "Lot One Shoppers' Mall", mezz: 'BP', route: [[-8370.2, -3632.1]], doors: [[-8360.5, -3632.6, -3]], also: { ramp: [[-8361.7, -3629.4], [-8359.5, -3586.1]], width: 2.4 /* 7 m east of the mapped line, since our light rail hall is wider than the real one */ } } },
  // up the escalators of the hall at each end, into the basement of the terminal
  'changi-airport': { A: { kind: 'building', level: 'B2', name: 'Terminal 2', mezz: 'CG', width: 9, doors: [[18889.6, -522.6, 23]] }, B: { kind: 'building', level: 'B2', name: 'Terminal 3', mezz: 'CG', width: 9, doors: [[18663, -618.2, -157]] } },
  // LRT exits C and D leave from the landing under the tracks, through gates of their own: both into Hillion Mall, C also over the mapped bridge towards exit A2 (landtransportguru.net, OpenStreetMap)
  'bukit-panjang': { C: { kind: 'mall', level: 'L2', name: 'Hillion Mall', mezz: 'BP', route: [[-6320.5, -2867.5], [-6336.2, -2865.5]], doors: [[-6336.6, -2867.5, -104]], also: { way: [[-6358.6, -2854.7], [-6386.7, -2844.1], [-6396.1, -2871.1]], down: 12.5 } }, D: { kind: 'mall', level: 'L2', name: 'Hillion Mall', mezz: 'BP', route: [[-6320.5, -2867.5], [-6301.4, -2873.7]], doors: [[-6302.1, -2876.7, -105]] }, A1: { spot: [-6430.9, -2958.3] }, A2: { spot: [-6417.6, -2930.2] }, B: { kind: 'street', spot: [-6492.1, -2925.8], rise: { pts: [[-6470.6, -2959.6]], top: [-6495.2, -2946.3], y: 5.8, land: 10.5, w: 6.2 } }, 'DTL-C': { kind: 'street', add: [-6462.7, -3110.2], rise: { from: 'exit-A2', w: 5, set: ['E', 'E'], pts: [[-6445.6, -2977.6], [-6442.7, -3110.1], [-6463.7, -3110.2], [-6464.2, -3105.1]], top: [-6450.2, -3105.0], y: 6.8, land: 9.5 } }, 'DTL-D': { kind: 'mall', level: 'B2', name: 'Hillion Mall', add: [-6383.1, -2930], join: 'exit-A2', route: [[-6434.1, -2954.3], [-6418.7, -2962.6], [-6402.3, -2932.2]], doors: [[-6384.9, -2938.2, -19]] } }, // the walks from films (docs/notes/stations.md, "Bukit Panjang, Downtown Line"). C opened 9 February 2018 across Bukit Panjang Road: its house is mapped ("Bukit Panjang DT1 Exit C"), and the way to it is an arm of the mapped outline of the station
  // gates of its own on the landing half way up, and the mapped bridge into the second floor (photo ref/sam-kee/lrt-exit.jpg)
  'sam-kee': { D: { kind: 'building', level: 'L2', name: 'One Punggol', mezz: 'PG', width: 6, closed: true, add: [9488, -6346.9], route: [[9465.1, -6353.6], [9475.7, -6353.7]], doors: [[9488, -6346.9, 29]] } },
  'upper-changi': { E: { kind: 'building', level: 'B1', name: 'Singapore University of Technology and Design', into: 'Building 2', add: [15819, 1253] } },
  woodleigh: { E: { kind: 'mall', level: 'B2', name: 'The Woodleigh Mall', add: [5689, 1480] } },
  // 4 stands east of Woodlands Square, at the mapped house and covered way; the point in the LTA file is 38 m north of it. The official station map agrees
  woodlands: { 4: { spot: [-3558.5, -9417.5] } },
  // gates of its own on the platform and a bridge over Canberra Link
  canberra: { E: { kind: 'mall', level: 'L2', name: 'Canberra Plaza', platform: true, line: 'NS', gates: 3 } } };
// The 25 light rail stations over a road in Sengkang and Punggol: a stair and a lift at each end of the bridge (data/audit/SK.json, PG.json; landtransportguru.net)
// where the bridge of such an exit goes on into a building or down to another road (OpenStreetMap footbridges, data/audit)
const ON = { // the covered bridge over Upper Bukit Timah Road, opened in 2025, and the footbridge over Grange Road: both along their line on OpenStreetMap. The lift of the first is a guess
  cashew: { A: { kind: 'building', level: 'L2', name: 'Central Manpower Base', piers: [19.6, 34, 44.4], /* none in the lanes */ foot: [-6164.2, -1949.7], over: [[-6158, -1940.7], [-6195.5, -1916.7], [-6210.2, -1903.3], [-6211.4, -1897.4], [-6211.5, -1785], [-6211.5, -1767]], set: ['E', 'S'], doors: [[-6211.5, -1767, 90]] } }, 'orchard-boulevard': { 1: { level: 'L2', foot: [425, 5338.5], over: [[425.5, 5346.3], [397, 5349.3]], down: [395.5, 5340.9], width: 2.6 } },
  woodlands: { 4: { kind: 'interchange', name: 'Woodlands Bus Interchange', climb: -5.6, doors: [[-3635.2, -9407.7, 160], [-3633.1, -9402.1, 160]] } }, // no letter: from the lower hall up to the berths under the station (landtransportguru.net); where the escalators stand is a guess
  'cheng-lim': { B: { kind: 'building', level: 'L2', name: 'Sengkang General Hospital', way: [[8236, -4864.5], [8235.1, -4861], [8218.3, -4866]], doors: [[8215.3, -4855.8, 107]] } }, thanggam: { A: { way: [[6199.2, -5013.9], /* round the lift */ [6181.5, -5008.9]], down: 16.3 } },
  tongkang: { A: { kind: 'building', level: 'L2', name: 'Sengkang Depot', shut: true, notice: 'Staff only', way: [[7339.6, -4102.4]], doors: [[7336.2, -4097, 122]] } }, oasis: { A: { kind: 'mall', level: 'L2', name: 'Oasis Terraces', way: [[10349.8, -5570.4], [10366.9, -5571.2], [10371.4, -5576.4], [10391.1, -5603.6]], doors: [[10393.2, -5606.5, -55]] } },
  samudera: { A: { kind: 'mall', level: 'L2', name: 'Northshore Plaza I', way: [[9146, -7069.3], [9140.4, -7078.6]], doors: [[9142.5, -7080.9, -49]] } } };
const LIFTS = new Set('compassvale rumbia bakau kangkar ranggung cheng-lim farmway kupang thanggam layar tongkang renjong cove meridian coral-edge riviera kadaloor oasis damai teck-lee punggol-point samudera nibong sumang soo-teck'.split(' '));
export const kindsOf = slug => { const a = AUDIT[slug] || {}, h = { ...(LIFTS.has(slug) && { A: { also: { way: [], lift: true } }, B: { also: { way: [], lift: true } } }), ...HAND[slug] }, on = ON[slug] || {}, p = PLACES[slug] || {}, o = {}; for (const c of new Set([...Object.keys(a), ...Object.keys(h), ...Object.keys(p), ...Object.keys(on)])) { const q = o[c] = { code: c, ...a[c], ...(p[c] && { spot: p[c].spot }), ...h[c], ...(on[c] && { more: on[c] }) }; if (q.also && !Array.isArray(q.also) && !q.also.doors && q.alsoDoors) q.also = { ...q.also, doors: q.alsoDoors }; } return o; };
/** the exits of data/network.json as they are today, for maps and lists: without the ones that are gone, with the new ones, at their corrected places */
export function exitsNow(slug, L = []) { const K = kindsOf(slug), n = {}, o = L.flatMap(e => { const i = n[e.code] = (n[e.code] || 0)+1, k = K[i > 1 ? e.code+'-'+i : e.code], p = k?.spot || (k?.from && k.way?.at(-1)); return k?.gone ? [] : [p ? { ...e, x: p[0], z: p[1] } : e]; }); for (const k of Object.values(K)) if (k.add && (k.twin || !o.some(e => e.code == k.code))) o.push({ code: k.code, x: k.add[0], z: k.add[1] }); return o; }
export const DOORS = new Set(['mall', 'interchange', 'building']); // kinds that need a door in a building
export const isDoor = K => !!K && DOORS.has(K.kind) && !!K.doors?.length;
