# data/island: format

`js/world/data.js` decodes it: `loadBase()`, `loadTile(i, j)`. Rebuild with `.venv/bin/python tools/build_island.py`.

- `base.bin`: enough for the whole-island view. `t_<i>_<j>.bin`: the 1 km tile whose corner is x = i * 1000, z = j * 1000. `base.tiles` lists the ones that exist.
- Serve the files as they are, without a `Content-Encoding` header. Each is gzip; the decoder uses the browser's `DecompressionStream`.

## Container (little endian)
`"SGI1"`, uint32 length of the JSON head, the head (padded to 4 bytes), then the arrays. `head.arrays` = `[name, type, byte offset after the head, element count]`.

## base.bin (points: 1 unit = 1 m, world axes)
| array | meaning |
|---|---|
| terrain i16 | `head.terrain` grid, rows from north to south, 0.1 m, each value a step from its left neighbour (a row starts at 0). Sea is 0, land at least 2.5 m |
| landKind u8, landRings, landLen, landPts | coast polygons. Kind 0 Singapore, 1 Johor. Rings per polygon, points per ring, x z pairs |
| aKind, aRings, aLen, aPts | areas: 0 water, 1 forest, 2 park, 3 golf, 4 grass, 5 beach, 6 paved airfield |
| rAttr u8 x4, rLen, rPts | roads: class (0 motorway, 1 trunk, 2 primary, 3 secondary), width x4, layer + 8, flags (1 link, 2 one way) |
| box i16 x8 | low-detail buildings at least 28 m tall or over 5000 m2: x, z, side a x10, side b x10, angle x10000/pi, height x10, ground x10, kind. Side a points along (cos angle, sin angle) in x, z |

`head.landmarks`: named buildings of 140 m and more.

## Tiles (points: 1 unit = 0.1 m from `head.origin`, the middle of the tile)
Buildings `bRings bLen bPts bH bG bAttr`: outline and courtyards; `bH` = top and underside above ground x10; `bG` = ground x10;
`bAttr` = kind, height source. The first `head.main` buildings are the ones to draw always (within about 500 m of a station, over 25 m tall, or over 1500 m2). The rest are small and far from the lines.
Kinds: 0 other, 1 house, 2 HDB, 3 condo, 4 commercial, 5 industrial, 6 public, 7 worship, 8 canopy, 9 station, 10 car park. **Kind 9 is the real station building: leave it out where the model has its own station.**
Height source: 0 mapped height, 1 mapped storeys, 2 HDB's own table, 3 estimate (surface model or type).
Areas `a*` as in the base, the ones too small for it. Roads `r*`: classes 4 tertiary and 5 local.

Outer rings run anticlockwise in the (x, z) plane read as (x, y), holes the other way. Rings are not closed. A feature belongs to the tile of its centre and can stick out.
