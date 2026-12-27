# Signs in Singapore's stations

What to draw and where it hangs, for all lines. The numbers come from LTA's own drawings where they exist and from photographs otherwise. "Photo" means scaled from a picture, plus or minus 15 percent. "Guess" is a guess.

## Which signs go where on 26 December 2026

| Generation | What it looks like | Build it at |
|---|---|---|
| 1987 | black strip, white Helvetica-like capitals, for example "← TRAINS" with a train front | leave out, or one leftover at Tanjong Pagar |
| 2001 to 2019 | dark green boards, white text, yellow arrows, exit letter in an outlined square, line name in a coloured bar, train front with MRT under it | side detail at older NSL, EWL, NEL and CCL stations that still have it |
| 2019 on | black boards, very few words, big white pictograms and arrows, yellow doorway tiles for exits, line codes in capsules | everything on TEL, Canberra, Hume, Punggol Coast, CCL Stage 6 and the two extensions. Being fitted on the other lines: photographs from 2025 and 2026 show it on most DTL platforms, on CCL, and at NSL stations such as Newton and Braddell |

If only one set is built, build the 2019 set. A mix is right at older stations: new band over the platform doors, old green boards in the concourse.

Exits are numbered on TEL, at Hume, Xilin, Sungei Bedok, Stevens and on CCL Stage 6. Everywhere else they keep letters. The code in the data decides. Do not renumber.

## Colours

LTA's published values (RE:think, 2019, page 47). Use the hex column.

| | Pantone | RAL | RGB printed by LTA | hex |
|---|---|---|---|---|
| East-West Line | 355 C | 6024 | 0 150 69 | #009645 |
| North-South Line | 485 C | 3020 | 212 46 18 | #D42E12 |
| North East Line | 2592 C | 4008 | 153 0 171 | #9900AB |
| Circle Line | 1375 C | 2000 | 250 158 13 | #FA9E0D |
| Downtown Line | 2935 C | 5005 | 0 94 196 | #005EC4 |
| Thomson Line (before the name changed) | 731 C | 8012 | 120 64 8 | #784008. The signs that were built are lighter, use #9D5B25 |
| LRT | 5625 C | 7033 | about 112 130 112 (small print) | #708270 on signs, #748477 on the map |
| Sun Yellow, system colour | 122 C | | | #F9CF03 on new signs, #F2CA0E on the older ones |
| Rainforest Green, system colour | 316 C | | | #00454C to #034551 |
| Pale Green, system colour | 558 C | | | about #B9D8CB, back of the old wall posters |

Other colours, read from redrawn signs and photographs:

| | hex |
|---|---|
| New board black | #272721 (warm, not pure black) |
| White text | #FFFFFF, lit from behind on hanging boards |
| Bus tile green | #8FD014 |
| Lift and priority blue | #00498F |
| Emergency EXIT box, lit | #12A88A with white text (photo). Printed version #4B8169 |
| Passenger service counter band | orange-red, #D9502B (photo) |
| Ticket machine band | turquoise, #1E9BB0 (photo) |
| Queue lines | red #C8372D, exit arrow green #2FA24F (photo) |

## Lettering

- 2001 to 2019: LTA Identity, a custom face used only by LTA, with small cuts at the stem ends. It also stays in use for the station name on the new entrance beam. Sources disagree on the designer and on its relation to a face called Ocean Sans.
- 2019 on: Stroudley by Dalton Maag, a narrow humanist sans. Used for everything except the entrance name.
- Neither is free. The nearest free match is Noto Sans set to about 85 percent width, which also has matching Tamil and Chinese. PT Sans, Open Sans Semi Condensed and Hind are second choices. The project already has cut-down Noto versions in `lib/fonts` that do this. Use those.
- Chinese: Noto Sans SC medium, letter-spaced by about a third of a character on name panels. Tamil: Noto Sans Tamil medium.
- Mixed case always, except EXIT, WAY OUT and the line codes. Numerals in codes have a thin space on new signs (TE 26) and none on old ones (DT5).

## The four languages

Station names appear in English, Chinese and Tamil. There is no separate Malay name, the English spelling is the Malay one. Order on the new door band is English large, then Chinese and Tamil side by side underneath at about half the height. On the old wall panels all three are stacked. New direction boards, exit lists and maps are in English only. Some older boards add Chinese to "Way out" (Chinatown). Safety notices use English, Chinese, Malay and Tamil in that order. The red or orange strip over the doors is a warning not to board when the lights flash. It cycles through the languages along the platform.

## Pieces that everything is built from

Sizes are fractions of the board height H.

**Station code capsule.** Rounded box whose left and right ends bulge a little. New sign: 0.78 H wide for two characters and two digits, 0.47 H high, corner radius about 0.4 of its own height, white outline 0.03 H, line colour inside, white text at half the capsule height. Circle Line capsules have dark text (#272721), all others white. An interchange joins the capsules into one with straight joints, one colour each, inside a single white outline. If changing lines means leaving the paid area, two capsules are joined by a short black bar.

**Line capsule.** Same shape, three letters: NSL EWL NEL CCL DTL TEL. Bukit Panjang, Sengkang and Punggol LRT use BP, SK and PG. The first TEL stations had two letters, TE and NS.

**Exit tile.** Yellow square with slightly rounded corners, 0.74 H wide and 0.66 H high. Inside is a doorway in black: a thick lintel and two thin posts that are cut at a slant at the bottom, open below. The number stands in the doorway at 45 percent of the tile height. A range (1-4) stretches the tile. Two separate exits put two doorways on one wide tile. On letter stations it is either the same doorway or an older square tile with a thin black outlined box round the letter.

**Way out tile.** Same doorway with WAY OUT in two lines. A tile with a walking man and a doorway is only a blogger's proposal (nurafianzulkifli.github.io), and so is the all-yellow post. Do not build either.

**Arrow.** White, straight shaft, open V head, thick strokes, 0.55 H. Straight ahead points up. Turning back is a U-shaped arrow.

**Pictograms.** White on black. In a thin rounded white frame: passenger service (standing person facing a person at a counter), ticketing (two cards and a question mark), taxi, pick-up (car and person). No frame: toilets (woman, man, wheelchair with thin dividers), escalator with a person and a slanted arrow. Lift: blue panel with white outline, person with stick, wheelchair and floor buttons, two triangles above. Bus: green tile, black bus front. Bicycle park: P with a bicycle in a black disc. Landmarks have their own icons: Singapore Flyer, monorail to Sentosa, Esplanade domes, airport, cable car, cruise ship, Marina Bay Sands, Gardens by the Bay trees, and one of a looping roof I could not identify.

**System logo.** Yellow, two interlocking folded arrows forming a wave, 1.74 times as wide as high. On its own at older entrances. Inside a yellow outlined capsule with MRT on the yellow right half at new ones.

## Hanging direction boards

Black box, lit from behind, hung on two dark tubes. Clear height below about 2.7 m (photo). Height about 0.5 m, length 2 to 4 m (photo). One line of symbols. Arrow at the outer end on the side it points to, then line capsules, then exit tiles, then the bus tile. A thin vertical rule separates two directions. Almost no words.

Measured on the wall board at Woodlands: 4.0 m by 0.52 m, underside at 2.7 m, taking the middle of the maps below it to be 1.5 m above the floor. Capsules 0.9 H wide by 0.55 H high, exit tile for a range 1.0 H by 0.55 H.

Old board: dark green box with a thin aluminium edge, several lines of text up to five deep, each with its own arrow, thin white rules between directions, line name in its coloured bar with a train front. Example at Tampines: Bus Interchanges, Downtown Line, Ticketing Service Centre, Toilet, Tampines Mall.

## Posts at the foot of escalators

Black post about 0.45 m wide and 2.6 m high (photo), with a flag sticking out from the top. On the post: WAY OUT tile, toilets, and passenger service symbols, one above the other from the top. On the flag: escalator symbol and WAY OUT or exit tiles. Below the flag hangs the green EXIT box with its direction arrow.

## Yellow exit panel

Full-height yellow panel on the wall at the start of each exit passage, about 0.9 m by 2.9 m (photo; LTA's drawing gives a height 3.3 times the width). Large doorway with the number at eye level, street name in small black text under it. Some have "Exit" above the doorway.

## Wall board with exits

A black panel 1.2 m wide, with rows 0.22 m high separated by white lines. Each row: arrow, the word Exit in yellow, exit tile, then the street or place in white. Rows for the left have the arrow at the left edge, rows for the right are mirrored. Bus stops are a small green bus with the five-digit stop number on white. LTA's exit data gives one to three names per exit, use the first.

Old version: exit letter in a white outlined square, then up to five place names in one column.

## Maps

Set of three in a black frame on the wall, or free-standing on the platform and at the entrance. At Woodlands the frames are 1.7 m square with the centre at 1.5 m (photo).
- System map: black header with the logo and "System Map", pale blue sea, white island, Circle Line drawn as a true circle, legend below.
- Locality map: black header, pale lilac and green streets and blocks, yellow legend strip, dashed circle for walking distance.
- Exit directory: 0.5 m wide, same height, black header, yellow body, places in alphabetical order on the left with thin rules, exit tiles on the right, bus stops, taxi and pick-up in a table at the bottom.

## Platform

**Door band (new).** From LTA's drawing for Outram Park, RE:think page 48. The band repeats once per door. Panel over the door: black, as wide as the door opening, with the code capsule (0.77 of the band height wide, 0.5 high) and to its right the English name with capitals 0.22 high, then Chinese and Tamil at 0.12. Left panel: white, line map. Right panel: white, terminus name, its code, a round black arrow, then the platform letter in white on a line-coloured square with a white bar under the letter. A strip in the line colour, 0.09 of the band height, runs under all of it. The drawing is not to scale, so take the band as 0.65 to 0.7 m high (photo).

In photographs the arrow disc is in the line colour, not black. Newer DTL and NSL bands are the same with blue and red strips. On NSL and EWL the band sits on the brushed steel door frame. The outdoor stations have half-height doors and no band. There the name is on hanging boards and on the gate panels.

**Line map.** One thick line in the line colour, stations as small capsules, names at 45 degrees above. Stations already passed are faded to about 25 percent. This station is a black box with white text. Interchange codes stack below. CCL maps show travel direction with arrows and split at Promenade: solid is the shorter way round, faded is the longer.

**Hanging screens.** Black box about 0.9 m by 0.55 m on one or two tubes (photo). TEL: black, platform letter at top left, time at top right, terminus capsule large in the middle with the name under it, minutes, and a smaller next-train line below. DTL: blue background, "Bukit Panjang" or terminus with minutes. NEL: purple. CCL: black, "Clockwise" in white or "Anticlockwise" in yellow, then "via" or "ends at", the capsule and the station. NSL and EWL: green or red text on black. LRT: grey box with a clock and an amber dot display.

**Numbered service discs.** Older signs and screens number each direction in a coloured disc: EWL 1 and 2, NSL 4 and 5, NEL 6 and 7, CCL 8, 9 and 10, DTL 11 and 12, TEL 13 and 14. New signs drop them for the terminus code.

**Stickers on the doors.** Round mark with two triangles pointing apart, one on each leaf at about 1.3 m (LTA's drawing). Yellow notices about 0.15 m high at hand level. Blue header sticker "Priority Boarding" with wheelchair, stick, stroller and pregnant figures over the doors nearest the train's wheelchair space. Door number on a small plate at the top of the frame.

## Floor

- Queue lines: red bands about 0.1 m wide (photo) that run out from each door post at 45 degrees, then parallel to the edge, with arrowheads towards the door. Green arrow in the middle of the door pointing away from it. Braddell has the full set. CCL has a honeycomb of red lines filling the strip between doors. TEL and DTL Stage 3 have few or none, their dark granite blocks mark the door.
- Blue floor panel, about 1 m square, white wheelchair and "Priority Boarding", in front of the matching doors.
- Tactile path: underground it is steel, three thin parallel bars about 0.3 m across in total for the path and a square of dots at turns and at stairs, lift and gate. Elevated stations have a yellow line at the platform edge and a strip of dots or bars behind it.
- Yellow line: only where there are open edges or half-height doors, about 0.1 m wide (guess).
- Stairs: a dark or yellow strip on each nosing.

## Entrance

**Name beam (new).** Rainforest Green box across the opening. Height to length is 1 to 8.5 for a typical one, longer is fine. From left to right in fractions of H: logo capsule 1.34 wide by 0.55 high, code capsule and name in the middle as one group, exit tile 0.74 by 0.66 at the right end. Capitals of the name are 0.40 H. Height about 0.6 m (photo).

**Name beam (2013 to 2019, DTL Stages 2 and 3, refitted NSL and EWL).** Same green. Logo without a capsule 1.09 wide by 0.61 high, white train front with MRT under it, name, then the code capsule after the name. The exit letter is a yellow tile 0.92 by 0.88 at the right end, or a plain yellow letter at the far left. LRT stations have a second, narrower train front marked LRT.

**Logo on the roof or lift tower (TEL).** Green rounded box with the yellow logo, standing up from the roof, about 1.2 m (photo).

**Totem (older stations).** Grey-white post about 0.6 m wide and 3 m high (photo). From the top: blue-green square with the yellow logo, small notices, dark band with the station name, then a yellow board listing lines and exits. City Hall has one.

**Poster at the entrance.** New: yellow top with the exit letter, black band with code and name in three languages, line-coloured strip, white table of first and last trains. Old: pale green with the letter in a dark square, dark blue name block, red line bar, times, small map.

**Street finger signs.** Green plate on a pole: logo and train front on top, then one row per station with an arrow, name, distance in metres, code capsule and a wheelchair symbol.

## Gates

- SMRT and SBS Transit, current: slim stainless pedestals, blue sloping reader on top, flaps in clear blue plastic.
- TEL and newest: same body, turquoise top and flaps, green arrow or red cross on the end face, one indigo post at the wide gate with wheelchair, stroller and heart symbols.
- Older ones with red triangular flaps are history. The Tuas Link and Little India photographs that show them are old.
- Overhead: a dark beam or board across the gate line with a white arrow or a red cross per gate at some stations, and two or three screens above the paid side.

## Passenger service and ticket machines

Orange-red band with a white symbol and "Passenger Service" along the top of the glass counter. Turquoise band with "Ticketing Service Kiosks" along a brushed steel recess, with three turquoise and black machines on steel feet, numbered 1, 2, 3 above. "Ticketing Service Centre" is a glass room with the same turquoise band.

## Not found

LTA's sign manual is not public. Exact sizes, letter heights in millimetres and mounting heights are therefore measured from photographs. No dimension was found for queue lines, tactile bars or totems.

## Photographs and drawings looked at

In `ref/signs/`: wf-1 (Woodlands wall board, best single reference), wf-9b and wf-12 to wf-14, wf-6 to wf-8, wf-10, wf-11, wf-15, wf-16, wf-20a (redrawn signs by Nurafian Zulkifli), wf-22 and wf-25 (his proposals), rice-2 to rice-4, lta-concourse and lta-dyk (LTA posters), ccw-1 to ccw-6 and ltg-1 to ltg-3 (Circle Line signs, 2026), ms-1 to ms-5, ccj-*, sgt-* (screens on every line), Label_of_Beauty_World, Label_in_Chinatown, Label_of_DTL_in_Bugis, Circle_Line_station_board, Singapore_MRT-City-Hall-Station-01 (totem), Singapore_MRT_signage_01-12-2024 (street sign), Mrt-safety-sign, Old_Directional_Sign_at_Tanjong_Pagar, Sungei_Bedok_MRT_Station_DTL_Platform_B, TE24_Katong_Park.

In `ref/fittings/`: DT1 and DT2 platforms with new bands, CC28 Telok Blangah and NS18 Braddell (door bands and floor lines), TE18 Maxwell platform, concourse, kiosks and ticket centre, Hume concourse and gates, TE26 Marine Parade concourse, NE18 Punggol Coast, EW1 Pasir Ris, EW2 Tampines, 1G_faregate, Thales_ticket_barriers.

## Sources

- LTA, RE:think (2019), pages 28 and 46 to 49: https://www.lta.gov.sg/content/dam/ltagov/who_we_are/statistics_and_publications/books/pdf/REthink_190918web.pdf
- LTA on wayfinding: https://www.lta.gov.sg/content/ltagov/en/getting_around/public_transport/a_better_public_transport_experience/wayfinding.html
- LTA factsheet of 24 January 2026, trial digital signs at Serangoon
- Interviews with Samuel Lim, who led the 2019 design: https://eyeondesign.aiga.org/one-designers-quest-to-redesign-singapores-subway-signage/ and https://www.lasalle.edu.sg/features/conversation-samuel-lim-redesigning-singapores-subway-signage
- https://nurafianzulkifli.github.io/nrfz-dev/blog/wayfind.html
- https://mothership.sg/2019/12/lta-new-map
- https://en.wikipedia.org/wiki/Stroudley_(typeface)
