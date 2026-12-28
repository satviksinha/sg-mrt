# Exits, station shells and street furniture

Code: `js/parts/exits.js` (entrances and bridge covers), `js/parts/shells.js` (elevated and LRT stations from outside), `js/parts/street.js` (street furniture), `js/parts/exit-info.js` (plain numbers and names, no three.js, runs in node). `exits.js` re-exports all of them.

Benches: `lab.html?part=exits` shows every entrance in a row. `&style=timber` shows one, `&slug=maxwell&code=1` a real exit in its own colours, `&street=1` the street furniture. `lab.html?part=shells` shows every roof family. `&f=ribs` shows one, `&slug=kallang` a station's colours on a sample plan, `&plan=kallang,cove` the real plans with their bridges, `&far=1` the light version. Add `&weather=dusk` to any of them. Name boards need `await prepare(slug)` from `signs.js` first.

## Entrances

`entrance(k, { style, slug, code, codes, w, well, plinth, look, dress, link })` returns `{ plinth, front, side, back, steps, reach, clear, foot }`.

- The origin is the top of the flight and people arrive walking towards +x. y = 0 is the landing. The pavement is at y = -plinth.
- Set the top of the flight to ground + `entranceInfo(style).plinth`. If the flight ends at pavement height, pass `plinth: 0` and no steps are drawn.
- `w` is the width of the flight (5.6 m) and `well` the length of the hole behind the origin. Wells from 4.6 to 7.2 m were tested: nothing stands in the flight in any style.
- It draws the steps, the 1 in 12 ramp, plinth, walls, roof, shutter box, board, lift housing where the style has one, bicycle racks, planting and the logo post. It does not draw the flight, the escalators or the hole.
- It marks `exit`, and `lift-housing` where there is one. The lift housing is only an outside: the plan does not run a lift up to it.
- `styleFor(slug, code, line)` picks the style. `EXIT_LOOK` holds the colours by station, or by `'slug:code'` for one exit.

| Style | Copied from | What it looks like | Landing above pavement, m |
|---|---|---|---|
| `atrium` | Toa Payoh A and B | no roof of its own: a covered hall on round columns, with a round yellow ceiling over the stairs | 0 |
| `wedge` | Toa Payoh D | small pavilion under a thick white wedge that slopes up to the street, yellow walls inside | 0.6 |
| `panel-pavilion` | Somerset A | white panelled pavilion with a dark blue soffit | 0.45 |
| `brick` | Braddell A to C | red-brown brick, grey grid windows, deep flat white roof edge | 0.6 |
| `truss` | City Hall B | broad flat canopy of grey tubular space truss on columns out to the sides, granite steps and bollards | 0.75 |
| `colonial` | Raffles Place A and B | white front of the old John Little building: broad gable with shoulders, panels and finials on square piers, glass above the way in | 0.6 |
| `glass-box` | Orchard Road, Promenade A, Buona Vista, Caldecott 1, Bras Basah, Bayfront B | glass box, thin flat roof | 0.6 |
| `black-fold` | Orchard 13 | dark stone box with steep folded roof planes and a logo sign on top | 0.45 |
| `cream-hip` | Bugis A, Lavender | low cream pavilion, round corner columns, dark louvres, light hipped roof | 0.75 |
| `bubble` | Marina Bay 2 | branching grey tubes carrying clear air cushions, glass lift tower | 0.6 |
| `dark-fold` | Marina South Pier B | big folded roof with a grey slatted soffit on dark square columns | 0.45 |
| `glass-drum` | Dhoby Ghaut E | curved glass front above wide granite steps, round white columns | 0.9 |
| `hall` | Newton B, Dhoby Ghaut, Woodlands 6 and 7 | open pavilion, white grid ceiling on round white columns | 0.45 |
| `arch-glass` | Boon Keng A | long arched glass canopy on white tubes | 0.6 |
| `street-arch` | Chinatown A | tall arched glass canopy on fat white columns down the middle of Pagoda Street, 1 in 12 ramp instead of steps, shophouse fronts on both sides | 0.6 |
| `rust-wedge` | Tanjong Pagar A | rust-brown steel box, low on one side and tall on the other, white underside, leaning rust wall beside the stairs | 0.15 |
| `terminal` | Changi Airport A and B | a bay of the terminal hall: tan and black floor, pale ceiling with small lamps, glass wall with raking columns, black hanging signs | 0.15 |
| `wave` | Clarke Quay A | dark green roof with a red edge, rising to a teal roll, white ribbed underside, leaning grey posts, stone walls | 0.75 |
| `curve` | Kovan C | curved aluminium roof on fat round steel columns over wide steps | 1.05 |
| `stone-eaves` | Farrer Park G | rough grey granite walls under a dark green metal roof edge | 0.75 |
| `flat-white` | Outram Park (2003), Paya Lebar (Circle Line) | flat white slab on slim columns over black granite | 0.75 |
| `portico` | Little India A | low portico over broad steps, ribbed side walls | 0.9 |
| `saucer` | Hougang A | round disc roof like a flying saucer over a wide flight of steps | 1.2 |
| `tents` | Buangkok A | white fabric humps stretched on steel, fat white columns | 0.75 |
| `cube` | Serangoon A to D | white concrete wedge caught in a big open cube frame, yellow or red | 0.75 |
| `tree` | Bartley A, Serangoon E | white steel tree columns under a glass and steel roof | 0.3 |
| `white-portal` | Woodleigh A and B | white portal with a curved zinc and louvre canopy | 0.6 |
| `skylight` | Haw Par Villa, Pasir Panjang, Labrador Park, Telok Blangah, Kent Ridge, Farrer Road, MacPherson | flat roof with a slatted skylight, red inner edge, wide grey steps | 1.05 |
| `plate` | Lorong Chuan B, Marymount A | thin plate roof tilted up over a glass box, dark louvres | 0.75 |
| `kite` | Keppel 1 | folded pale metal roof like a paper plane, timber-look soffit, slim white posts | 0.75 |
| `leaning` | Mountbatten A and B (a pale stone wedge that climbs to the street), Dakota A, Tai Seng A, Nicoll Highway (tall leaning box in pale square panels) | 0.9 |
| `oval` | one-north A | oval glazed ring with white fins above wide grey steps | 0.9 |
| `dome` | Cantonment 1 | round drum, pale green dome, wide dark brim | 1.05 |
| `horn` | Stadium A | very wide flared dark ribbed opening for match crowds | 0.6 |
| `raking-glass` | Prince Edward Road 1 | clear glass box with leaning dark steel columns above wide steps | 1.35 |
| `small-portal` | Esplanade C, Holland Village | small steel portal, granite steps, flag post | 0.9 |
| `dtl-rake` | Bukit Panjang A and B, Downtown C | raking flat canopy, navy glass corner posts, slats in charcoal and blues | 0.9 |
| `louvre-hall` | Bedok North B | long house in brown louvres, roof sloping down over the flights, a door in each long side, covered hall in front | 0.15 |
| `terracotta` | Cashew A, Mattar, Expo A | low building in orange terracotta panels, grey flat canopy, logo on top | 0.45 |
| `tower` | Hillview, Hume, King Albert Park, Bright Hill | tall ribbed or stone box beside a long glazed hall | 0.3 |
| `folded` | Beauty World B, Tan Kah Kee A | slanted concrete walls, triangular windows, tilted canopy | 0.9 |
| `big-hall` | Sixth Avenue A, Kaki Bukit, Bedok Reservoir, Tampines West and East | open hall behind steps, square columns, coloured tile wall | 1.05 |
| `bands` | Newton C | curved glass under a floating ring of upright grey-green fins, gold logo on top | 0.6 |
| `ellipse` | Telok Ayer, Chinatown F and G, Rochor B | oval glazed pavilion | 0.75 |
| `lattice` | Jalan Besar, Ubi, Bendemeer, Geylang Bahru, Woodlands South | stone walls with a patterned metal screen, flat white roof | 0.9 |
| `white-frame` | Botanic Gardens B, Fort Canning A, Downtown | long transparent box in a slim white frame | 0.9 |
| `rib-shell` | Tampines E | tube of curved white ribs with orange end panels | 0.45 |
| `timber` | Woodlands North 2, Woodlands 1 to 5 | tall glass, raking roof with a deep timber-look soffit, branching white columns | 0.6 |
| `fan` | Gardens by the Bay 1 | thirteen grey blades spread from the door like a folding fan, the middle one highest, tan panels underneath | 0.15 |
| `stone-tower` | Woodlands North 1, Springleaf, Lentor, Maxwell, Bayshore | stone box and canopy beside a glass lift tower with the logo | 0.75 |
| `louvre` | Upper Thomson, Havelock, Stevens 4 and 5, Katong Park | long flat roof on brown posts, horizontal louvre screens | 0.75 |
| `facet` | Napier | faceted canopy, green and white underside, perforated green screens, planted walls | 0.9 |
| `white-box` | Great World, Caldecott 2 to 4, Shenton Way, Marina Bay 3, Marine Parade | white stone portal, flat canopy, tall glass | 0.75 |
| `corner-block` | Telok Ayer A | two-storey corner building, white frame with dark panels and a gold logo | 0.3 |
| `chequer` | Bedok South | long dark hall behind yellow, orange and grey panels, level with the pavement | 0.15 |
| `portal` | Exits inside malls and towers | a framed opening with folding shutter and name board, no canopy of its own | 0.15 |

## Bridges and covered walks

`exitCovers(k, plan, { detail, walk })` draws roofs, posts, side beams and rails over levels of kind `bridge` and `walkway`, the roof over the street stairs of a raised concourse, and the bridge columns. Rails and posts stop where two bridges meet. Bridge rails have no obstacle of their own, because the station builder places obstacles along the edge of the floor.

## Elevated and LRT shells

`elevatedShell(k, plan, { detail: 'near' | 'far', dress })` and `lrtShell(...)`. Each one draws only its own kind of platform, so call both at an interchange.

The shell draws:

- roof, soffit, platform lights and the coloured beams over the platform edges
- all roof columns that stand on elevated platforms (the inside builder skips `plan.columns` there)
- the track deck to 6 m past the platform ends, with parapets, railings or noise walls
- outer walls of side platforms, end blocks and the piers
- outer faces of the concourse walls, the reveals and lintels of the openings, name boards, porch and outside steps
- the underside and columns of a raised concourse, and the roof over any part of the concourse that sticks out from under the deck
- totem, bicycle rack and exit post beside each street opening (`dress: false` leaves them out)

It does not draw platform slabs, concourse floors, rails, inner wall faces, stairs, escalators or gates. `shellOpenings(plan)` lists the openings so the inside builder can leave the same gaps. Piers, posts and racks move aside or are left out where a planned walk passes.

The far version stays under 3,000 triangles. The highest of all 82 real plans is Simei at 2,738.

| Family | What it looks like | Stations |
|---|---|---|
| `ribs` | white parabolic canopy on 25 precast ribs, "caterpillar" (Kallang to Pasir Ris, 1989) | Pasir Ris, Tampines, Simei, Bedok, Kembangan, Paya Lebar, Aljunied, Kallang |
| `twinvault` | two cream barrel vaults side by side and a lower grey roof over the new platform (Tanah Merah) | Tanah Merah |
| `tile` | orange clay-tile gable with raised ridge vents (Bukit Batok, Yishun, Khatib, Boon Lay, 1988 to 1990) | Bukit Batok, Bukit Gombak, Choa Chu Kang, Yishun, Khatib, Boon Lay |
| `chinese` | curved two-tier roof with red rafters (Chinese Garden, Lakeside) | Chinese Garden, Lakeside |
| `malay` | Minangkabau roof with horned gables (Eunos) | Eunos |
| `kampung` | low metal gable with an open truss at each end (Woodlands extension, 1996) | Yew Tee, Kranji, Marsiling, Admiralty, Sembawang |
| `barrel` | silver circular vault (Woodlands) | Woodlands |
| `slab` | flat concrete roof, brown sloping parapets (Yio Chu Kang, Ang Mo Kio, 1987) | Yio Chu Kang, Ang Mo Kio |
| `monitors` | flat roof with louvred boxes and coloured slatted eaves (Redhill to Clementi, 1988) | Redhill, Queenstown, Commonwealth, Buona Vista, Clementi |
| `arch` | one long shallow silver arch on leaning columns (Dover, 2001) | Dover |
| `lattice` | steel lattice vault in bays (Pioneer, Joo Koon, 2009) | Pioneer, Joo Koon |
| `scales` | silver vault with a saw-tooth skirt in the station colour (Gul Circle to Tuas Link, 2017) | Gul Circle, Tuas Crescent, Tuas West Road, Tuas Link |
| `ship` | swept roof with upturned ends, white bulging band (Canberra, 2019) | Canberra |
| `disc` | steel disc over a titanium blade (Expo, 2001) | Expo |
| `lid` | flat red space-frame lid over three islands (Jurong East) | Jurong East |
| `hip` | low hipped roof with a lantern (Bishan) | Bishan |
| `lrt-bp` | navy segmental arch, cream box, slanted stair wings (Bukit Panjang LRT, 1999) | every other Bukit Panjang LRT station |
| `lrt-sk` | pale barrel on teal beams, island platform (Sengkang LRT, 2003) | every other Sengkang LRT station |
| `lrt-pg` | pale barrel on green beams, island platform (Punggol LRT, 2005) | every other Punggol LRT station |
| `lrt-hub` | large white truss roof (Sengkang and Punggol interchanges) | Sengkang, Punggol |

## Dimensions and where they come from

| What | Value | Source |
|---|---|---|
| Step | 0.15 m rise, 0.30 m tread | counted in photographs against rail heights, usual public stair |
| Landing height | 0.15 to 1.35 m | steps counted in photographs, times 0.15 m |
| Kallang to Pasir Ris roof | 25 precast ribs at 6.25 m | paper abstract on the canopy (rpsonline P243) |
| Same stations, heights | concourse 1 m above the street, platform 8.5 m above that | `data/facts/EW.json` |
| Expo | 40 m disc, 130 m long roof | Wikipedia and Foster + Partners. Other pages say 38 to 38.7 m and 200 m |
| Dover | roof up to 21 m above the street, V columns | `data/facts/EW.json` |
| Tuas Link | concourse above the platforms, 16 m up | `data/facts/EW.json` |
| Khatib to Bukit Batok | "kampong style" roofs | Wikipedia, "Art and architecture on the MRT" |

Everything else about shape was judged by eye from photographs in `ref/exits` and `ref/<slug>`. The photographs in `ref/exits` are from Wikimedia Commons and keep their file names, so each can be looked up there. They are for looking only and are not part of the page.

Checked side by side with a photograph of the same exit: Woodlands North 1, Woodlands 5, Woodlands South 1, Springleaf 2, Mayflower 4, Bright Hill 1, Upper Thomson 3, Caldecott 4 and A, Napier 1, Great World 2, Gardens by the Bay 1, Bedok South 5, Promenade C, Mountbatten A and B, Holland Village C, Bayfront A, Newton C, Downtown C, Telok Ayer A.

Rebuilt on 24 December 2026 after a review, each against its photograph: Tanjong Pagar A, Jurong East A, Gardens by the Bay 1, Changi Airport A and B (one photograph, Terminal 3), Chinatown A, Raffles Place A, Clarke Quay A, City Hall B, Stadium A. The other famous exits were looked at again and left as they were, apart from a gold mark on the glass of Dhoby Ghaut E. Exit letters and numbers at all twelve famous stations agree with `data/network.json`.

## Which way a door faces
25 doors had a building within 14 m straight ahead (rays from the door against the mapped buildings). Compared with photos, the place the photographer stood (Commons coordinates), the stairs in OpenStreetMap and the street map.

| Exit | Now opens to | Evidence |
|---|---|---|
| Telok Ayer A | Cross Street, door 14 m from the mapped point | photo |
| Rochor B | the crossing on Perak Road | photo |
| Bencoolen A | Bencoolen Street, lane on its left | photo |
| Esplanade C | the junction with Raffles Boulevard, along Nicoll Highway | photo, camera position |
| Beauty World A | north, end of its shell | camera position |
| Tampines East C | south, end of its shell | photo |
| Outram Park 5 | the round lobby under the police complex | photo of the old Exit G, mapped stairs |
| Botanic Gardens B | east, along Bukit Timah Road, 16 m from the mapped point | photos, camera position |
| Springleaf 1 | south, over Thong Soon Green, 17 m from the mapped point | photo |
| Springleaf 2 | north, to Thong Soon Road | photo. A second photo shows a door at the south end too, not built |
| Joo Koon A, B | west, stairs along the road, 20 and 13 m from the mapped point | mapped stairs, photos |
| Buona Vista D | the covered walk on the road side | mapped walk |
| Raffles Place M | the square | street map only |
| Tuas Crescent A | along Pioneer Road | street map only, one of two ways guessed |
| Orchard Boulevard 1 | south along Grange Road | street map only, one of two ways guessed |

Springleaf 2 and Joo Koon A were not among the 25: the page had cut the buildings away in front of them.

Left as they were, since they do open to a lane, a mall or a forecourt: Geylang Bahru B (photo: the road is behind it), Farrer Park B (covered walk to the next building), Admiralty D, Jurong East C, Yew Tee D, Marsiling A and D, Tampines B, Bukit Panjang D, Bishan A and B.

### Second round: walls the page had cut away

The page cuts mapped buildings back to make room for an exit, so a door can face a wall that is no longer drawn. 30 doors stood outside a mapped building with one of its walls within 14 m ahead. `node tools/exit_faces.mjs` lists them, and the doors with a wall still drawn.

| Exit | Now opens to | Evidence |
|---|---|---|
| Telok Ayer B | north-east along Telok Ayer Street, house along the kerb | photos, camera position |
| Tanjong Pagar D | south-west along Anson Road, road on its left as you go in | photo |
| Great World 1 | the river promenade, 8 m further out, at the wall of the station house | photos, camera position, mapped path |
| Farrer Park F | the lawn on Race Course Road | photos. The real door is in the long side of a house that runs north to south; ours runs the other way |
| Farrer Park G | Serangoon Road | photos, mapped path. Same difference as F |
| Pioneer A | east, stair along the road | mapped stairs, photo |
| Pioneer B | east, stair along the road, 12 m from the mapped point | mapped stairs. Not on the list, but the map shows the same fault |
| Dhoby Ghaut B | Orchard Road | photo, camera position |
| Marine Parade 1 | north-east, the square; door in the middle of the end wall | photo, mapped stairs |
| Prince Edward Road 1 | Shenton Way | photos. The real house is long and lies along the road |
| Chinatown C | north-west end of the covered mall | photos. The real landing has steps on more than one side |
| Chinatown D | north-west along Upper Cross Street, house on the pavement instead of on the road | photos, mapped house. The real door is in the side towards People's Park Centre |
| Esplanade F | Bras Basah Road | photos, mapped path |
| Telok Ayer C | Cross Street | mapped path only. Turned because the stairs of B now pass there |
| Raffles Place I | south-east along Finlayson Green, 5 m off the road | mapped stairs and path only |
| Lentor 1 | Lentor Drive, 10 m further out | mapped path only |

Left as they were:

- Lavender A: the photos show the escalators going down towards Kallang Road, with the covered link on the left and the garden on the right, so the door does face the ICA building. The real roof is also open to both sides; ours is not.
- City Hall A: the mapped stairs run 20 degrees off ours, not corrected.
- Doors into a building, by name and map, no photo: Raffles Place K, Expo F, Tanjong Pagar H, Orchard 9, Bugis E (a path to Rochor Road is mapped as well, so this one is a guess). Bishan E (photos, inside Junction 8).
- Street-level exits, where the direction is the end of the covered walk and there is no option to turn it: Tanah Merah 1, Sengkang B, Bedok B and C, Admiralty B, Bukit Panjang C, Yew Tee B. Bedok B is wrong: the photographers stood to its east, ours opens to the west, and the real one comes up from an underpass. Not fixed.

Raffles Place F moved 3 m as a side effect. All other exits stand where they stood.

### Exits more than 10 m from their mapped point

`node tools/check_plans.mjs --all` notes nine. Seven were moved by hand for the reasons above, and the note now says so: Outram Park 5 (12 m), Joo Koon A and B (20 and 13 m), Botanic Gardens B (16 m), Telok Ayer A (14 m), Springleaf 1 (17 m), Pioneer B (12 m). Expo B (22 m) and Orchard Boulevard 2 (13 m) are older and come from the planner.

## Exits that are not entrances on the street

Kinds and tables: stations.md, "Exit kinds". Audit of all exits: `data/audit/`. State of December 2026.

**Jurong East.** Hall and gates on Level 2. C is a covered link at Level 2 into JEM, D one into Westgate (sure). The escalators and stairs of A closed on 18 December 2022 for the Jurong Region Line works; what is left is a lift and a fenced works walkway to the east (likely; its course is a guess). B is a covered footbridge at Level 2 towards the bus interchange, along the line OpenStreetMap has (likely). No entrance hall stands on the ground any more; `eastHall()` in js/parts/exits.js is unused.

**King Albert Park, Sixth Avenue, Tan Kah Kee.** B is the far landing of the overhead bridge beside A (sure). Bridge and flights follow OpenStreetMap; heights are ours (5.7 m over the higher end). A stands at its mapped entrance and faces Bukit Timah Road.

**Punggol.** A to D are doors of the two ground halls onto covered pavements, at the mapped places. Photos show pavement and a drop-off road between hall and Waterway Point, so no door opens into the mall.

**Bayfront E** has been shut since 24 October 2026: roller shutter down, with a notice. The wording of the notice is ours.

**Rooms.** Name over the doors from the map or the operator. Everything behind the doors is made up: shop names, layout, colours, depth. Doors lie on the mapped wall nearest to the LTA point; below ground the wall is a guess, because maps only show the outline above.

**Looks changed after photos** (nearest style we have, not a portrait): Promenade B, Clarke Quay B, HarbourFront C, Chinatown C D E, Little India E, Farrer Park C H, Esplanade F, Telok Ayer C, Hougang B C, Buangkok A C.

**Guesses.** Woodleigh E (one corner of the mall known), Upper Changi E (end of the link from the map), Punggol Coast 2 and HarbourFront E (no outline on the map, door at the LTA point), the depth of all rooms.

**Built from the audit in the last round** (how: stations.md, "Gates on a landing" and "More than one way from an exit").
- Bukit Panjang LRT C and D and Sam Kee D leave from a landing with gates of its own. So does Choa Chu Kang E.
- Great World 3 has the bridge over Kim Seng Road into the mall as well as its entrance. Cashew A has the covered bridge of 2025 over Upper Bukit Timah Road, Orchard Boulevard 1 the footbridge over Grange Road beside it. All three follow OpenStreetMap. The lift at Cashew is a guess.
- Changi Airport A and B: gates at both ends of the platform floor, A for Terminal 2 and B for Terminal 3, and a floor with the terminal door above each. The height of those floors is a guess.
- Bugis: the East West hall is on B1 and the Downtown hall on B2, with a second way between them outside the gates. E is drawn on B2; it is on B1 in reality, but the walk there would be 150 m in our plan.
- Serangoon G and H both reach nex on Basement 2, on one floor. The door of H stands 5 m past the mapped one.
- Woodlands 4 also leads to the bus interchange.
- Toa Payoh A and B come up inside the hall of the bus interchange (`atrium`). The size of its ceiling is a guess.
- Bukit Batok D is a level walk and then stairs down to the lower street, with a lift. Ours has fewer steps than the 33 in reality.
- Dhoby Ghaut C joins the public underpass between Plaza Singapura and Istana Park. It has stairs to the pavement at both ends, where OpenStreetMap has them (`C` and `C-2`, both with the letter C). There is no other way up.
- Buangkok C has escalators only. At such exits the visitor starts in front of the one that goes down, not before the rail between the two.
- Broad steps: ten ground halls now stand .95 m above the pavement, with four to ten steps across the opening of the exits the audit names (`BROAD` in known.js): Tampines B C, Pasir Ris B, Eunos A B, Paya Lebar A, Kallang A B, Chinese Garden B, Lakeside A, Boon Lay A D, Canberra D, Khatib A C. Bukit Gombak C and Sembawang B have three low steps. .95 m fits the photos of Tampines, Kallang and Lakeside; for the others it is a guess. The opening is 6.4 m wide everywhere. The ramps beside the steps are not built. The other exits of these halls slope down along their covered walk. Where the walk is too short for that they have steps too, which nobody checked: Chinese Garden A, Canberra B.
- Bishan A, B, C and Bangkit A had a slope or a block of steps that did not meet the pavement. They have steps of the right height now.
- Five light rail bridges go on: Cheng Lim B, Tongkang A, Oasis A, Samudera A, Thanggam A. That the gate to Tongkang Depot is shut is a guess.

**Not built, and why.**
- Orchard Boulevard 2 and Tanjong Katong 1: the mapped houses stand over the ticket hall. Stairs would have to cross the paid hall in the air. Ours stand 13 m and 18 m to the side.
- Bukit Panjang DTL-C, Upper Changi E1: no position found. (Kent Ridge E: found, see "Kent Ridge".)
- Woodlands North: the link to the Johor Bahru rail terminal is built but shut, and its place is not on the map.
- Xilin, Sungei Bedok and Bedok South open on 26 December 2026 and are shown as open.

## Places and directions, after the audit

State of 24 December 2026. What became of each audit entry: docs/audit/RESULT.md (`node tools/audit_result.mjs`).

**The rule.** An exit moves to a new place only when the mapped entrance house, the mapped stairs and the footpaths agree on it. The LTA point alone does not outvote them. A single source is not enough for a move, and never for one over 60 m. For the direction a photograph comes first, then the end of the house where the path arrives. Directions that a photograph proved earlier were kept.

**The chain.** `tools/mapped_doors.py` reads the entrance nodes of OpenStreetMap with their house, paths and stairs (`data/raw/doors.json`; 478 exits have a node, 312 a house). `tools/places.py` holds the table read off the maps by hand, with a reason for each row, and puts each door on the wall of its house. `node tools/apply_places.mjs` tries the turns and offsets of the planner and writes `js/station/places.js`: 110 doors and 46 light rail stairs. Most land within 3 m; Bright Hill 1 is 4.2 m off.

- `KEEP` in known.js pins the neighbours that would have turned: Woodlands 6, Geylang Bahru B, Bendemeer B, Woodlands South 5.
- `SETS` in known.js: exits with stairs only (Rochor B, Hume 2, Great World 3 and 5, Bukit Panjang A1, Cantonment 1, Telok Ayer C) or escalators only (Telok Ayer B, One-North D). Buangkok C has escalators only since the scale was put right.
- Serangoon B stood in the middle of the road and now stands in front of nex. Place and side are a guess. So is the side of Tanjong Rhu 1.
- Tampines East C and D open at the ends where the mapped escalators arrive. The audit asked for the west wall.
- Serangoon: the cube frames of A and D are blue and dark green (audit, from photographs).

**Sengkang and Punggol light rail.** 46 stairs run down as mapped, one on each side of the track. Six heads stand 6 to 9 m from the map, because the stairs leave the planner's bridge at its end: Rumbia B, Ranggung A, Thanggam B, Meridian B, Coral Edge B, Riviera A. The steps of Kangkar, Sam Kee and Teck Lee are not on the map. Each of the 25 stations with a stair on both sides has a street lift at each landing, 50 in all (`sideLift()` in ways-out.js). That every landing has a lift is likely, from the audit. On which side of the landing it stands is a guess. No pier stands before its doors.

**Jurong East A.** The last pier of the bridge stood 2 m before the lift. It is gone; the shaft carries that end. The doors of the lift look back to the hall, so the works walkway now starts before them, turns past the shaft on its south side and runs on to the street, between the viaduct piers. A board over the turn says where the lift is. All of this course is a guess. The board over the doors of every exit lift was drawn facing the glass and could not be read; it is turned round.

**Malls from outside.** `node tools/malls.mjs` finds the buildings of 42 malls that exits open into and writes `js/world/malls.js`. They have two floors of shop windows, large closed walls above, and their name in plain letters on up to three outside walls. Colours, window rhythm and the place and size of the names are guesses. No logos. Guoco Tower has no name on the outside: no free wall was found. CityLink Mall, ICON Link, The LINQ, Marina Bay Link Mall and the airport terminals are left out, since they have no street wall of their own or are drawn elsewhere.

## Which way one turns

State of 25 December 2026. `node tools/turns.mjs` writes `data/audit/walks.json`: for every exit the turns after the gates with their metres, the way one faces at the door, what backs it and how sure it is. `sure` is a daily rider or a photo, and covers the first turn after the gates (22 exits; 326 likely, 273 guess). `likely` means the door lies on its mapped house or stairs and the passage lies in the mapped outline of the station, or lies within 12 m of its place on an official station map (324). `guess` is the rest (291).

**What there is to compare with.** OpenStreetMap has few of our passages as lines. It has the outline of most underground stations, and those show where the halls and passages reach. `tools/outlines.py` writes them to `js/station/outlines.js`; the route finder pays extra outside them. No public station plan and no written directions gave the turns.

- **Beauty World.** The gates looked north and the walk to C went down the wrong side, with one escalator. Now the gates are at the south end. The photo from outside the gates has B on the left and A and C on the right, so coming out B is to the right and the others to the left. About 17 m to the left the passage divides: ahead and left is D, right is the long walk (92 m, then right again, 79 m) to C, with an escalator on each side of the stairs. The rider remembers the right turn as the first one after the gates; photo and map put those few metres to the left before it. Outside C stop 42151 (985) is on the right. Source: a daily rider, the photo of the board at the gates, the mapped outline. The rider confirmed on 25 December 2026: left first, then right to C.
- **Boon Keng B** faces the brick lane to the south-east (photo). Stop 60121 (985) is behind it on Serangoon Road, so one turns back.
- **Halls turned** from the shape of the outline only, without a photo: `TURNED` and `HALLS` in known.js, except Beauty World. Undecided, and left as they were: Bukit Panjang, Botanic Gardens, Little India, Bendemeer, Tampines and Tampines East (Downtown Line halls).
- **Stairs of footbridges.** At Clementi, Queenstown, Commonwealth, Dover, Gul Circle, Tuas West Road, Tuas Link A, Pioneer and Joo Koon the LTA points lie on the bridge, and our stairs came down in the road. The bridge now crosses the road and the stairs stand where they are mapped (`OVER` in tools/places.py). That the bridge leaves the hall by its side at Clementi C and D and Commonwealth C and D is a guess. Without mapped stairs, still guessed: Tuas Crescent A and B, Tuas Link B, Simei A, Buona Vista A and B, Jurong East B.
- **Doors that are a guess:** Bendemeer A (10 m north-east of the middle of the mapped house), Mayflower 7, Marine Parade 3, Great World 4 and 5, Marymount A, Hougang B, Tanjong Katong 1, Serangoon B.

**Escalators.** Every photo of a normal underground exit that shows the flight clearly has an escalator, the stairs, an escalator. That is the default now, and one escalator beside the stairs only where there is no room. Exceptions with a source are in `SETS`: Harbourfront D and Lavender A from photos, the others from mapped steps. `tools/exit_flights.py` compares ours with the 44 exits that have mapped flights; the map often has only part of them. Which escalator goes up is a guess everywhere.

**Signs.** `node tools/signs.mjs` looks from the points where people come from to the corners, the name, the code and the letter of every exit board, and lists what stands before them. It knows only the parts of the station itself, not trees, lamp posts and buses. At Beauty World C the board ran into the entrance column, which hid half the letter. Boards on covered walks now hang at the front edge of the roof. `BEFORE` in js/parts/exits.js moves single boards of bridges.

**Bus stops.** All 889 stops within 200 m of an exit on OpenStreetMap are in the model, but for Sims Ville on Sims Avenue, with name, code and shelter from the map. Of the stops at one-way roads 942 of 961 are on the left, the side the buses use. The numbers on the pole come from the tag `route_ref` of OpenStreetMap (`tools/bus_services.py` writes js/world/services.js), not from LTA. They can be out of date. A stop without the tag has none.

## Against the official station maps

The place of every exit was read by hand from 15 station maps of the operators and compared with the model. The maps belong to the operators, so they, the readings (`data/audit/maps.json`) and the two tools for them are not in the repo.

The maps show the shape of the halls and passages and where each letter leaves. They do not show the gates, the direction of the stairs only sometimes, and they are not to scale everywhere: good to about 5 to 15 m, Esplanade 9 m too far south, the Downtown half of Bugis much too short. So a map makes an exit `likely` in walks.json when the two lie within 12 m, never `sure`.

**Changed**

- **Raffles Place.** G comes up on the west side of Chulia Street (map and OpenStreetMap). J is on the east side, into the underpass to One Raffles Quay. L faces west into One Raffles Place. The door of D faces Republic Plaza.
- **HarbourFront.** The gates of the Circle Line look south, straight at VivoCity (two photos from the door; Wikipedia for the unpaid corridor round the halls). There is now a way outside the gates between the two halls. C runs along VivoCity and then turns towards Telok Blangah Road.
- **Dhoby Ghaut.** B and F moved to their mapped places, B onto its mapped stairs. G, the lift for E and F, is new.
- **Esplanade.** A goes under Nicoll Highway by the mapped path and comes up below the convention centre. F climbs towards Beach Road, G leaves at Beach Road.
- **Expo.** A, B and E moved. E has a house beside Changi South Avenue 1, reached under the road.
- **Bukit Panjang** A1 and A2 are 29 m further north. The LTA file and the map agree; OpenStreetMap, which we had, does not.
- **Tanjong Pagar.** The passages follow the mapped underground paths, which have the shape of the map: C, D and H on one passage, F, G and K on the other.
- **Woodlands** 4 stands at its mapped house and covered way, 38 m from the LTA point.

**Kept against the map**

- Raffles Place M (map: Singapore Land Tower; signs in the station, landtransportguru.net and OpenStreetMap: CIMB Plaza), L (28 m, LTA and OpenStreetMap agree), H (door in the photo), E (only a sign).
- Expo F and G: the map has the two letters the other way round. LTA, OpenStreetMap and landtransportguru.net give F to Changi City Point (south) and G to ESR BizPark (north).
- Bugis D, E and F: LTA and OpenStreetMap agree with each other. The map has E and F on the east wall of the hall, F north of E, and so do we.
- HarbourFront B: the map has a door towards HarbourFront Centre, the photo and the mapped escalators a way up to the street.
- Dhoby Ghaut E (photo, mapped escalator), C (we go on to the stairs of the underpass), Tanjong Pagar A (photo), Woodlands 1 and 5 (only signs on the map).

**Still guesses:** which end of the house of Esplanade E is the door; the way under the road to Expo E (the map shows it as a separate link by the East West Line, perhaps with gates of its own); the side to which Bukit Panjang A2 opens; Tanjong Pagar D, set between the LTA point and the map; the way Dhoby Ghaut F faces; the walks from the gates at all of them but HarbourFront E.

## Guessed in that round

- Gardens by the Bay 1: 26 m wide, 8.2 m to the underside at the front, 13 blades. Judged from people and lamp posts in the photograph.
- Tanjong Pagar A: 15 m wide, front edge from 4.7 to 6.4 m high.
- Jurong East A: the hall is 21.6 m wide, 8 m high and about 67 m long, from the ticket hall to the mapped exit. The real roof is higher; ours has to pass under the viaducts. The shop names are made up. The escalators to Level 2 in the photograph are not built.
- Changi Airport: the lobby is 5.6 m high because the building above starts at 6 m. The real hall is several storeys high. Terminal 2 has no photograph and gets the same lobby. The flights on the board are made up.
- Pagoda Street: the houses stand on the mapped plots (15 on one side, 17 on the other). Colours, shutters and signs are drawn from seven general patterns, not house by house. The shop signs are general words, not real shops.
- Raffles Place A: about 10.5 m wide. The relief in the gable is simplified.
- Stadium: how far the side walls splay (4.6 m at the foot).

## Guessed

- Every exit whose station has no photograph of that exit. It gets the style of its neighbours or of its line (`BY_LINE`).
- Overall sizes. Real pavilions are often two or three times as long as ours, because ours follow a single 5.6 m wide flight. Newton C, Mountbatten, Bright Hill and Telok Ayer A are shorter than the real buildings.
- Mayflower uses the plain glass box. Its hexagon panel wall is not modelled.
- Which side the lift housing, ramp, racks and logo post stand on.
- Position and number of openings in concourse walls beyond the exits in the plan, and the end blocks on the platforms.
- Colours, read from photographs and then greyed a little for age.
- Sizes of street furniture: bus stop, taxi stand, lamp posts, bollards, railings and covered walks are typical ones, not measured.
- Stadium A and B are planned as covered walks at street level, so the `horn` entrance is built but not used there.
- Bicycle racks and planting stand at most exits as a general habit, not from a record of each exit.

## Kent Ridge

Rebuilt on 25 December 2026. A daily passenger said our exits were wrong, and OpenStreetMap, landtransportguru.net and the two photos of exit A bear them out.

What was wrong: the hall lay 4 m too deep, so A climbed a flight that is not there; B turned eleven times; C and D were doors far from the gates; E was missing; so were the underpass and the slopes to the bus stops.

What stands there now, coming out of the north gates:

- Right: C, the food shops of the NUH Medical Centre.
- Straight on: A, level (way 439666823, a tunnel without steps), into an open forecourt. Left, steps up to the hospital. Right, the underpass below Lower Kent Ridge Road (way 1561302519). Before the underpass, left up a covered slope to the bus stop (way 1561302526). At the far end, left up a second slope to the other bus stop (way 1561302520).
- D: a door into the Medical Centre from the east side of the hall. B: a first flight, the mapped tunnel, a second flight to South Buona Vista Road. E: from that tunnel into Geneo.

One flight climbs north from the platform, as mapped, and the only lift stands towards the south end.

Ours, not measured: heights (our ground is coarse, so the forecourt lies 3.3 m below the pavement and the steps to the hospital have 22 steps, more than in the photo); the level door of Geneo (the map has an escalator there); shop names.

How it is built: `kind: 'court'` in `js/station/exit-kinds.js`, planned in `js/station/court.js`, drawn in `js/parts/court.js`. `rise` on an exit gives it two climbs, and `on: 'B'` lets another exit start from the floor between them.

## After the audit of every exit

Every exit and every change of line was compared with OpenStreetMap, the saved station maps and the station guides (49 findings on exits, and every line change). Only what a source proves was changed. The rest is in [KNOWN-GAPS.md](../KNOWN-GAPS.md).

| Station | What was wrong | What stands there now |
|---|---|---|
| HarbourFront | The escalators of both platforms climbed away from each other into two halls | They climb towards each other onto one paid floor between the lines, as in the photos and on the map (way 1131905123). The gates towards Exit C are not settled |
| Clementi C, D | Left by the side, D first, then C | Out of the end of the station to a T, one stair each way (way 876506107). A is one straight bridge |
| Clementi B | Ended at its own stair | The covered footbridge goes on over Commonwealth Avenue West (way 1099779164) |
| Commonwealth C, D | As at Clementi | The same T (way 886586886) |
| Jurong East B | Only the arm to the bus interchange | J-Walk goes on another 100 m (way 429038688), and two more stairs come down on the bus side. The mapped lift there is not built |
| MacPherson D, E | D had 15 bends and was 352 m long | One passage that parts, 3 bends (way 1561384901) |
| Bedok A, B | B climbed north into the mall | One straight passage under both roads, A at one end, B at the other |
| Toa Payoh A, B, C, D | Four walks of their own | One passage straight north, the stairs of A and B facing each other |
| Promenade B, C | Left the hall 27 m too far on | One diagonal passage that parts |
| Joo Koon A, B, C | C had a bridge of its own to a door 43 m further west | One footbridge carries both stairs and runs on into the mall |
| Gul Circle A | One stair | Two from one head, one each way along the road |
| Haw Par Villa | Gates on a long side and two banks of escalators, a guess | Gates at the north-west end, one bank beside them, the lift behind it (gate 14237984594) |
| Yishun E | A door 34 m from the mapped one | Starts beside C, goes under the station and straight east under the road. How the escalator lies in the hall is a question |
| Dover A | Ended at the stair | Goes on level into Singapore Polytechnic |
| Tanjong Pagar G | No second way to Guoco Tower | A passage to it (way 640764357) |
| Outram Park, Serangoon | Long paid walks without travellators | One each way with a walking lane between them. Outram Park's walk follows the map |

Columns under a station stood in raised walks that run along below a track (Joo Koon, Pioneer, Queenstown, Commonwealth, Dover, Tuas Crescent, Tuas West Road). They now stand beside the walk (`onBridge` in js/parts/shells.js). After moving a raised exit run `node js/world/halls.mjs` as well, so that the columns of the viaduct keep clear.

Tried and left as it was, because the hall in the model stands in the way of the mapped line: Dover B, City Hall B, Expo C, Raffles Place H and L, Tanah Merah. The rows marked likely in the audit are not done, apart from those above.

## Boards at the gates

Read off signs in photos and walk-through videos on 25 December 2026. None of the pictures are in the project. The pictures were read, not only their captions. Directions are for someone coming out.

| Station | What the pictures show | What changed |
|---|---|---|
| Paya Lebar, Circle Line gates | D left, B and C straight ahead. The caption of Fig 22 says A and E; the board in the picture reads D (left) and B | Gates at the other end, underground passages to B and C |
| Paya Lebar, East West Line gates | A straight ahead | Gates on the long side |
| Somerset | D left, A B C right | Gates on the south long side. C now stands on its mapped point, 26 m from where it was |
| Bayfront | A left, B C D right. No frame shows a second line of gates | Gates on one long side |
| Ubi | B straight ahead. A is not on the sign | Hall turned round, two escalators at B |
| Chinatown, Downtown Line gates | A C D straight ahead, G right. Arrows on the floor further on: A left, C D ahead, E right | Passage between the two halls that A, C, D and E branch from |
| Chinatown D | Three escalators, no stairs: up, up, down | Same |
| Bishan D | Long passage, stairs in the middle at its end | One long flight, no extra floor |
| Telok Ayer | A right, B left | Nothing, it matched |
| Punggol, south gates | C left, D right, with gates and sign in one frame | Boards. The walk already matched |
| Chinatown, North East Line gates | Gates in a long side of the hall. C left, E right; further on D left, E and F right. A is not seen | Gates moved to the long side; boards |
| Serangoon, North East Line gates | All gates at the far end as one comes from the Circle Line. B C H left, A D right | Gates at one end, public floor along both sides, the paid walk moved clear of exit H; boards |
| Serangoon, Circle Line gates | F left for people leaving the gates by the service centre (seen from outside the gates, so read the other way round) | Board at one line of gates. E and G follow the model |
| Outram Park, Thomson-East Coast gates | 7 and 8 left, 1 to 6 right | A line of gates of its own on the long side; a public walk to the North East Line hall (LTA lists an unpaid passage on B1). Built so since 26 December: 1 and 2 are to the right as well |
| Outram Park, East West gates | 3 to 7 left, 8 right | The same at the west end since the south corridor was built (26 December). 1 and 2 are not on the sign and follow the model, left |
| City Hall | B and D right, for people outside the gates looking in (the other sign there says MRT straight ahead) | B and D left as one comes out, as the walk had it already; boards |
| Outram Park, North East Line hall | A sign inside the gates: 1 to 4, 7 and 8 one way, 5 and 6 the other | Each line of gates names only its own exits |

- Boards over the gates carry these arrows (`ARROWS` in dress.js). E and F at Paya Lebar, E at Bayfront and A at Ubi follow the model. **At every other station all arrows on the boards over the gates still point straight ahead**, whatever the walk does.
- Escalators at the eight exits where they can be seen: the left one goes up. The model did this already, except where two or three escalators stood right of the middle (Lavender A had both going down).
- Exits opening into a basement (Somerset C and D, Paya Lebar B and F, Bukit Panjang DTL-D and others): people passing the doors rose to street level through the ceiling. `outY` in people.sim.js now keeps them on the door's floor.

## More signs and maps, 26 December 2026

- Dover: sign outside the gates, A left and B right. The gates now face that way (`HALLS`).
- Bedok North, Bendemeer, Cantonment, Great World, Bedok South: passages laid along the outline of the station, which the wall maps show the same way (`MAPPED`, `CLIMB` in known.js). Maps of Bedok North and Bendemeer were laid over our buildings with tools/map_fit.py (match 0.80 each); the other three were read by eye. Bedok North: the map shows a north and a south door at B, both built (see the end of this file). Bendemeer B: the map has its door facing north, ours faces north-east, as the street runs.
- Newton C: the drum of grey-green ribs is right, and it stands south-west of the flyover, about 44 m clear.
- Checked and left alone: Jurong East, Tanah Merah, MacPherson D and E already agree with the signs in the films.
- Not built, evidence too thin: Marsiling (the film has C on the right, but the direction the gates face is unknown), one-north (letters blurred), the two B doors of Botanic Gardens.

## Outram Park laid out again, 26 December 2026

OpenStreetMap has the station floor by floor (ways 1347519795 to 1347519897, house 172263111). In the station's own metres, s to the west and t to the north:

| Piece | Map | Model |
|---|---|---|
| Lines of gates | s 5.9 and 40.8 | s 3.4 and 44.6 |
| Escalators to the East West platform, heads | s 11 and 37 | the same |
| Escalators to the street, right above those, heads | s 11 and 37 | the same |
| Exit 2 | s 24.3, north wall | the same |
| Exit 1 | node at s 45.3, inside the house | south wall, s 31. A film shows the doors beside the hall between the heads; the exact spot is not proven |
| Exit 3 | flights 1347519863 to 865 | the same, off the public walk to the North East Line. It stood 25 m south before |
| Change to the North East Line | from the East West platform down to B3, at the east end and in the middle, then two travelators | the same line. The far end is the landing between the North East hall and platform |

- Heights: the flights up and down are both 12.3 m long on the map, so the hall lies half way between platform and street (y -6.4).
- The look of the house is from photos of 2022: grey panels and glass on the hospital side, orange-brown stone on Outram Road. Its heights, the windows and the boxes on the roof are read off the photos, not measured.
- Not right yet: our East West platform lies about 14 m further east along the line than the mapped one; our Thomson-East Coast platform about 16 m further east than the mapped one; the North East hall is on B1 where the real one is on B3.

### The Thomson-East Coast platform and its passage, later the same day

- **Depth.** The platform came up by 6.9 m, to the East West platform's level: rail 13 m under the street, the same estimate as the East West Line's. Reasons: LTA lists both on B2, and the mapped escalators from the hall are equally long (11.9 and 12.3 m). Before, it hung on a guess of 20 m made from the number of floors.
- **Tunnels.** `tools/profile3.py`: `EST`, `FIRM` (held as firmly as a published depth) and `STEEP` (Outram Park to Maxwell). The Thomson-East Coast tunnels still pass under the East West ones west of the station, 7 m apart, and over the North East ones. Maxwell's lower platform is 31 m deep (published) and only about 520 m away, so that one track climbs at up to 5.6 %. That is steeper than a real metro line would be, and it is the one new line in `network-check.txt`. Either the published 31 m is not measured to the rail, or our platform is still a little too high. The upper track stays within the usual limit.
- **The passage.** OpenStreetMap 1347519795 and 1347519802, "NEL-TEL Transfer Linkway". It runs under the Thomson-East Coast platform and along the east side to the North East Line. At its west end it meets escalators 803 and 804 from the west end of the East West platform, so it is the way between those two platforms as well. An earlier note here took 803 and 804 for escalators of the Thomson-East Coast platform. They are not: they stand on the East West platform's centre line.
- **The way down from the Thomson-East Coast platform is not mapped.** It is at the east end because a photo shows two escalators and, on their right, a stair going down before the end wall, signed to the East West Line, and because the outline of the passage leaves out the floor at s -17 to -25, under the low end of a flight that long. The west end does not fit: the outline ends at s 56 and reaches only half way across the platform there. It could be a few metres off.
- **Left out.** The short bank near the North East end (805, 840 to 842, 9 m long, about 3.6 m up or down). It means the North East paid floor lies lower than the passage. In the model both are on one level. The lifts from both platforms down to the passages are missing too.

### The south corridor and round 4, 26 December 2026

- **Outram Park.** OpenStreetMap 1347519796 has a public corridor from the way to Exit 7 east along the south side, t -23 to -33, to the walk to the North East Line. The model had left it out, so 3 to 6 could not lie left of the East West gates as the sign says. Built 9 m wide as `ways` in known.js (the map has about 10 m). Boards copied from the photos hang across the hall from each line of gates (`SPLIT` in dress.js, sign kind `split`). The board where the corridor leaves the way to Exit 7 follows from the map, no photo. The hospital mark on the real boards is left out.
- **City Hall.** The photo is taken from outside the gates. Its arrows are the other way round for someone coming out. A and C stay as they were.
- **Marsiling, not built.** Signs: D left, C right, and Woodlands Street 11 (Exit B in LTA's list) left. The map has B at the east end, D at the west end, C on the south side. Gates facing north, south or west each contradict one of the three; gates facing east fit. No picture shows the direction, so it is a question in round 4.

### The three leftovers, 26 December 2026

- **Bedok North B.** OpenStreetMap has two outlines there: a house over the flights and a covered hall west of it, with corridors through both long sides. The wall map (`ref/maps/bedok-north.jpg`) puts an arrow and a B on each long side near the west end. The flights therefore climb west and end between two doors. Before, they climbed south through the wall of that house. Style `louvre-hall`; the look is taken from the photo of its twin, Exit A. Estimates: the hall's roof (3.7 m up), columns and paving, and the passage below running north of the escalators. The two mapped buildings are left out of the street (`own` in worker.js), because the station draws them.
- **Yishun C.** The steps go down to the east at the corner of the building (way 1108973055), not to the north-west as before. Left of them, seen from the street, a terrace level with the hall and a ramp along its front (film). Lengths are estimates at 1 in 12. The columns of the platform deck stand beside the terrace.
- **Joo Koon B.** What had been noted as a slope is nearly level: against the horizon in the film the rails stay within about 10 cm. It runs left of the stairs, past the first landing, to parked bicycles, and does not join the stairs. Width (1.8 m) and length (12 m) are estimates.

## Bukit Panjang

A1 and A2 stand in one long building beside the square: a flat canopy, leaning grey bars with blue and clear panes, five steps with a ramp on their left at A1, a level door at A2, a brown stone block with the station's mark and a roof over the bridge to the LRT (js/parts/bukit-panjang.js). B and C share the panes under a tilted canopy. From photographs of 2022 to 2025 and the outlines in OpenStreetMap. The two exits called C and D of the Downtown Line are `DTL-C` and `DTL-D` in the data, because the LRT has a C and a D as well; every board shows the letter alone. The way inside is in stations.md, "Bukit Panjang, Downtown Line".

## Pasir Ris

Rebuilt on 28 December 2026 from two walk films (2022 and 10 March 2026), photographs, and the outlines in OpenStreetMap.

- **Hall.** Exits A and B face each other across the public hall, past the gates. Coming down from the platform one meets the first stairs, the lift, the second stairs, then the gates with the service centre between them. The first stairs climb between granite walls behind the hall. The hall, the finishes and the fans are in `js/lines/ew-pasir-ris.js`.
- **Exits.** Both have a landing, granite steps and a ramp along the station wall, on the side towards Tampines. `js/parts/pasir-ris.js` draws them, together with the square, the covered passage to White Sands, the front of White Sands and the ground floor of Pasir Ris Mall. The level `own: true` in the plan tells `build.js` to leave the steps to that file; `ownFront` does the same for the doors in `shells.js`.
- **Street.** `js/world/around.js` holds corrections round single stations: paving, level ground, building sites, hoardings, barriers. The two sites at Pasir Ris are mapped as construction land; the silos, the cranes, the netted frame and the barriers along Pasir Ris Central are in the film and the photographs. Where each machine stands inside the sites is not known.
- **Shops** have made-up names. White Sands and Pasir Ris Mall are written in plain letters.
- `tools/signs.mjs` reports the board of Exit A as partly covered. White Sands stands 4 m in front of it, so those eye points lie inside the mall.


## Bedok North (DT29) — reference pass, 28 December 2026

## Observations and scope
- [Land Transport Guru](https://landtransportguru.net/bedok-north-station/) confirms Exit A (northbound Bedok North Road), B (southbound), C (estate), the B2 ticket hall and B4 island platform. Both train directions use the same platform level. These match the existing plan.
- [Architect ONG&ONG's 2017 project gallery](https://www.ong-ong.com/projects/civic/dtl-bedok-north-mrt-singapore/) shows the brown horizontal louvres above clear glazing on the street pavilion, the folded silver-grey roof, and the tall station interior: broad pale/grey-green angular wall panels opposite protruding brown panels with olive-green infill; a glass lift; granite block seats and dark floor lines.
- [Exit A, 28 February 2021](https://commons.wikimedia.org/wiki/File:DT29_Bedok_North_MRT_Exit_A_20210228_161206.jpg) shows the low long raking roof, broad white canopy, lower glazing, and side entrance/ramp.
- [Exit C, 28 February 2021](https://commons.wikimedia.org/wiki/File:DT29_Bedok_North_MRT_Exit_C_20210228_161041.jpg) shows the broad stepped approach, seven visible risers (modelled at 0.15 m per riser), stainless central handrail, glass at the two outside rails, white round post and suspended sign.
- [Concourse photo](https://commons.wikimedia.org/wiki/File:DT29_Bedok_North_MRT_concourse_20210228_161409.jpg) and [platform photo](https://commons.wikimedia.org/wiki/File:DT29_Bedok_North_MRT_platforms_20210228_161703.jpg) distinguish the lighter grey ticket hall floor from pale pink-beige platform stone.
- [MetroCheck April 2024 walkthrough](https://www.youtube.com/watch?v=JWWmuFm1RQQ): reviewed visual storyboard frames approximately every five seconds. At 0:05–0:34, street canopy and steps; 0:39–1:04, down escalator alongside stair; 1:04–1:34, corridor and fare gates; 1:43–2:18, long stair and escalators overlooking the void; 2:23–2:52, lift and angular walls; 5:10–5:20, block seating. The outside exit letter is not readable in the sampled frames.
- [Yes Site, May 2023, platform to Exit C](https://www.youtube.com/watch?v=91mNsSrKjCs): storyboard shows the long escalators up to the gate line, then the corridor, a further escalator beside the stairs, and the Exit C canopy and stair. The storyboard was sampled, not continuous footage.

## Changes
- Dedicated A/C pavilion style instead of the generic orange terracotta model. Preserve the plotted stair positions, approach directions and exit well from the planner. Add a low folded silver-grey roof, brown horizontal slats, transparent lower glazing, broad open street canopy and white posts. C has seven risers, glass side balustrades and a central handrail.
- More faithful platform palette: broader light/dark diagonal wall stripes, sparser original leaf motifs, staggered brown projecting panels with visibly olive gaps, pale beige-pink floor and granite block seats. No artist's work or photographs added to the app.
- Exact roof depth, height, lift positions, door orientation and underground passage bends are not measured; A/C shell is a simplified interpretation of the references, not a survey. Exit B covered forecourt measurements remain estimates. No changes to unverified exact turns, track geometry, other stations or generated map files.
