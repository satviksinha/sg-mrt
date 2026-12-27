# Signs, boards and maps

Code: `js/parts/signs.js` (all exports), `sign-core.js` (fonts, colours, lozenges, exit marks, boxes and rods), `sign-boards.js` (direction boards), `sign-platform.js` (names, door band, strips, screens), `sign-maps.js`, `sign-street.js` (street signs, floor marks, stickers, adverts, art). Bench: `lab.html?part=signs&station=<slug>&line=&era=&dir=&sheet=`.

Boards are centred on 0,0,0 and read from +z. `ceil` is the ceiling height above that centre and sets the length of the rods. Things that stand on a floor start at y 0.

## Two sets of direction boards

- `new`: the black boxes with yellow exit marks and line lozenges, used from 2019 on.
- `teal`: the older dark green boxes with place names and coloured line bars.

`eraOf` in `sign-core.js` picks one per station. `new` is set for every Thomson-East Coast station and for Woodlands, Canberra, Orchard, Outram Park, Caldecott, Marina Bay, Raffles Place, Newton, Stevens, Sungei Bedok, Xilin, Keppel, Cantonment, Prince Edward Road, Punggol Coast and Promenade. Every other station gets `teal`. Only the stations with a photo below are sure. Change one with `setEra(slug, 'new' | 'teal')`. The band over the platform doors is always the new one.

## Checked against photographs

Photographs are in `ref/signs`. Some are from Wikimedia Commons; the rest come from LTA, news sites and transport fan sites and are not free to republish. They are for looking only: nothing in them is copied into the build, and `ref/signs` must stay out of any public upload.

- Hanging black boards, flag boards on black posts, the wall stack of exits and the yellow exit pillar: Woodlands, Outram Park, Orchard.
- One lozenge per line on platform name panels, even at interchanges: Raffles Place, Outram Park, Newton.
- Door band with code, three scripts, terminus panel, letter panel and line strip, and the Circle Line loop strip.
- Train screens: green (North-South and East-West), azure (Downtown), black with "via" (Circle), dark with a code lozenge (Thomson-East Coast), purple (North East), lamp boards (LRT).
- Teal boards with colour bars, terminus numbers 1 to 14.
- Info point: system map, locality map with a yellow legend, exit directory in one or two parts.
- Entrance boards in the 2013 and 2019 styles, street totem with the bus bridging panel, train times notice.
- Red and green queue marks, yellow gap stickers, escalator strip and floor panel, priority panels, safety sign.

## Guessed

- The set of boards at every station without a photograph.
- First and last train times. They are worked out from the station's place on the line and are not the real minutes.
- Exit destinations where `data/facts` has few or none. The words come from those files.
- Board widths, the number on the door sticker, where the floor priority panel lies, the lit plates over gate aisles, the clock, the fine amounts on the prohibition sign.
- The locality map has north up unless `turn` is given. Real ones often turn to match the wall.
- LRT door bands. LRT platforms have no full-height doors, so use name panels and strips there.
- Adverts and art are invented. No real brand or artwork is shown.

## Network map

The layout is ours: 45 degree lines placed by hand in the `G` and `LOOP` tables, with the station order and codes read from `data/network.json`. A few central names sit close to a line (Bras Basah, Clarke Quay, Commonwealth).

## Fonts

`lib/fonts`, made by `build_fonts.py`, licence in `OFL.txt` (SIL Open Font License 1.1). The real signs use LTA Identity, which has no licence we can use. Ours are changed and renamed cuts of Noto Sans at 82% width (Station Sign 400 and 600), the same with reshaped letters for names (Station Name 650), Noto Sans SC (Station Han) and Noto Sans Tamil (Station Tamil). The Chinese and Tamil files hold only the characters in use, so run the script again when `data/facts` or a sign gains new words. Until then the system font fills in.

## Locality data

`tools/build_locality.py` writes `data/locality/<slug>.json` (187 files, 5.8 MB in all; each station loads only its own) from the OpenStreetMap extract. The map prints "© OpenStreetMap contributors".
