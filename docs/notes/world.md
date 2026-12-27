# The world around the trains: js/world

## Files
| file | what it does |
|---|---|
| `island.js` | `makeIsland`: ground, sea, streets, buildings, trees. Decides which 1 km squares to build and uploads them a little each frame |
| `worker.js` | up to three workers: read `data/island`, make the 15 m height grid, paint the ground maps, build roads, buildings and trees |
| `landmat.js` | shaders for ground, sea, roads, bridges, buildings, trees, lamps and landmarks |
| `landmarks.js`, `landmarkshapes.js` | well-known buildings drawn by hand, their outlines, and `replaced()`, which leaves out the mapped blocks they stand in for |
| `trees.js` | `Woods`: leaf cards to 132 m, rounded crowns to about 500 m, simple ones to 2 km; street lamps |
| `trackplan.js` | turns `network.json` into sampled tracks: bore, box, cutting, at grade or deck, and where the stations take over |
| `piers.js` | where the viaduct piers stand, and `inTheWay()`, the test that none is in a hall, stair, walk or bridge |
| `cuttings.js` | the rail levels in the cutting at Bishan, and which land stays high over a track |
| `tracks.js`, `strip.js`, `trackmat.js` | `makeTracks`: builds the sections in 200 m pieces, the swept-strip builder, the shader |
| `halls.mjs`, `halls.js` | the script that lists the street-level halls and their covered walks, and the list it writes |
| `street.js` | in the worker: paints one 125 m street cell and builds its kerbs, signs, shelters, railings, hedges and parked cars |
| `streetview.js` | on the page: `Street` keeps up to 16 cells (9 at a time are close) in texture arrays; `Life` drives cars and buses |
| `streetlight.js` | `lampAt(P, N)`, street light at night for any shader |
| `malls.js` | which buildings are the malls that exits open into, and where their names hang; written by `node tools/malls.mjs`. `worker.js` gives them face 17 |
| `const.js`, `shared.js` | map extent, height lookup, the "is there a road here" test the piers use |

## Island calls
- `height(x, z)`: the drawn ground, from the same 15 m triangles the picture uses.
- Around 48 stations with a hall on the street the ground has a finer 1 m grid (`usePatches` in `const.js`), used by the picture and by `height()`.
- `sees(ax, ay, az, bx, by, bz)`: true when no building stands on the straight line. About 0.03 ms. Uses outlines, undersides and tops in squares that are built. Elsewhere it uses the plain far boxes, which leave out buildings under 28 m and the landmarks. Trees, terrain, viaducts and our own stations are not counted.
- `aim(x, z)`: say where the eye is about to go and those squares are built first. It lasts 12 s. Without it nothing starts until the eye is near.
- `setHoles([{x, z, yaw, w, d}])`: cuts the street and ground, up to 40 nearest within about 420 m.
- `near(slug, spot, ms)`: a promise that resolves when the squares and street cells round an exit stand, or after `ms` (7 s). Takes 1 to 2 s from a fresh page. `tools/sheet.mjs` waits for it.
- `ready()`: true when nothing is waiting. `stats`: worst update time and the last build times.

## Halls on the street
The land is level with the station's street level under each hall, at least 3 cm under the floor, and returns to the land around over 12 m. It also stays under the covered walks to the exits. An exit close to the hall keeps its mapped level, so the slope there is steeper.
`halls.js` is a list made from the station plans, because planning 187 stations in the worker would take over 10 s. When plans, line files or the network change, run `node js/world/halls.mjs`, then `node js/world/halls.mjs --check`, which plans everything again and fails if any ground is above a floor or an exit is off by more than .35 m.

## Street level
Within 165 m of an exit the ground is drawn from 3,056 cells of 125 m. Each has a 1024 x 1024 picture (asphalt, markings, paving, kind of paving), a mesh, and a 64 x 64 picture of the light at night.

**Source.** OpenStreetMap, from the extract already in `data/raw/osm/msb.osm.pbf`. Nothing was downloaded for this. To rebuild:
```
.venv/bin/python tools/extract_street.py    # about 3 min, writes data/raw/osm/street.pkl
.venv/bin/python tools/build_street.py      # about 1.5 min, writes data/street/s_<i>_<j>.json.gz and index.json
```
One file per square kilometre, 2 MB in all. The keys and their fields are explained where `tools/build_street.py` writes them. Do not run `tools/build_island.py` for this: it deletes `data/island/*.bin`.

**Mapped:** roads, lanes and one-way streets, footpaths, crossings, plazas, car parks, bus stops with name and code, block numbers, covered ways, single trees, fences, street names.

**Worked out or invented:**
- a pavement beside a road where the map has none, and the width of paths without a width tag
- a path from an exit to the nearest footpath when the map leaves the exit on grass (up to 45 m)
- paving between shops, and paver colours, which change by district
- hedges, railings, kerb colours, double yellow lines, bay lines in car parks
- planters, tree pits and lamp posts on squares (a 14 m grid), bins and bicycles by exits
- parked cars, traffic and the timing of the signals
- shop fronts and their signs, street lamps every 32 m, lamps under viaducts, and how strong all lights are
- pale paving round Gardens by the Bay 1 (34 m) and Tanjong Pagar A (26 m), set in `SEEN` in `street.js`. The photos show paving where the map has none; the radius is a guess. Also Beauty World A and Tampines East C (18 m, paving in the photos), Buona Vista D (11 m) and Botanic Gardens B (24 m), both guesses.

**Kept clear.** Posts, trees and planters stay out of a strip 5.6 m wide and 20 m long in front of each exit. A roof post at Harbourfront A still stands at its edge. Changi Airport's two exits open into the terminal, so no racks or bins are placed there.

**Buildings over an exit.** `sill()` in `worker.js` puts the underside at least 6 m above the pavement of the highest exit below it. `halls.mjs --check` tests the built mesh.

**Night.** `lampAt` is zero by day and outside the cells. It lights ground, trees, piers and decks, and the station kit through `js/core/shader.js`.

**Scale.** `tools/geo.py` holds the two numbers that turn degrees into metres (111288.5 and 110575.5, as in js/core/math.js). Every tool takes them from there. Six tools had their own, wrong copy, which put streets, stops and doors up to 22 m off at Tuas Link and 18 m at Expo. `node tools/scale_check.mjs` compares roads of data/street with the island at eight stations; the shift is now 0 to 0.2 m.

**Bus stop poles** show the name, the code and the service numbers (js/world/services.js, from `route_ref` in OpenStreetMap).

### Roads and blocks that were wrong until 27 December 2026

- Roads that are not there: aisles inside buildings, roads under construction and roads with an opening date after the map was taken are left out.
- Roads that were missing: joining pieces lost a road when it met one that was already joined. 1,074 km became 1,197 km, and no mapped road above ground is missing near the stations.
- Flyovers: 1,001 bridge ways checked, no step where one starts and no end in the air.
- Flats that are not there: OpenStreetMap draws new estates as finished while they are building sites. `tools/hdb.py` compares with HDB's register and leaves out 199 blocks, for example beside Bukit Panjang. The register is as old as our copy of it, so a block finished since then is missing.

## Piers
One every 25 to 34 m, moved up to 10 m to keep out of a road. Where one would stand in a station hall, stair, exit walk or bridge, that whole stretch is planned again: piers slide, spans widen to 45 m at most, then a column stands to one side of the track, then two legs with a beam across (none is needed today). `halls.js` holds the outlines (`KEEP`) at every height from the street up. `halls.mjs --check` fails if a pier is within .55 m of one; `--check --before` also counts what it would be without the outlines, and `WHERE=1` names them. The plans do not list what a line file draws in its own extras, so after big changes compare with the floors that are built as well.

## Room for the train
`node tools/clearance.mjs` moves a train along every track, both ways, one metre at a time, and tests it against the triangles that are drawn. Each car stands on its two bogies, so its middle swings in and its ends swing out in a curve, and 15 cm is added all round. The outlines come from the train models. It covers viaducts, tunnels, piers, stations, buildings, roads and bridges, street furniture, trees, lamps, parked cars, landmarks, the land, and a train on the next track. `--only look` lists what nothing touches but would look wrong: columns that rise between two tracks, decks that hang over 50 m, rails that stop with no buffer, lines that cross at one height. Exit code 1 means a hit. A whole run takes about 25 minutes of processor time, so split it: `NS --from 0 --to 16`, `--at slug`, `--only stations`.

Not counted: a track's own rails, third rail, running strips and ballast; rails at the same level at a junction; a train on the other track within 200 m of a junction; platform edges and doors, which are meant to be 4 to 5 cm from the train.

What keeps the way free:
- `piers.js` tests columns, heads and beams against every other track (`onRails`), and adds a pier where a deck would hang over 45 m.
- `gauge.js` cuts our own walls, decks and tunnel linings back where another track runs close.
- `apart()` in `cuttings.js` moves the two tracks of a line away from each other where the map has them closer than their tunnels or trains need, by up to 3 m each. `level()` brings the LRT loops to one height where they meet. Both change the network in memory only. **Both are guesses about places the map gives wrongly, not measured positions.**
- `room()` in `js/station/base.js` sets a platform edge back beside a curve. `plan.js` keeps concourse ceilings under the rails. In `shells.js` the roofs of Chinese Garden, Dover, Tanah Merah and Expo are higher or wider than before, and halls above platforms (Tuas Link) place their columns off the tracks.
- `worker.js`: no street lamp stands where a railway runs lower than 11.6 m above its foot (185 went through a deck). A road bridge over a railway on the ground rises to 4.3 m clear, and a street over a shallow tunnel lies on its roof. Buildings are cut back also when only their roof fittings would reach the rails.
- `trackplan.js`: the ground is opened where the land beside the rails is higher than between them, also along the platforms at Bishan. Rails that run on past the last platform on the map end at a buffer.
- Where two tracks part, the second one is drawn from 30 cm apart (it was 1 m), one step early, so both decks and walls meet. `level()` in `tracks.js` cuts kerbs and walkways out of the zone of the sleepers: they used to lie across the rails like planks. They were below the outline of a train, so the tool did not list them; the rides showed them.
- The 5 m posts every 240 m on viaduct edges are gone. They had no source, and from the cab they looked like pillars between the tracks.
- `settle()` in `worker.js`: about 40 large mapped blocks have a height for their underside and nothing below it, so they hung in the air (west of Paya Lebar for example). Those between 4 and 60 m up now stand on the ground. **A guess for each of them.**
- `js/station/build.js` draws stones, sleepers and the third rail beside open platforms, and a wall under the platform edge. Before, the rails lay on a bare slab with a gap you could see through.

Before this work: 1,376 places inside the outline (444 in stations, 185 street lamps, the rest mostly our own tunnels and decks) and 53 looks. After: none, on every line, both ways.

Pictures: `docs/notes/clearance-before-after.jpg`. A test page with a free camera must tell the world that it is underground (`eye.under`), and must not change `app.ground` while tracks are built, or tunnels look missing or blocked that are not.

## The building material
Malls (`F.mall`, 17) have their own material and draw call: `buildingMaterial(true)` in `landmat.js`. The worker puts their triangles at the end of the list, from `bld.mall` on. With the mall front inside the common shader every building paid for it, also where no mall was in sight: the fastest frames took 12 to 17 ms instead of 5 to 9. Taking out the shops, houses, factories, car parks and green walls as well gave no clear gain, so they stay. **Measure the frame time before adding another front to the common shader.**

## Cuttings
OpenStreetMap tags the open track at Bishan as a cutting, and as tunnel under Bishan Street 14 and Bishan Street 11. `data/network.json` has the rails there almost level with the street, so `sink()` lowers them when the island loads: 4.6 m under the land at the south tunnel mouth, and 7.5 m above sea level under Bishan Street 14. Those levels are estimates. In the four places on the North South Line where the open track dips under a road (Bukit Batok, Kranji twice, Bishan) the land is no longer flattened to the rail, and lies 5.9 m over it where the map has a tunnel. That raises Bishan Street 14 by about 3.4 m and the land at Kranji by 2 to 4 m, a guess. The 20 m gap between the two Kranji tunnels is left out.

## Open track that the map calls tunnel
`makeTracks` changes the fourth value of a track point from 0 to 3 (`tracks.OPEN`) where our model has no roof over it: portal ramps and the platforms at Bishan. It does this in the loaded network, not in the file. So 0 always means closed tunnel, 1 at grade, 2 viaduct, 3 open but mapped as tunnel.

## The joint with the stations
Our track stops at half the platform length plus 6 m. The tunnel box there has its floor at -0.36 m and roof at 4.55 m (5.0 m on the NEL) from the rail, and walls 2.78 m out. A frame round the opening hides the edge between the box and the station's trackway.

## Real
Coast, water, parks, roads and their widths, building outlines (OpenStreetMap). Heights are from map tags, storeys or HDB's table where they exist. Track positions, levels and the split between tunnel, ground and viaduct come from `network.json`. Landmark outlines are mapped. So are the stadium shell's width every 3.5 m of height, and the tops of the Marina Bay Sands towers, SkyPark, Jewel, Esplanade and Supertrees.

## Guessed
- Tracks: which parallel tracks share a deck (7.7 m apart or less), where noise barriers stand, walkway, cable and lamp layout, 45 m overruns and buffer stops at line ends. Crossovers are not drawn.
- Buildings: facades, colours, signs, roof boxes, lit windows. Heights marked `estimate` in the data. Shops on the ground floor.
- Ground: height is radar data with 2 to 4 m of error. It is pulled to the mapped level at every exit (flat for 24 m, blended by 70 m) and to the rail where the line runs at grade, and kept at least 4.8 m below viaducts.
- Paving: town blocks count as paved where buildings cover more than about a quarter of the land nearby. Within about 165 m of an exit the street cells replace this, see Street level.
- Bridges: heights over what they cross. Trees and lamps: positions, except that woods and parks are mapped.
- Landmarks: the curves between mapped outlines; the heights of the two garden domes (38 and 58 m) and the ArtScience Museum's tallest finger (60 m), which are recalled figures and not checked against a source; its other fingers, in mapped order; the seats, pitch and shut roof of the National Stadium; Expo halls (13 m walls, 19.5 m crown); Flyer legs and cables.

## Buildings and stations
Mapped buildings of kind `station` near our stations are left out. Others are cut back from tracks, platforms and exits. Where an exit sits in the foot of a building of 10 m or more, only the lowest 6 m steps back and the floors above stay. No exit is inside a building at street level, and at all 630 exits the ground matches `network.json` within 0.35 m.

## Checked, and not checked
- Checked over the 229 squares that hold or touch an exit: 0 exits inside a building at street level, 0 track pieces under one. 11 of 17,921 mapped viaduct points still have less than 3 m under the rail.
- Not settled: whether every frame stays free of hitches over 10 ms while moving. In two rides of 700 m and 500 m on 2026-12-24, 5 and 2 frames took over 10 ms, most of them in the first second; `tracks.js` took up to 6.9 ms. An earlier run of the first ride had 13, with one island update of 15.7 ms. `island.stats.worst` and `tracks.stats.worst` hold the longest so far.
- The far viaduct model was never hidden behind the near one (a flag of 1 where the shader wants 255). Fixed in `tracks.js`.
