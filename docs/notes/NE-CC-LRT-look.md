# North East Line, Circle Line and LRT: station families

How to build the 92 records (87 stations) in `data/facts/NE.json`, `CC.json` and `LRT.json` (five stations have a record in two files).
Colours are in each record. "Published" means a source gives the figure. "Measured" means taken from OpenStreetMap geometry in this project. "Guess" means judged from photographs.

## Dimensions

| | NEL | CCL | Bukit Panjang LRT | Sengkang and Punggol LRT |
|---|---|---|---|---|
| Train | 6 cars | 3 cars | 1 or 2 cars, 12.8 m each (published) | 1 or 2 cars, 11.84 m long, 2.69 m wide (published) |
| Platform length | about 138 m (six cars) | 71 m (measured at Haw Par Villa and Lorong Chuan) | about 26 m (two cars) | about 26 m (two cars) |
| Platform width | island 9 to 15.5 m, mostly 11 to 12 (from track spacing) | island 10.5 to 18 m, mostly 13 to 14 (measured 14 at the two stations above) | two sides, about 3.5 m each (guess) | island 6.4 to 9 m, mostly 7.5 (from track spacing) |
| Doors | full height, glass, grey steel frame, lit sign band above | full height, black-framed glass, black and orange sign band above | none: fixed barriers, about 1.3 m high (guess), with gaps | none: fixed barriers, about 1.3 m high (guess), with gaps |
| Rail level | -14 to -28 m | -9 to -35 m | about +8 m (guess) | about +12 m (guess) |
| Guideway | - | - | two concrete running strips with a rail down the middle of each track | same idea; beam 3.2 m wide, guide gauge 1850 mm (published), side power rails |
| Column spacing | about 8 to 9 m (guess) | about 8 to 9 m (guess) | about 8 m on each platform (guess) | a pair every 10 to 12 m (guess) |
| Double-height hall | platform to ceiling about 8 to 10 m (guess) | same | - | - |

Published depths: Outram Park 27, Chinatown 25, Clarke Quay excavation 22.2, Dhoby Ghaut NEL 28, Bras Basah 35, Nicoll Highway 21.5, Keppel 20, Cantonment 28, Prince Edward Road 30. Every other depth is a guess from the number of floors, and the record says so.

Published station lengths: Punggol 320 m, Chinatown NEL 281 m, Nicoll Highway 165 m.

Three CCL stations have platforms on two levels. Their `platform.depths` gives each level: promenade, prince-edward-road, bayfront.

## Underground families

### NE-A. NEL standard: void over an island platform
farrer-park, boon-keng, potong-pasir, woodleigh, kovan, hougang, buangkok, clarke-quay, little-india, harbourfront, and the NEL part of outram-park (twice as deep)

Three floors: street, B1 concourse, B2 island platform. The concourse is a ring round one or two long openings, so you look down on the trains from the gates.
- Street: two or three entrances, each with its own roof. One stair and one or two escalators down, plus a lift.
- B1: passage from each entrance into one hall. Ticket machines on a side wall. Gate line across the hall with the passenger service centre at one end, wide gate next to it. Paid side is the balcony round the void.
- Void: glass or steel balustrade, two escalators with a stair between them, landing near the middle of the platform. Lift at one end.
- B2: long clear floor, map stands on dark posts near the escalators, steel benches, sign band above the doors on both sides. Purple is only in the sign band and screens.
- Woodleigh, Kovan and Hougang have curved panels that lean over the platform. HarbourFront's void is boat-shaped. Kovan and Hougang have no columns.

### NE-B. NEL low ceiling
chinatown, serangoon

Same three floors, but most of the platform is under a flat dark ceiling at about 3.5 m (guess), with openings only at the escalators.

### NE-C. NEL with a street-level hall
sengkang, punggol

The platform is shallow and daylight reaches it. The concourse is at street level in a glazed hall and the LRT sits on the roof. Sengkang: B1 platform. Punggol: B2 platform, two halls, one on each side of Punggol Central.

### NE-D. One-offs
dhoby-ghaut (five basements, transfer halls), punggol-coast (2024: dark ceiling with white light lines, branching columns, B3 platform)

### CC-A. Stage 2 kit
mountbatten (orange), dakota (green), macpherson (yellow), tai-seng (turquoise)

Cream panels with black joints. One band in the station colour runs along the top of the concourse wall. Pale grey granite with a terracotta margin along each platform edge and black tiles at the doors. Ceiling of white perforated panels between black slots, black grid over the void. B1 concourse, B2 island. Entrances are pale panel-clad blocks, each a different shape. Paya Lebar opened with them but is its own design: dark, two islands, three tracks, white Y columns.

### CC-B. Stage 3 kit
bartley (cream floor), lorong-chuan (peach floor), marymount (orange-tan floor)

Tall white piers on both sides, black open ceiling hung with tilted plates, dark louvres high on the walls, curved stainless steel service centre. Floors at concourse in broad grey and floor-colour bands. A big artwork sits on the wall by the ticket machines. Entrance: thin tilted plate roof over glass (Lorong Chuan, Marymount) or white tree columns (Bartley Exit A). Serangoon CCL shares the piers and dark ceiling. Bishan is its own design with a folded white ceiling.

### CC-C. Stage 4 and 5 kit
caldecott, holland-village, haw-par-villa, pasir-panjang, labrador-park, telok-blangah, botanic-gardens; deeper with grey bridges across the hall: farrer-road, kent-ridge

One tall hall over the platform. One long wall is pale grey ribbed metal. The other has a charcoal bulkhead with the concourse balcony above it and a red strip along the top. Flat white perforated ceiling with thin light lines. Pale grey granite, with near-white and black slabs at the doors. Two escalators with a wide grey stair between them at one end. One lift shaft stands in the hall and carries the artwork (Botanic Gardens puts it above the doors). Concourse: low grey perforated ceiling, one red wall at the ticket machines. Entrance: flat roof with a slatted skylight, red soffit, glass, wide grey steps. Haw Par Villa, Pasir Panjang, Labrador Park and Telok Blangah have one exit each, so the concourse is at one end only.

Buona Vista and one-north use the same floor and doors but have their own halls.

### CC-D. One-offs
dhoby-ghaut, bras-basah, esplanade, promenade (stacked), nicoll-highway, stadium, paya-lebar, serangoon, bishan, buona-vista, one-north, harbourfront, keppel, cantonment, prince-edward-road (stacked), marina-bay (platform above its concourse), bayfront (two stacked islands shared with the Downtown Line). Follow the record.

Stage 6 (Keppel, Cantonment, Prince Edward Road) shares pale grey floors with dark dashes, black hanging signs with yellow exit numbers, light blue gate flaps and large platform fans. Exits are numbered, not lettered.

## LRT families

### BP. Bukit Panjang standard, 11 stations
south-view, keat-hong, teck-whye, phoenix, petir, pending, bangkit, fajar, segar, jelapang, senja

- L1: one entrance at street level under a small curved navy canopy. Row of five or six gates facing it. Ticket machine at the side, sometimes a shop. Terracotta tiles, dark red walls beside the stairs.
- Behind the gates two wide stairs rise, left and right, one to each platform, with a hanging clock sign between them. A lift goes to each platform.
- L2: two facing side platforms, tracks in the middle. A row of round deep-blue columns on each platform. Ribbon windows in navy frames on the outer wall. White strip ceiling that follows the roof.
- Roof: one barrel vault over both platforms and tracks, navy, with cream end towers. The outside stair soffit steps down the long side as a big zigzag.
- Barriers are grey steel and glass, yellow line and KEEP CLEAR in the floor at each gap.

Specials: bukit-panjang adds a mezzanine and bridges, blue barriers; choa-chu-kang is a red steel shed with a pitched tiled roof, centre island for boarding, two outer platforms for getting off.

### SK. Sengkang standard, 12 stations
compassvale, rumbia, bakau, kangkar, ranggung, cheng-lim, farmway, kupang, thanggam, layar, tongkang, renjong

### PG. Punggol standard, 13 stations
cove, meridian, coral-edge, riviera, kadaloor, oasis, damai, teck-lee, punggol-point, samudera, nibong, sumang, soo-teck

SK and PG are the same building in two colour sets. It stands on the road median with one guideway on each side.
- L1: a covered stair and a separate lift tower on each pavement, Exit A on one side and Exit B on the other. Blue name board across the front of the stair.
- L2: footbridge from each pavement into the concourse under the platform. Four or five gates in a line, panel-clad columns at both ends, ticket machine beside them. Behind the gates one stair climbs to the platform and there is a lift. A small shop faces the gates. Sloped white undersides of the guideway show on both sides.
- L3: island platform. The stair comes up in the middle with steel railings. Paired round columns, one large ceiling fan per bay, steel box for equipment, back-to-back bench, map stand.
- Roof: a wide shallow curve, higher in the centre, open sides. It covers only the middle of the platform.
- SK: blue columns and beams, cream ceiling, beige-grey tiles, grey tile grid at concourse, white posts at the stairs.
- PG: sea-green columns, red-brown beams, pale blue-grey ceiling, white tiles, a black wave through cream and dark red tiles at concourse, sea-green posts and roofs at the stairs.

Specials
- fernvale: side platforms at L2, concourse at L1, one exit, white vault with branching columns.
- sam-kee: beside the road, concourse at L1 in a tall glass hall, bridge at L2 with its own gates (Exit D).
- sengkang: L3, white arched train shed on trusses, glass.
- punggol: L2, 320 m silver tube, white tree columns, very wide island.
- Extra bridges: cheng-lim (Sengkang General Hospital), thanggam (Jalan Kayu side), samudera (Northshore Plaza), oasis (Oasis Terraces).

## Gaps
- No source gave column spacing, ceiling heights or most depths. All are guesses.
- The CCL depths at Serangoon and Caldecott are relative guesses: Serangoon CCL runs below the NEL box.
- Artworks are described from article text. These were also seen in photographs: Dhoby Ghaut (both), Clarke Quay, Woodleigh, Potong Pasir, Kovan, Hougang, Buangkok, Sengkang, Punggol, Punggol Coast, Chinatown floor, Esplanade, Promenade, Nicoll Highway, MacPherson, Tai Seng, Bartley, Botanic Gardens, Farrer Road, Holland Village, Buona Vista, one-north, Haw Par Villa, HarbourFront CCL, Cantonment, Prince Edward Road.

### Potong Pasir, rebuilt (28 December 2026)
From five films and five photographs taken in December 2026 by a visitor, and older photographs on Wikimedia Commons and Land Transport Guru (looked at, not copied).
- Hall: a public aisle crosses it between two openings over the platform. The gates stand on both sides of the southern opening, four lanes each, the service centre at the western row. Two escalators go down north from between the gates; an escalator and a stair go down from the southern part.
- Thick round columns in white panels stand in pairs through both floors. Two rows of blue mesh in bronze frames line the openings.
- Floors: speckled grey fields with black bars, cream borders, black fields with thin white lines along the walls. Platform: a black strip along the middle, short black bars to both sides. Rooms fill the middle of its north end.
- Exits A and C share a corridor on the west side: coming from the hall, C is to the left, A to the right. B lies across the hall.
- The three houses are in js/parts/potong-pasir.js: one flat metal roof with round skylights, pale concrete, a floor with lily pads. C and B stand six steps above the pavement, A is level with it.
- The floor by the artist and the panel in the passage are own, simpler pictures in the same places. Shops have made-up names.
