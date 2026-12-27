# Stations: how they are planned, and how to change one

`js/station/plan.js` turns `data/network.json` and `data/facts` into plain data. `js/station/build.js` draws that data. Nothing else decides where a wall or a stair goes.

| file | what it does |
|---|---|
| base.js | platforms, tracks and frames from the network, hints read from the facts |
| plan.js | halls, stairs, gates, passages, exits |
| dress.js | columns, furniture, signs, wall edges |
| style.js | colours and finishes, one look per line and per kind of room |
| known.js | arrangements of single stations that no rule gives, and platform letters |
| voids.js | large openings between floors: cuts, railings, checks |
| build.js | the drawing, `spots`, `holes`, `doors()` |
| pavilion.js | outside walls and roof of the street halls at Bishan and Stadium |
| outside.js | shows a station with two halls on one floor to the shell as two buildings, and lists the doorways |
| boards.js | the words on the boards at the gates and over the ways out |
| annex.js | walls and roof where a link comes up beside a hall, and the deck of a track that hangs above another |
| walkcheck.js | walks the built floors |
| reach.js | every exit to every platform and back, the way the crowd walks |
| runs.js, route.js, geo.js | stair lengths, path finding, polygons |
| parts.js | the only place that imports from js/parts |

## Coordinates

Metres. The origin is the ground at the station centre, `s` runs along the platform, `t` to the right when you face +s, `y` is height. `plan.frame` puts this on the island. In the kit, x is `s` and z is `t`.

## What the planner does

1. Platforms go where the tracks are. The surface is 1.1 m above the rail. Platforms with the same `slab` are one platform.
2. Platforms close together share a body: one concourse with its stairs. Ids: a body is `NS` or `CC+DT`. A platform is `P:NS`, or `P:NS-0`, `P:NS-1` when there are several.
3. Stairs and lifts are set by platform width: escalator, stair, escalator from 10.1 m, two flights from 8.4 m, singles below that. A climb over 13.2 m gets a landing.
4. The concourse is laid out as one of five kinds, by where the exits are (see `hall` below).
5. Each exit is joined by a passage that goes round platforms, tracks and other passages. Exits close together share one. Halls far below the street get a floor of passages above them. Exits with a `status` in the facts are closed and left out.
6. Halls of different lines are joined by a paid link, except at Newton, Tampines and Bukit Panjang (`SPLIT` in base.js), where people tap out to change. At Newton they walk an unpaid passage on B1. At Tampines and Bukit Panjang (`STREET`) they walk along the street.
7. Missing facts fall back to the family of the line. `plan.guess` lists those cases.

Colours: floors and ceilings stay close to neutral unless the text of the facts names a colour for the whole room. A strong wall colour covers the lower course of the hall only. A ceiling text such as "red grid over the north void" does not colour the other rooms.

A plan is plain data, because it is made in a worker. Only `facts` and `extras` may hold functions.

## Line files

`js/lines/<line>.js` may export three objects, each keyed by station slug. Add the module to `LINES` in `js/lines/index.js`; the app, the workers, the bench and the checks all read that list. If two lines change the same interchange, both apply, in list order.

A line file must not import three.js, `js/core/kit.js` or anything in `js/parts`, because workers load it too. Extras are handed what they need.

### 1. `options[slug]`: ask the planner for another arrangement

Use this for anything that moves floors, stairs, gates or passages, because everything after it is worked out again.

| key | example | effect |
|---|---|---|
| `yc` | `{ NS: -7.5 }` | height of the concourse floor of a body |
| `below` | `{ CC: 5.7 }` | the hall lies this far under the platform |
| `plats` | `{ 'P:NS-1': { width: 9.4 } }` | platform width, away from the track |
| `share` | `{ SK: 'NE' }` | body SK has no hall of its own and uses the hall of NE |
| `hall` | `{ NS: { kind: 'side', side: -1 } }` | `kind`: `one` gates at one end, `two` a lobby at each end, `ends` gates at both ends and a corridor along one side, `side` one gate line along a long side, `paid` no gates. `end` 1 or -1 for `one`, `side` 1 or -1, `lobby` depth of a lobby in metres, `wide` `[t0, t1]` least extent across, `face` which other body to turn towards (index), `gates` number of gates for kind `side` (Kranji has 18). `at` for kind `side`: middle of the gate line along the station (third value in `HALLS`). `plat`: most height a platform under a deep hall takes (default 5). `long: [s0, s1]`: least extent of the paid hall along the station. `apart`, with kind `two`: two ticket halls with no floor between them. `true` leaves out what lies between the flights, `[a, b]` leaves out that stretch, `'canyon'` keeps one roof over both and expects one opening in `voids` from hall to hall (Stadium). `booth`: `false`, or `[left, right]`, for halls without a service centre |
| `hall` `corner` | `HALLS`, kind `corner` | two lines under one roof: gates at one end and more along one long side. No station uses it now |
| `hall.X.span`, `tight`, `hc` | `{ span: [-5, 37.9], tight: 1, hc: 3.6 }` | how far a hall reaches across, the metres between stair openings and gates, and the height of its ceiling, where they are known (Outram Park) |
| `banks.X.at`, `lift` by platform | `{ at: { 'P:EW': [...], 'P:TE': [...] } }` | places for each platform of a shared hall |
| `hall.X.wings` | `{ NE: { wings: [-28, -28] } }` | with kind `one`: public floor beside the paid part as well, on the -t and +t side, from the gated end as far as this s (Serangoon) |
| `linkBy`, `walkBy` | `[[-46, -166], [-35, -140]]` | corners that the paid walk (`linkBy`) or the public walk (`walkBy`, with `walk`) between two halls must pass, from the lower hall to the higher, station frame. `walkBy` runs on the higher floor and goes down beside the lower hall |
| `subAt` | `[2, -30]` | where the lobby of a lower floor should lie (Serangoon H) |
| `belts` | `[{ level: 'link-NE-CC', from: [-35, -136.5], to: [-35, -63.5] }]` | two travellators on a level, one each way, `gap` (1.75 m) either side of the line, a lane between them. Station coordinates (Serangoon, Outram Park) |
| `own` | `true` | platforms of different lines never share a hall (HarbourFront) |
| `exits.X.from` | `{ exits: { 4: { from: 'NE' } } }` | the hall this exit should leave from, tried first (Outram Park 4) |
| `exits.X.leave` | `{ exits: { D: { leave: 1 } } }` | leave the hall by its side on +t (1) or -t (-1) |
| `headroom` | `true` | no passage may cross over the middle of a flight, where it would hang at head height (Dhoby Ghaut C, Mattar A) |
| `doors` | `{ NE: [-33, 8, -24, 10] }` | the paid link leaves this hall somewhere in this rectangle, station frame |
| `banks` | `{ NS: { sets: [['E','S','E'],['E','E']], lift: 6 } }` | which flights stand side by side (E escalator, S stair), one list per flight. `at`: `[[set, direction, distance from the middle], ...]`. A fourth value `true` makes the distance that of the head, for a bank across the middle (Haw Par Villa). `end`: which way deep flights climb. `lift`: place of the lift along the platform. `at` also works on rises over 13.2 m, which then get one long flight |
| `banks.X.mirror` | `{ 'NE+CC': { mirror: ['1,-1'] } }` | swaps the up and the down escalator of one bank, named by platform index and direction (HarbourFront, Circle Line east) |
| `exits.X.split` | `{ B: { set: ['S3.2'], split: [6, 18] } }` | steps of the lower flights of an exit stair, counted from the street, with a flat landing after each (Joo Koon B) |
| `exits.X.walk`, `width` | `{ C: { walk: [[33.6, 10], [36.2, 10], [36.2, -12.1]], width: 5 } }` | corners of a street-level way out in the frame of the station. It stays level with the hall, and its steps go down at the far end (Yishun C) |
| `also.terrace` in `HAND` | `{ s: 38.7, t: [-8.9, -6.7], w: 1.6, foot: 43.5, end: 1.6 }` | a terrace level with the hall beside such a way out, with a ramp back along its front: `terrace()` in mezz.js, drawn by `besides()` in annex.js |
| `also.beside` in `HAND` | `{ off: 3.5, w: 1.8, long: 12, bikes: 6 }` | a railed path on the ground, left of the foot of an exit stair (Joo Koon B) |
| `up` in `HAND` (exit-kinds.js) | `'one-north': { C: { up: 5.4 } }` | a mall door with two escalators inside that climb so many metres to closed glass doors |
| `exits` | `{ A: { yaw: 1.57, set: ['E','S'], look: 'dome' } }` | which way it faces at the top (station frame), its flights, its entrance style. `at: [ds, dt]` moves the stairs off the mapped spot |
| `look` | `{ NS: { ceilingHex: '#d8d2c4', columnHex: '#e6c23a' } }` | finishes for one line, or for `all`. Same keys as `look` in the facts: `walls`, `wallHex`, `accentHex`, `floor`, `floorHex`, `ceiling`, `ceilingHex`, `columns`, plus the ones in the next table |
| `voids` | `{ NS: [[-21.3, -4.3, -3.4, 4.3]] }` | large openings in the floor of a hall or platform, see below |

More keys of `look`:

| key | effect |
|---|---|
| `columnHex` | column colour, used as given |
| `hall`, `plat` | a look of their own for the halls or the platforms, laid over the rest: `{ floorHex, hall: { ceiling: 'Brown timber slats' }, plat: { ceiling: 'White slats' } }` |
| `aboveHex` | wall over the platform doors |
| `edge` | `false`: the floor stone runs up to the doors. A colour: the darker stone along the doors has this colour. Left out: the usual one of the line |
| `lights` | shape of the lamps: `bars`, `round`, `cluster` (four squares), `slot`. The light is the same |
| `band` | `false`: no coloured band high on the hall walls |
| `glass` | `true`: a street hall with glass walls, the outside shell draws the frames |

The text matters as much as the hex. A colour is used only when the words name a colour, and the first kind of ceiling named wins. "White metal strips" gives a fine-lined ceiling, "strips with gaps" or "slats" gives open black gaps.

#### Openings between floors: `voids`

```js
voids: {
  NS: [[-21.3, -4.3, -3.4, 4.3], [4.1, -4.3, 21.3, 4.3]],   // hall NS, open to the room below it
  'P:CC-1': [[[5, -1], [9, -2], [13, -1], [13, 3], [5, 3]]], // a platform; an outline of points must be convex
  'CC+DT': [{ at: [7, -3, 13, 1.5], to: 'P:CC-0', rail: false }] } // down through every floor to P:CC-0, no railing
```

The key is a body (its hall) or the id of a level. Rectangles are `[s0, t0, s1, t1]` in the frame of the body, the same numbers as `plan.bodies[].hall`. Without `to` the opening goes to the next room below. The floor, the ceilings under it and the slab between them are cut, the slab edge is faced (`look: { void: '#d9cfb8' }`, beside the lines, sets its colour), glass railings with their obstacles are placed where there is floor beside the edge, columns run through, boards below hang from the upper ceiling, and lamps of the upper hall light the lower one.

Two ways to place one:

- Round a flight. End the opening exactly at the top of the flight (`well.s`), so that the landing keeps its floor. The flight then stands free, with glass on its sides.
- Clear of flights and lifts, anywhere there is a room below.

Leave the lift and the bridge to it outside. Leave 1.2 m of floor beside the opening and 2.2 m to platform doors. `check_plans` reports an opening over gates, service centre, landings, lifts or the strip at the doors, one that runs past the walls, and one that cuts a floor so that places joined before are no longer joined.

`exits[id].deep: true` takes an exit straight from the ticket hall, not from the floor of passages above it (Esplanade F and G).

#### Exit kinds

`also: { way: [], lift: true }` adds a street lift at the landing of a bridge exit. `spot` moves an exit; most spots come from `places.js`, which is generated, so change `tools/places.py` and not that file.

An exit is not always an entrance on the pavement. `js/station/exit-kinds.js` says what each one is; the planner (`js/station/ways-out.js`) finds the way and builds the end. Two tables: `HAND` in that file, from photos and research, and `AUDIT` in `exit-audit.js`, written by `node tools/apply_audit.mjs` from `data/audit/*.json`. `HAND` wins.

| kind | what is built |
|---|---|
| `mall` | a wide opening with the name of the mall over it, 15 to 22 m of lit shops, closed doors at the end. On a level below the street, on the ground, or raised (then a covered bridge leads to it and the wall of the mapped building is left open) |
| `building` | the same with a lobby in place of shops |
| `interchange` | the same with berths and queue rails |
| `bridge` | a raised hall: a covered bridge with stairs to the ground. With `also: { way, down }` the bridge goes on along a mapped footbridge |
| `bridge` with `from`, `way`, `up`, `down` | the far end of an overhead bridge beside another exit: stairs up there, the mapped bridge, stairs down here. No passage from the hall |
| `underpass` | from a hall on the ground: a flight down, a passage, a flight up |
| `lift` | only a lift, with its house on the street |
| `hall` | a door in the wall of the hall on the ground |
| court | a level passage into an open, roofed forecourt a floor below the pavement; covered slopes, steps and an underpass lead on (Kent Ridge A). `court.js` in `js/station` plans it and in `js/parts` draws it |

`level` picks the floor the exit leaves from. A ground hall gets a floor below it (`b.sub`), a deep hall the floor over it (`b.upp`). When the hall has no such floor the door is built on the floor of the hall, and `plan.notes` says so. More fields are listed at the top of `exit-kinds.js`: `doors`, `spot`, `add`, `gone`, `shut`, `platform` (gates in the back wall of a side platform), `free`.

`exitsNow(slug, exits)` gives the exits of `data/network.json` as they are today, for maps and lists.

`tools/apply_audit.mjs` takes over exits that do not exist and exits that open into a building. It finds the building by name in `data/raw/named.json` and measures the doors on the walls that the page draws. It ignores entries marked `guess`, and lists every entry it does not take over (places, directions, looks, bridges).

#### Gates on a landing (js/station/mezz.js)

Some exits leave from a floor between the ticket hall and the platforms, through gates of their own. In `HAND`, `mezz: 'BP'` names the body whose landing it is.

| field | effect |
|---|---|
| `mezz` | the exit leaves through gates on the landing of this body (Bukit Panjang LRT C and D, Sam Kee D). With `halls` in the options, or a hall of kind `flat`, through that |
| `route` | corners of the way in page metres, from the gates to the last corner before the door |
| `closed` | a bridge with walls and windows in place of rails |
| `ramp`, `way`, `down` | a second way from the same bridge: a ramp down to the ground, or stairs at the end of a mapped bridge |

`mezzLink` (Choa Chu Kang) puts the paid way between two bodies on a landing above the ground hall and gives it gates for exit E.

`flat: { CG: { h, half, gate, end, up, ends: { A: 1, B: -1 } } }` (Changi Airport) makes no floor over the platform. The gates stand on the platform's own floor past each end, and behind them escalators, stairs and a lift climb to a floor at the height `up`, with the door of the terminal. `ends` says which exit has which end.

#### More than one way from an exit

`also` in `HAND` and an entry in the table `ON` (it becomes `more`) are both built after the exit itself.

| entry | effect | used at |
|---|---|---|
| `{ kind, name, doors }` | a side door from the passage of the exit | Clementi A, Bugis C |
| `{ way, down }` | the bridge goes on and ends in stairs. A list gives several, and a later one may start from an earlier one | Clementi B, Jurong East B, Thanggam A |
| `{ way, doors }` | the bridge goes on into a building. `notice` and `shut` close it | Cheng Lim B, Tongkang A, Oasis A, Samudera A |
| `{ foot, over, doors, set, piers }` | steps and a lift on the pavement up to a footbridge into a building. `piers`: metres along the first leg, to keep them off the lanes | Great World 3, Cashew A |
| `{ foot, over, down }` | the same with steps at both ends and no lift | Orchard Boulevard 1 |
| `{ climb, doors }` | up from the hall to a floor of its own at this height, and a door there. Boards with the bus sign lead to it | Woodlands, to the bus interchange |
| `{ way: [], lift: true }` | a street lift at the landing of a bridge | 25 light rail stations, Bukit Batok D |

On the exit itself, `below: -15.8` gives it stairs down to a floor under the hall (Serangoon H). `steps: true` on a ground hall gives a level walk and then stairs down to a lower street (Bukit Batok D). `js/world/halls.mjs` then lowers the ground under such a walk, 9 m from the wall, so run it again after a change.

`twin: true` with `add` and `code` gives an exit a second end with the same letter (`C-2` at Dhoby Ghaut).

A ground hall more than .3 m above the pavement gets steps at the start of the walk (`level.stair`, `streetPath()` in plan.js) when the walk is too short for 1 in 10, or when the exit is in `broad`. build.js draws them, js/parts/shells.js then leaves out its own, and js/world/halls.mjs keeps the pavement level under them.

Passages normally run square to the platforms. `exits: { H: { along: { from, pts, first } } }` in known.js gives one its mapped line instead: `pts` are corners in page metres, from a point inside the hall, or inside the passage `from`, to the last corner before the foot of the stairs, which the planner adds. Lines without `from` are built first, then those with it; `first: .5` puts one before the others. When something is in the way the exit is lost, and `check_plans` says so. The table `MAPPED` in known.js holds these lines, the name of the passage first when there is one. It is read after `PLACES`, which drops any `at` and `off` written before it. Raised halls take `along` too: the bridge follows it to the head of the stairs, and `off` then fixes their place. For a door in a building, `route` in `HAND` does the same (a passage `route` starts in must be at least as wide as the new one, else its end wall closes the passage), with `join` for the passage it leaves from.

`solid: [[s0, t0, s1, t1, y0, y1]]` marks ground no passage may cross, in station metres (HarbourFront).

Two more options: `walk: true` adds a way between two halls outside the gates besides the paid one (`'join'`: exits may branch off it, HarbourFront), and `floor: { DT: -1 }` tells which basement a hall is when its depth misleads (both Bugis).

#### Lifts

Every lift carries the visitor. `js/app/lifts.js` decides where the visitor is and what the buttons offer; `lift()` in js/parts/moves.js draws and moves the car. One stop to go to: the doors close by themselves after walking in. More than one: tap a button in the panel or press its number. `faceLifts()` in plan.js turns the doors of each stop to the side with free floor. `liftAside()` moves a lift out of the way when nobody could stand in front of it. `plan.openings` cut the walls where a flight or a door starts.

### 2. `overrides[slug] = plan => plan`: edit the finished plan

Runs after signs and furniture are placed. Safe to change: `plan.signs`, `plan.stuff` (seats, bins, machines, maps, adverts), `plan.columns`, `plan.rooms`, `exit.to`, `exit.look`, `platform.letters`, `plan.name`. Do not move levels, moves, wells, gates or exits here. Their walls and openings are already cut.

### 3. `extras[slug] = (k, plan, { style, lv, Z, M, mat, P }) => {}`: draw what makes the station itself

`k` is the station's kit, so everything in docs/KIT.md works, moving parts included. `M` and `mat` are the materials, `P` is every part in js/station/parts.js. `lv(id)` finds a level (`NS`, `P:NS`, `exit-A`, `link-NS-CC`). Call `Z(level)` first so that the part takes the light of that room. For open air call `k.zone('out', { inside: false })`. `style(level)` gives the materials in use: `wall`, `feature`, `accent`, `floor`, `ceiling`, `col`. Add `k.solid` for anything people must walk round.

### Example

```js
// js/lines/ns.js
export const options = {
  'toa-payoh': {
    look: { NS: { floorHex: '#b9b0a2' } },              // greyer granite
    banks: { NS: { lift: 0 } } },                       // lift in the middle of the platform
};

export const overrides = {
  'toa-payoh': plan => {
    plan.stuff = plan.stuff.filter(f => !(f.kind == 'shop' && f.level == 'NS'));   // no kiosk in this hall
    return plan; },
};

export const extras = {
  'toa-payoh': (k, plan, { lv, Z, M, mat }) => {        // rainbow tiles on the end wall of the hall
    const hall = lv('NS'), [s0, t0, , t1] = plan.bodies.find(b => b.id == 'NS').hall; Z(hall);
    const C = ['#c8372f', '#e08a2c', '#f2c81b', '#3f9a56', '#2f6db0', '#6a4a94'], n = 24, w = (t1-t0-2)/n;
    for (let i = 0; i < n; i++) k.box(s0+.04, hall.y+.9, t0+1+w*(i+.5), .04, 1.6, w-.02, mat(M.tile, C[i%6])); },
};
```

Most extras are shorter with the helpers in `js/lines/kit.js`. `docs/notes/line-recipe.md` lists them and tells how the first line was done.

See it on the bench: `lab.html?mod=js/station/station.lab.js&station=toa-payoh&spot=concourse`.

## Known changes

`changes: [{ a, b, id?, also?, own?, ends?, steps }]` in the options builds a paid way between two lines the way it is in reality, from a platform or a hall over floors and flights of its own (js/station/changes.js, where the steps are explained). The planner then makes no link of its own between `a` and `b`. Built this way: Buona Vista, Paya Lebar, Woodlands, Bugis, Bishan, Promenade, Outram Park. A bank can name the lines on its boards itself with `say: ['TE', 'EW+NE']` (back, on); without it a board may claim a line that is just as many flights away but much further on foot. After a change here run `tools/directions.mjs --write` for the station.

- A step is a floor (`{ on }` for one that is there, `{ y, pts, w }` for a new one) or a bank (`{ set, at, to }`). Points are page metres [x, z].
- `open: true` on a bank: an open flight in a taller room, no tube round it. `wing: { ring, top, gaps }` and `glass` on a floor: the glass building it stands in. Keep the ring 2.5 m from the middle of a track, `tools/clearance.mjs` finds it if not.
- `ends: [['CC'], ['DT']]`: the lines at the two ends, for the boards, when both lines share one hall.
- The railing at the end of a platform opens by itself where a change leaves over it, and the walls of its stairs come down to the ceiling they pass.
- After a change of any way run `tools/directions.mjs --write` for that station, or its boards point the old way.

Other options from the same round: `lines: { 'walk-NS-DT': { pts, w } }` lays a public walk along known points; `hall.CC.front: [t0, t1]` gives the public floor and the gates only a part of the end; `stages: { 'P:DT-0': [..] }` flights of unequal height through middle floors; `belts` travellators; `exits.B.fold` stairs that turn back half way; `upLift` raises the upper hall just enough for its passages to cross the ticket hall. `MAPPED` in known.js lays the passages of an exit along mapped points, and `CLIMB` turns its stairs the same way.

`banks.DT.floors: { rise, h, lift, low, high, rooms }` (Newton): one platform, a floor between it and the hall, and every flight in its own place. `low` and `high` list `[set, dir, head, t]` in the frame of the body, `rooms` are the rectangles of the middle floor, the lift stops at all three. `hall.DT.past`: for `kind: 'corner'`, how far the public floor runs on beside the gates. `plan.oneFloor = 1.3` (set in an override): floors of two lines closer than that share one B number.

## Station house

`ways: [{ on, id, w, pts, joins }]` in the options adds a public passage between two others on the floor of hall `on`; `pts` in page metres (Outram Park, south corridor).

`house` in the options (`js/station/house.js`, Outram Park): a street hall right over the ticket hall. `on` is the hall, `y` its floor, `rect` the public part and `body` the whole building, both `[s0, t0, s1, t1]`; `flights` climb from the public floor through the ceiling (`s`, `t` of the head, `dir` the way they climb along s); `doors` name the exits, which wall they are in (`side`) and how wide they are. `look: 'stone'` draws the outside in `stone-house.js`; `glazed` is the stretch of glass. Such exits skip the search for a passage and the note about their distance from the mapped point.

## Routes and the outline of the station
`js/station/outlines.js` has the underground outline of each station from OpenStreetMap. `shape.js` turns it into the plan's metres, and `Grid.prefer()` in route.js makes every step outside it dearer. It is a preference, not a wall. An exit gets escalator, stairs, escalator unless `set` says otherwise, and escalator and stairs where that does not fit. `TURNED` in known.js turns a whole Downtown Line hall by half a turn, with its flights, lift and openings.

## Checks

- `node tools/check_plans.mjs [slug ...] [--all]` plans without drawing, about 5 s for all 187. It proves that every platform and exit are joined through floors, gates and stairs, that flights climb the height between their floors, that platform edges stand where the train needs them, that no passage crosses a track, that no room runs through another, that ceilings are 2.4 m or higher, that the plan is plain data, and that runs.js agrees with js/parts/moves.js.
- `lab.extra.walk(['novena'])` in the bench page builds the real floors and obstacles and fills them on foot from every exit with the rules of js/app/walk.js. With no list it does all 187. From a shell: `node tools/shot.mjs "lab.html?mod=js/station/station.lab.js&station=novena" out.jpg --timeout 90 --eval "JSON.stringify(lab.extra.walk(['novena']))"`.
- `check_plans` also reads the boards at the gates: every terminus of the line on one side, every exit those gates lead to on the other, no exit without a board, no blank way-out board. An island platform with a track on one side only is a fault until its other face is named in `SPARE`.
- `lab.extra.reach(['newton'])` asks the walking grid of the crowd (js/app/people.nav.js) for a way from every exit to every platform track, back again, and between platforms, with escalators in their running direction. Exceptions are the halls of Tampines and Bukit Panjang, which only meet at the street. The walk check makes the same demand from exits to platforms, and `check_plans` also wants a paid way between all lines except at the three stations in `SPLIT`.
- `node tools/holes.mjs [--show n] [--jobs 2] [slug ...]`, about 90 s for all 187: from points all over every floor it sends rays against the drawn faces and reports each one that leaves the station or meets the back of a face, with place, size and a view for `tools/eye.mjs`. Rays that leave along the track are left out, the tunnel is drawn by js/world/tracks.js. What it still lists is one or two rays through a seam, the glass of a lift, or the glass roof of Serangoon E.
- `node tools/directions.mjs [--write] [--show n] [slug ...]`: from every exit and every platform to every platform edge, the way, its length, and a board that names the line, the direction or the letter at the start and wherever one must choose. `--write` makes js/station/guides.js.
- `node tools/walkers.mjs --secs 60 raffles-place jurong-east` measures the people after a change of routes.
- `node tools/lifts.mjs [slug ...]` rides every lift between every two of its stops with the visitor's own code: in, doors, travel, out, and a step away. js/station/liftcheck.js.
- `node tools/stuck.mjs [--jobs 4] [--each 6] [--quick] [slug ...]` asks whether a visitor can get stuck. It holds W from the start of every exit, walks every flight up and down, then fills every spot one can reach in steps of 25 cm and looks for spots from which the gates cannot be reached. `--quick` leaves out the last part. All 187 in four parts side by side take about two minutes. tools/stuck.js.
- `node tools/pads.mjs` writes js/world/pads.js, the pavement level at every entrance and foot of a bridge. Run it again after an exit moves, or the ground may cover its floor.
- `lab.extra.stats('novena')` lists triangles by part and by room, sign pages and what fills them.
- `node tools/journey.mjs slug ...` rides a train in the app. `slug@LINE` picks the line, `slug:B` starts at exit B.

Run the first three after every change to a line file.

## Known gaps

- Platform edges are straight. On a curve the gap to the train varies.
- Clementi, Commonwealth and Queenstown: the hall by exits A and B is taken for the older one, with painted walls and service centre. No source for that yet.
- Woodlands has a lower TEL concourse in reality, and the way to the bus interchange leaves from there. Here it leaves from the one hall we have.
- Guesses made for the ways above: height and place of the landing at Choa Chu Kang, height of the upper floors at Changi Airport, that the gate to Tongkang Depot is shut, the lift at Cashew, the place of the escalators to the bus interchange at Woodlands, the size of the ceiling over Toa Payoh A and B.
- Bukit Batok D goes down 2.8 m. In reality it is about 5 m (33 steps); the land in our height data falls no more than that.
- Stations with two halls have the lift in one of them only. At Stadium it stands behind the escalators of the hall at exit B.
- HarbourFront: the blue corridor is 26 m long, which is what the mapped platforms leave room for. The real one looks longer.
- The concourse of Tuas Link hangs above its tracks in reality. Here it is below.
- Platform faces without a regular train (`SPARE` in known.js: Ang Mo Kio C and D, Gul Circle C and D, Tanah Merah C, Paya Lebar CC C and D) have doors, rails and a board, but the network has no track there. No train uses them and the rails end 6 m past the platform. Which island at Ang Mo Kio has C and which has D is a guess. Tanah Merah B has no doors, as in reality.
- Choa Chu Kang B stands 7 m, Bishan B 8.5 m, Riviera A and B 9 m and Expo B 22.5 m from the mapped spot.
- Artworks named in the facts are placed for the North South Line only. Use `takeWall` and `T.art` of js/lines/kit.js.

## Barriers along underground flights

Until 26 December the invisible barrier beside a flight under the ground reached 0.2 m above the floor at its top, along its whole length. Where a hall lies over the lower part of the flight, that barrier stood in the hall. It now follows the roof of the flight (`k.solid` in the shaft part of build.js). The change touches every station; the walks through all 187 were run again after it.

## Lifts

`node tools/lifts.mjs` with every station named (three parts side by side) rides all 309 lifts up and down. On 26 December two were broken and are fixed with `banks.X.lift` in known.js: the two lifts of the Downtown platforms at Stevens overlapped, and the lift from the upper Thomson-East Coast platform at Marina Bay stood where the escalator to the new link arrives. Run it after any change that adds a flight.

## Bukit Panjang, Downtown Line

Laid out again on 27 December 2026 from three films of the walks (A2 to the platform, the platform to B, a train to C). Nothing of the films is kept in the project. Metres along the station count from the middle of the platform, + to the south.

- The platform lies 51 m further north than its mapped point (`CENTRE` in tools/build_network.py) and about 18.8 m deep. Depths come from the time the escalators take: 31 s from A2 to the gates, 22 to 24 s to the platform.
- The gates, A1, A2, the foot of B, the passage to C and the door to Hillion Mall are all on one floor. There is no floor between it and the platform.
- One bank goes down northwards from the gates: from east to west a staircase, an escalator down and two up. The opening runs from wall to wall. Blue sheets on both long walls, a wall with dark strips and a photograph of flats at the north end (ours is a drawing of our own), rooms with louvred doors under the hall.
- One line of eleven gates with the service centre at its east end. The number is counted from film, give or take one.
- A2: two escalators and no stairs. B: a first climb west to a landing with two pairs of louvred doors, then left and up to a door that faces south. C: straight on for about 100 m, left along the building, back up in two flights of escalators, out on the north side.
- Options made for this: `deep` and `pass` (width) of an exit, `rise.w` and `rise.from`, `hall.neck`, `hall.row`, `hall.desk`, `banks.ways`, `banks.liftT`, `look.trueWall`, `look.slat`, lights `across`.
- Not certain: the flight at A1 (stairs only, not on film), the length of the south part of the platform, the size of the rooms under the hall, Hillion Mall inside. Left out: the shops in the passage to A2, the lift to the street beside A1 and the low ramp at the start of the passage to C.

## Getting stuck

On 27 December `tools/stuck.mjs` found faults at 98 of the 187 stations, first seen at Cantonment exit 1. The causes, and what was done:

- The start at an exit stood head on against a handrail, or under the ramp, which also put the eyes too low. Starts now stand on the drawn floor and are tried by walking (build.js). The same goes for the starts in the halls: three metres free ahead and room to the sides.
- The ground of the island covered the floor of an entrance by up to a metre. The ground now has patches of 1 m squares at every entrance, level with its pavement (pads.js, `level()` in js/world/worker.js).
- Walls, bridge rails, posts and floors stood across a flight. `flightsThrough` in build.js opens walls and rails, `punch` in dress.js the floors, and posts move aside in shells.js.
- On a screen with a high frame rate the small steps caught on hairline gaps between floors. The walker now reaches across them by a fixed 12 cm, steps round the end of a handrail, and does not walk into a floor or under a rising escalator where the body has no room (js/app/walk.js).
- The last blocker of every staircase rail stood out by up to a metre past the top step; it now ends with the rail (js/parts/moves.js).
- Moved in the options: the passage of Toa Payoh C, the upper link at Stevens, the flights from the lower platform at Promenade, the upper hall at Geylang Bahru (`upBy`), the ends of the bridge at Orchard Boulevard 1.

`tools/clearance.mjs` for all lines takes over 15 minutes in one go. Side by side it takes about 5: `NS CG`, `EW`, `NE CC CE`, `DT`, `TE BP SK PG`. On 27 December 2026 it found only the four places near Dhoby Ghaut that were known.

## Walls one can walk through

`node tools/ghosts.mjs [slug ...]` (all stations in about a minute) finds things that look solid across a way and are not. A visitor could not find the way out of Bukit Panjang on 27 December 2026: brown sheets hung 4 m out of the walls across the passages to A and B. `T.grid` counts from its middle, so inside `T.walls` it needs `k.at(L/2, ...)`. The body checks (stuck, journey) passed because nothing blocked the body. What is still listed are pillars, ends of handrails and undersides of flights at 15 stations, looked at by eye.

## Boards before a branch

In `js/station/dress.js`. The arrows come from the turn of the branch and the turn of the passage itself: at a corner the branch may go straight on while the passage turns. Branches within 2.5 m share one row of boards, and the board with the arrow to the left hangs on the left. A passage to stairs that starts in another passage (Bukit Panjang C) is listed too. Over the gates every exit points straight on unless `ARROWS` says otherwise.

## Walls between close tracks

Where two box tunnels lie 4.7 to 5.7 m apart, the walls now stand back to back (`boxSides` in js/world/tracks.js). Before, 13 cm were lost between them, and on the tight branch at Promenade a train just touched the wall.

## Known gaps in the drawing

- Woodlands, Thomson-East Coast platform: thin dark wedges between the escalators and the end wall of the shaft, seen only when looking steeply up.
- Paya Lebar, Bugis, Tampines and Bedok North: see `node tools/holes.mjs`.
