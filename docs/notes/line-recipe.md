# How to do a line

Written after the North South Line (js/lines/ns.js, ns-up.js, ns-down.js). The generator already gives a station you can walk. This is about making it the right station.

## Order of work

1. Read data/facts/<line>.json for all your stations in one go and note for each: floor, ceiling, columns, the wall over the doors, the one thing people know it by, the artwork. Then look at the photos in ref/ in contact sheets of six to nine. Trust a photo over the text, and the text over the hex.
2. Set `options.look` for every station first. This alone settles most of the likeness. Give halls and platforms their own look (`hall`, `plat`) when the photos differ.
3. Print the plan (bodies, `hall`, `paid`, wells, gates) and decide on voids and gate lines. Everything after this uses those numbers.
4. Write the extras with the helpers below, ten to twenty lines a station.
5. Take six views to a sheet and look at them beside the photos: gates, hall, platform, artwork, exit, and one from a spot you choose. Correct, repeat. Two or three rounds are enough.
6. Run the checks at the end of each batch of about twelve stations, and all of them at the end.

Put the elevated stations in one file and the underground ones in another. They share little.

## Helpers in js/lines/kit.js

For `overrides`:

| helper | use |
|---|---|
| `takeWall(plan, name, level, width, { near, side, paid, least })` | finds a clear stretch of wall for an artwork and takes adverts down. Leaves `plan.spots[name]`, or nothing when there is no room |
| `middleRow(plan, level, step, r)` | one row of columns down a platform, clear of stairs, lifts and seats |
| `drop(plan, test)` | removes furniture |
| `wallsOf`, `frameOf` | walls of a level, frame of its body |

For `extras`, start with `const T = tools(k, plan, ctx)`:

| helper | use |
|---|---|
| `T.inlay`, `T.stripes`, `T.blocks`, `T.disc` | floor patterns, cut to the floor that exists. `blocks` does squares, diamonds and frames |
| `T.lining`, `T.beam`, `T.beams`, `T.frame`, `T.spots`, `T.sweep` | ceilings. All but `sweep` stop at stairs, lifts and voids |
| `T.canopy(level, profile)`, `T.doors` | anything over the platform doors. The profile is a list of `[out from the wall, up]`; `H` is the top of the doors, `h` the ceiling |
| `T.columns(level, key, fn)` | adds to each column: a base, a collar, panel joints |
| `T.walls`, `T.panels` | cover walls, all or by the way they face |
| `T.art(name, draw, { h, y, ppm })` | hangs a drawing at a spot from `takeWall`. `paint` has skies, hills, trees, houses, people |
| `T.clock`, `T.roundBench` | furniture |
| `T.in(level, fn)`, `T.at(name, fn)` | draw your own things in the frame of a room or a spot |

Halls are measured in the frame of their body. A platform is measured from its own middle, along the platform and across it.

## Traps

- One colour floods a room easily. Floors and ceilings stay neutral, one or two features carry the colour. Colours come out stronger than their hex, so choose them greyer and darker than in the photo. Red and navy most of all.
- `look` words decide more than hex values. "Brick" anywhere in the wall text turns inside walls to brick. Write your own short text.
- The dark stone along the doors belongs to some stations only. Check the photo and set `edge`.
- `k.instance` places in the local frame when you are inside `k.at` or `T.in`.
- Things at the same height flicker. Floor patterns sit 3 mm up, a second layer 3.6 mm. Linings sit 6 mm under the ceiling, lamps lie at 12 mm.
- Boards hang at about 2.9 m. Beams, canopies and bulkheads must stay above them or beside them.
- A void round a flight ends exactly at the top of the flight. Look at it from below too.
- An artwork that `takeWall` cannot place is left out without an error. Print `plan.spots`.
- On elevated platforms the outside shell (js/parts/shells.js) draws roof, columns and beams. Its colours are there by station, not in `look`.
- Round lamps by the hundred cost triangles. Check `stats` on interchanges.
- At a shared station change only `look.<your line>`, your body or level, and your exits. The other line's hall may be the same body (Dhoby Ghaut NS+CC, City Hall NS_EW). Then the hall belongs to the first line that did it, and you change only your platforms.

## Checks and what they do not see

`check_plans`, the walk check, `stats` and `journey` are described in stations.md. They prove that a station can be used. They say nothing about how it looks: hidden ceilings, a mural behind a machine, boards in front of each other and wrong colours were all found by looking.

If the same fault shows at three stations it is in the generator. Fix it in js/station or js/parts, then run `check_plans` and the walk check for all 187.

## Time

For a line of 27 stations the largest shares were generator faults and looking and correcting; writing the looks and extras was shorter (not timed, an impression). A sheet of 12 views takes about 25 seconds, the plan check of the whole network 5, the walk check of all stations under a minute, a train journey about half a minute for each station. The next lines should need much less generator work.

## What each part is based on

Say in a comment or in the facts when something is a guess. For the North South Line: colours, ceilings, columns and roof shapes are from photos. Subjects and materials of artworks are from the facts; the pictures are our own and only follow their colours and materials. The exact stretch of wall, floor pattern spacing and beam sizes are estimates.
