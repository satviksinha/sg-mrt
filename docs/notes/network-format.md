# data/network.json: what is in it beyond DESIGN.md

Rebuild: `.venv/bin/python tools/fetch.py`, `tools/extract.py`, `tools/ground.py`, `tools/build_network.py`, `tools/check_network.py`.
Only `build_network.py` and `check_network.py` are needed after a change in `data/facts`. The venv needs numpy scipy shapely osmium tifffile imagecodecs osqp pillow.

## Paths
| id | line | what |
|---|---|---|
| NS, EW, NE, DT, TE | same | one path each |
| CG | EW | Tanah Merah, Expo, Changi Airport |
| CC | CC | the closed loop, Promenade (CC4) up to Bayfront (CC34) |
| CE | CC | Dhoby Ghaut to Promenade; its last stop is the loop's own Promenade platform |
| BP | BP | Choa Chu Kang to Bukit Panjang |
| BPL | BP | Bukit Panjang round to Bukit Panjang. `loop` is false and the station is listed first and last, because a train leaves from one side of the station and comes back on the other |
| SE, SW / PE, PW | SK / PG | closed loops that share the platform at Sengkang / Punggol |

- Track 0 runs in station order, track 1 against it, but both are listed in station order. Trains keep left, so track 0 is on the -t side.
- Closed loops (`loop: true`): the first and last point are the same, and the seam lies midway between the last and the first station, so no platform is cut.
- `stops` are distances measured in plan (x, z) along the published points. The rail is level through every platform.
- Where a branch uses another path's rails its points lie on that path's centre line.
- `meta.services` lists the service patterns as legs `[path, track, from, to]`. BP service A runs BP track 0, BPL track 1 backwards, then BP track 1.
- NS track 1 ends on its own rail at Jurong East (platform A, the peak-hour face), so the two NS tracks have different platforms there.

- CG tracks 0 and 1 are the same rail at Tanah Merah: the Changi shuttle comes and goes there (faces D and E). The fourth track there (B and C) is in `middleTracks`.

## Platforms
One entry per path and per physical platform. **Entries with the same `slab` are the same platform**: draw it once.
- `x z y yaw length width`: the slab itself. y is the RAIL level; the walking surface is 1.1 m higher.
- `ground`: street level for this platform (middle value over the platform and the exits within 260 m). `y - ground` is the depth or height to use. The station's own `ground` is the one of its first line.
- `edge`: track centre to platform edge (1.68 m MRT, 1.45 BP, 1.4 SK and PG). Slab edge + edge = track centre, always.
- `layout: "island"`: the slab lies between its tracks. `"side"`: one entry per side, `tracks` names the one it serves.
- `stacked: true`: the two tracks of the path are on two levels. Which one is on top is researched.
- `shared: [[path, track], ...]`: the other line at the opposite face (City Hall, Raffles Place, Bayfront, Jurong East, Tanah Merah).
- `thirdTrack: true`: the opposite face is a middle track that is not in `tracks` (Ang Mo Kio NS, Paya Lebar CC, Tanah Merah). Its line is in the station's `middleTracks`.
- `use: "alighting"`: the outer platforms at Choa Chu Kang LRT.
- `depthFrom`: `published`, `estimate` (the researcher's own or from the level number) or `guess`. `guess: true` marks a layout with no source beyond the spacing of the mapped tracks.

## Exits
`lrt: true` comes from LTA's record for the LRT station of an interchange. `source: "osm"` marks a new exit that LTA's file does not have yet.

## Heights
Ground is `tools/ground.py`: a radar surface model with roofs and trees taken out. Expect errors of 2 to 4 m.
Rail heights come from one optimisation over all tracks (`tools/profile3.py`): station depths, grade up to 3.15 % (LRT 5.5 %), vertical curves, tunnel cover,
and at least 7 m between tunnels and 6.6 m between viaducts wherever two tracks cross in plan. `data/raw/crossings.json` says for each crossing who is on top and why.
Two-level stations follow the facts (`depth`, `depths`, and which letter is on which level); the pairing of tracks and levels is the `STACK` table in `tools/profile3.py`.
Station depths can move a few metres off the research estimate when a crossing needs the room. Published depths carry far more weight.
