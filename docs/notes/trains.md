# Trains

Seventeen types, all in service in December 2026. Picture of every one: `trains-sheet.jpg` beside this file.
Look at one: `lab.html?part=trains&type=C151B&line=NS&view=front|face|three|wide|side|inside|end|door|sheet`
plus `&open=0..1 &light=tunnel &weather=night &car=0 &next=Bishan &dest=Woodlands &detail=far`.

## Files (js/parts)

| File | Holds |
| --- | --- |
| stock.js | sizes, cars per train, door positions, which line runs what. Imports nothing |
| train-specs.js | the look of each type: body outline, nose, stripes, lamps, seats |
| train-art.js | the drawn faces, operators' marks, stickers, maps, changing screens |
| train-body.js | builds the meshes of one car |
| train-shader.js | the core shader with a few additions. It stops with a clear error if the core text it patches changes |
| trains.js | the public functions |

## API

`makeTrain(type, { line, dest, next, number, cars, detail })` returns:

- `cars[]`: `object` (pose this), `offset` and `length` (place it at `offset` metres from the train's centre, + is forwards), `x0 x1`, `floors [{ y, ring }]`, `seats [{ x, y, z, yaw, priority | perch }]`, `solids [{ x, z, w, d, y0, y1 }]`, `setLight`
- `length`, `tris`, `stock`, `line`, `zones` (inside uniforms, one per car), `screen`
- `doors(side, 0..1)`: 1 or `'right'` is the right side going forwards, 0 or `'left'` the left. The warning lights and screens follow
- `setDest(text, code)`, `setNext(text, { codes, zh, ta })`
- `setLight(level, open)`, `setInside(level)`, `setFade(0..1)`, `reverse(on)` (swaps head and tail lamps), `dispose()`

`farCar(type)` returns `{ geometry, front, back, material, setLight }`: a middle car and the two ends, for instancing. LRT cars use one geometry for all three.
`probeTrain(stage, train)` takes the inside reflections, once per kind of car. Call it after the train is placed and its matrices are current.
`setNames(network.stations)` gives the screens station codes, Chinese and Tamil names.
From stock.js: `STOCK`, `LINE_STOCK`, `trainLength(line or type)`, `doorOffsets(line or type)`, `carLayout(type, cars)`.

Car coordinates: origin at the car's centre on top of the rail, +x forwards, y up, +z right. Floor at y 1.1. Floors, seats and solids are in these coordinates, already turned for the rear car.

## Light

Each car has two skins. The inside is always its own lit room. The outside takes its light from where the train is:

- `setLight(1, true)`: open air. Sun, sky, shadows and night come from the page.
- `setLight(0.6, false)`: a lit station box. `setLight(0.1, false)`: a tunnel.

Glass follows both: from outside it mirrors the surroundings, from inside it mirrors the lit car. A driver's cab goes dark at night and in tunnels. Far cars share one material per type, so `farCar(type).setLight` changes all of that type at once.

## Lengths, both figures

- 23.8 m is the published NSEWL car, over couplers. It agrees with the R151 end car, 23.83 m. Other end cars are 23.65 m.
- 22.8 m is the length of a middle car and the pitch from car to car. Only this pitch gives the published train lengths: 138.5 m for six cars (138.86 m for R151) and 70.1 m for three.

## What each type rests on

| Type | Line | Cars | Seen in photographs | Guessed |
| --- | --- | --- | --- | --- |
| R151 | NS EW | 6 | face, side, green car inside | which car has which seat colour |
| C151A | NS EW | 6 | face, side, inside | - |
| C151B | NS EW | 6 | face, side, blue and turquoise cars inside | - |
| C151C | NS EW | 6 | face, side, inside, the tip-up bench with yellow guards | which bay has the tip-up bench (one per car here) |
| C751A | NE | 6 | face, side, refurbished inside | - |
| C751C | NE | 6 | side, inside, white pillars and black corners of the nose (in the factory, without its front door) | the front door with its window and logo |
| C851E_NE | NE | 6 | face, side, inside | - |
| C830 | CC | 3 | face, side, inside | - |
| C830C | CC | 3 | face, side, inside | - |
| C851E | CC | 3 | side, yellow and lime cars | the third car's blue seats |
| C951, C951A | DT | 3 | face, side, inside | exact shape of the lamps |
| T251 | TE | 4 | face, side, inside | which car has which seat colour |
| C801A | BP | 1 | face, side, inside | - |
| C801B | BP | 2 | face, side, a maker's drawing of the inside | how often it runs as two cars |
| C810 | SK PG | 1 | face, side, inside | rear face |
| C810A | SK PG | 2 | outside, inside | built as C810 with another number |
| C810D | SK PG | 2 | face, side, inside | rear face |

Retired and left out: C651 and C751B (2024), C151 (September 2025), C801 (October 2025).

Published: car and train lengths, width 3.2 m, height 3.7 m, door width 1.45 m, doors per side.
Measured from photographs: nose shapes, stripe heights, windows, LRT door positions (2.65 m either side of centre on Bukit Panjang, 2.0 m on Sengkang and Punggol).
Guessed: door spacing 5.70 m on four-door cars (a side photo of R151 supports it), 4.56 m on T251, LRT door widths, roof and underfloor boxes, undersides, T251 train length of 92.9 m.

Advertisements are invented. Car numbers are the same on every train of a type; the run number and screens differ.

Photographs are in `ref/trains/<type>`, from Wikimedia Commons, landtransportguru.net and LTA. They were used for looking only: nothing from them is in the page.

## Cost

A six-car train is 178 to 200 thousand triangles and 18 draws, before shadows. Three cars 91 to 104 thousand and 9. T251 162 thousand and 12. LRT 19 to 42 thousand and 3 or 6. A shadow pass adds to both counts. A far car is 60 to 332 triangles. The first train of a type takes about 20 to 60 ms to build, later ones share its meshes.
