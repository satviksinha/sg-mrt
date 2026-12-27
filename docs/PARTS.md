# How the parts fit together
Every part is `fn(k, spec)`. The station planner produces the numbers, the parts only draw. Keep these names.

## js/parts/stock.js  (train agent, FIRST thing to write; others import it)
`STOCK = { C151B: { name, lines:['NS','EW'], cars:6, carLen:23, width:3.2, height:3.7, floorH:1.1, doorsPerSide:4, doorW:1.45, doorPitch:[offsets from car centre], livery..., years } ... }`
`LINE_STOCK = { NS:[ids...], EW:[...], ... }` types running in Dec 2026, most common first.
`doorOffsets(line)` -> metres from the train's centre of every door on one side; platform doors and floor arrows use it. `trainLength(line)`.

## js/parts/trains.js  (train agent)
`makeTrain(typeId, { line, dest, detail: 'near'|'far' })` -> { cars:[ { object, length, offset } ], length, doors(side, 0..1), setDest(text), setLight(0..1 how lit the surroundings are, inside), zone uniforms, dispose() }.
Each car object: origin at the car's centre on top of the rail, +x forwards, floor at floorH. The app poses every car on the track each frame.
'near' has the full interior (seats, poles, line map, door leds, driver-less front view on NE/CC/DT/TE). 'far' is one light mesh under 400 triangles a car, instanced by the app through `farCar(typeId)` -> BufferGeometry + material.

## js/parts/gates.js  (fittings agent)
`gateLine(k, { count, wide, dir })` a row of fare gates centred on 0, people pass along +x (paid side) and -x, row runs along z. aisle .55 to .6 m, wide aisle .9 m. Flaps open for `k.mark('gate')` users: export `openGate(root, i)`.
`serviceCentre(k, { w, d })` the Passenger Service Centre: glass booth, counter, screens. Front faces -x.
`ticketMachines(k, { n })` backs onto a wall at z = 0, faces +z. `barrier(k, length)` glass or steel fence between gates and walls.
## js/parts/moves.js  (fittings agent)
`escalator(k, { rise, width: 1, dir: 'up'|'down', pitch: 30 })` starts at 0,0,0 (comb plate at the bottom), climbs towards +x, moving steps and handrail, registers its ramp with carry. returns { run } = horizontal length. `escRun(rise)`.
`stair(k, { rise, width, landing })` same frame, returns { run }. `stairRun(rise)`. Nosing strips, handrails both sides, tactile strip at both ends.
`lift(k, { levels:[y...], w, d, glass, door: '+x'|'-x' })` origin at the lowest floor, shaft centre. `door` may be a list, one side per level. It returns the car's API (`go`, `state`), which js/app/lifts.js uses to carry the visitor.
## js/parts/platform.js  (fittings agent)
`screenDoors(k, { line, length, height })` full-height platform doors along x, platform on the +z side, centred on the train's stopping point, `halfDoors(...)` for the elevated type. returns { open(0..1) }.
`platformEdge(k, { length, doors:false })` yellow line, tactile strip, floor arrows. `seats(k, {n})`, `bin(k)`, `fireCabinet(k)`, `vending(k)`, `infoScreen(k)`.

## js/parts/signs.js  (sign agent)
Everything a passenger reads. All functions take `S = plan` data so each station's words are its own.
`exitSign(k, { exits:[{code,to:[]}], arrow:'left|right|ahead|up|down', w })` hanging, `platformSign(k, { line, letter, toward:[names], arrow })`, `namePanel(k, { station, h })` on platform walls, `lineStrip(k, { line, path, at, toward })` route strip above doors, `networkMap(k)`, `localityMap(k, plan)`, `stationTotem(k, { station })` street pylon, `trainBoard(k, { line, toward })` hanging arrival screen that counts down, `floorArrows`, `adPanel(k, {i})` invented adverts only, no real brands, `stickers`.
## js/parts/exits.js  (exit agent)
`entrance(k, { code, style, rise, station, to, look, stairs, escalators, lift })` the street-level structure above an underground exit: origin at the TOP landing at street level, people arrive from below travelling +x. Covers canopy, glass, steps apron, code sign (from signs.js), totem, bicycle racks, covered walkway stub.
`linkwayStair(k, ...)`, `busStop(k, {name})`, `shelter(k, path)` covered walkway.
`elevatedShell(k, plan, { detail })` the outside of an elevated station: roof family, platform walls, track deck, columns, ground-floor or raised concourse box; `lrtShell(k, plan, { detail })`.
## js/station/plan.js and js/station/build.js  (station agent)
`planStation(slug, network, facts)` -> pure data (no three.js), checked by tools/check_plans.mjs for all stations:
{ slug, name, zh, ta, codes:[{code,line,color}], structure, frame:{x,z,yaw}, ground, look, family,
  levels:[{ id, kind:'street|concourse|transfer|platform', y, h, ring, holes, paid:[rings] }],           // y relative to ground at the station centre
  platforms:[{ id, line, path, letter, level, y, s,t,yaw, length, width, layout, tracks:[{ side:-1|1, t, index, toward:[slugs], doors }] }],
  moves:[{ kind:'escalator|stair|lift', from:[s,y,t], yaw, rise, width, dir, lvl0, lvl1 }],
  gates:[{ level, s, t, yaw, count, wide }], rooms:[{ kind:'psc|tickets|shop|toilet|art', level, s, t, yaw, w, d }],
  columns:[{ level, s, t, r }], exits:[{ code, to, level, path:[[s,t]...], width, move:[...], top:{ s, y, t, yaw }, style }], signs:[{ kind, level, s, y, t, yaw, ...spec }] }
`buildStation(plan, { network, only })` -> { root, kit, plan, dispose }. `buildShell(plan, detail)` just the outside, for the view from above.
Line files js/lines/<line>.js export `overrides[slug] = plan => plan` and `extras[slug] = (k, plan) => {}` for what makes a station itself.
