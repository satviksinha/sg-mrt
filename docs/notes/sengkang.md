# Sengkang NE16 / STC — interchange refinement (28 December 2026)

The old model contained both East and West track circuits already, but shared one
short station island and effectively one set of stopping positions. The 2024
enhancement was not represented. The revision keeps the surveyed network paths
and separates both loop berths, extending the island to accommodate two-car LRVs
at both ends.

## Evidence

- [LTA engineering illustration, March 2024](https://www.lta.gov.sg/content/dam/ltagov/news/press/2024/240305_Works_at_Sengkang_LRT_station_AnnexB.pdf):
  new boarding zones, half-height glass barriers and red/yellow queues.
- [SBS Transit September 2024 stopping-location poster, hosted by Land Transport Guru](https://landtransportguru.net/web/wp-content/uploads/2024/09/STC-LRT-New-Stopping-Location.jpg):
  Compass Heights side P1 = A West outer via Renjong and D East inner via Ranggung;
  Compass One side P2 = B West inner via Cheng Lim and C East outer via Compassvale.
- [LTA network map](https://www.lta.gov.sg/content/ltagov/en/getting_around/public_transport/rail_network/sengkang_punggol_lrt.html)
  and [West Loop service resumption](https://www.lta.gov.sg/content/ltagov/en/newsroom/2026/10/news-releases/sengkang-punggol-lrt-services-fully-resume-earlier.html).
- [SBS Transit station information](https://www.sbstransit.com.sg/Service/TrainInformation?Station=SKG&TrainLine=NEL):
  exit labels and landmarks, accessible transfer lift.
- [SBS Transit Level 2 leasing plan](https://www.sbstransit.com.sg/Uploads/space%20for%20lease/2022/Sengkang%2002-02%20Floor%20Plan%20New.pdf):
  transverse public mall/Compass Heights links and paid escalator core.
- [Land Transport Guru station profile](https://landtransportguru.net/sengkang-station/):
  station levels, L1/L2 access and 2024 platforms.
- [Refurbished platform photos, Jan 2025](https://commons.wikimedia.org/wiki/Category:Sengkang_MRT/LRT_Station):
  ZKang123, CC BY-SA 4.0 (four labelled platform views); LN9267's November 2023
  concourse, gates and Exit B photos (CC BY-SA 4.0).
- [2025 transfer video](https://www.youtube.com/watch?v=FWcnweR8rzk): inspected
  visual storyboard at 0:35–0:59 NEL platform, 1:03–1:30 B1→L1,
  1:34–2:02 L1→L2, 2:06–2:41 L2→L3, and 2:49–3:21 red/yellow boarding positions.
- [2023 Exit A-to-LRT video](https://www.youtube.com/watch?v=vJC03XMJgOk):
  0:00–0:25 mall-side entrance, gates; 0:27–0:53 L1→L2;
  0:55–1:30 mezzanine and L2→L3. Pre-dates the berth enhancement.

## What is modeled

East and West each have two direction-specific stopping positions and entry
buttons; red West north of the transfer core, yellow East south. 68 m island
instead of 26 m; 36 m model berth spacing. The model uses measured network
orientation; **length, precise berth offsets, gate counts, corridor widths,
escalator location and room details are estimates**, not a survey drawing.
NE platform at B1; common paid L1 hall, L2 mezzanine, L3 LRT; shared four-level
lift. A/B ground and Level 2 links; C street; D raised public connector with
street stair/escalator and lift. Full shops, bus interchange, C street lift,
and exact exterior pedestrian bridge paths are not yet modeled.
The two service cycles remain independent on the shared approach: no claim is
made that the simulation is an interlocking or exact timetable.

## Regression checks

`node tools/check_sengkang.mjs` verifies actual Service track stopping positions,
both closed loops and all 14 unique stations, 4 correct route/direction/platform
combinations, 3 transfer stages, shared lift, and all 6 entries.
`node tools/check_plans.mjs`: 187 stations, 627 exits, 260 platforms, zero faults.
Sengkang browser checks: directions 48 ways/0 faults, stuck 18 flights/0 faults,
ghosts 3309 crossings/0 faults, lifts 14 rides/0 faults, holes 958 standing
points/0 faults. These establish navigability in the model, not survey accuracy.

## 28 December – second visual refinement (unpublished)

Additional photographs actually examined, rather than just search snippets:
- [Land Transport Guru, December 2024 — West platform](https://landtransportguru.net/web/wp-content/uploads/2024/12/Sengkang-LRT-Station-Dec24-2-1024x683.jpg):
  long overhead white route diagram with red blocks at each end; transverse
  red queue markings (not a continuous longitudinal line), steel tactile strips,
  light grey frames, colour bands on the barriers.
- [Land Transport Guru, December 2024 — East platform / escalator core](https://landtransportguru.net/web/wp-content/uploads/2024/12/Sengkang-LRT-Station-Dec24-4-1024x683.jpg):
  white-framed glazed escalator well, yellow signs, black speckled reflective
  flooring, suspended lights and trusses. Additional views 1 and 5 in the same
  gallery show the West-side fans and overhead route strips.
- [Land Transport Guru — NEL platform](https://landtransportguru.net/web/wp-content/uploads/2016/06/nel_ne16_mar16-6-1024x683.jpg):
  dark green-grey speckled floor, narrower cream grid inlays, green cylindrical
  piers; [L1 concourse](https://landtransportguru.net/web/wp-content/uploads/2016/06/nel_ne16_mar16-4-1024x683.jpg)
  and [L2](https://landtransportguru.net/web/wp-content/uploads/2016/06/nel_ne16_mar16-8-1024x683.jpg).
- [NLB's February 2024 wheelchair route, p.3](https://www.nlb.gov.sg/main/main/-/media/NLBMedia/Documents/Visit-Us/Libraries/SKPL/Sengkang-Public-Library-Wheel-Chair-Route-MRT-File.pdf):
  photographed white Compass One portal, dark navy/red lettering and pale
  mall flooring. The PDF calls the mall route Exit B while the operator's
  station information labels Compass One Exit A; retain the official station
  exit assignment, do not invent a B-to-mall passage based on this conflicting label.
- [SBS Transit station information](https://www.sbstransit.com.sg/Service/TrainInformation?Station=SKG&TrainLine=NEL):
  B serves both bus interchanges, C serves Kopitiam Square/Nan Chiau Primary,
  D serves Compassvale Primary and Sengkang Community Hub. Public toilets and
  ticket office are near D; external lifts at C and D. Updated exit facts.
- Additional video [NEL platform to Exit A](https://www.youtube.com/watch?v=Vgh0NAh6Km4)
  was found but YouTube required sign-in in this session, so no claim of new
  footage review. The previously inspected 2025 transfer and 2023 Exit A
  storyboards remain the basis for the transfer geometry.

Changes: four long route-diagram panels; new transverse paint and tactile
guide strips; red/yellow barrier identifiers on the fixed panes, never over
boarding openings; glazing around existing L3 escalator well (opening stays
clear); suspended fans and lights; polished speckled floor and narrower NEL
inlay; Compass One portal colour and cladding. Updated official exit names.
All fixtures follow the existing model geometry. Fine measurements remain
estimates. The official Exit C lift and its precise bridge/landing are not
represented; no unverified shaft or mall passage was added.

## 29 December 2026: repairs and a new layout

The two refinements above kept the right idea (two flights between the lines, a
berth for each loop) and broke other things. What was wrong, and what was done:

- **The hole in the tracks.** The viaduct leaves a gap where a station draws its
  own track. The gap was centred on the place where trains stop. With berths 18 m
  either side of the middle, 18 m of track was missing at one end and doubled at
  the other. The gap now sits on the middle of the platform (`middle` in
  `js/world/trackplan.js`). Only Sengkang moved.
- **The building stood about 23 m too far south-west.** On OpenStreetMap (way
  35091650) it runs from s -8 to s 63. The hall, the LRT island (middle at s 27.4)
  and all flights now lie inside it. Compass One is whole again: the misplaced hall
  had cut a corner off it.
- **The hall.** Three escalators or stairs from B1 come up in glass-railed openings
  in the middle. The two LRT flights stand on either side of the second opening,
  under a ceiling two floors high. Gates line both long sides. The curved wall at
  the south-west end carries two bands of blue, yellow and white glass. The pattern
  is our own.
- **Level 2** had a bridge wall drawn across both links, the link to Compass One
  began 1.4 m outside the wall and ended inside the mall, and viaduct beams hung
  through the room. It is now one lobby with open links on both sides.
- **The LRT island.** The white and glass core now runs from the head of the
  escalators to the lift. Boards no longer overlap, and no column stands in the way.
- **Exit C** follows the mapped covered walk under the viaduct.

Seen for this, not copied: the photographs in the
[Wikimedia Commons category](https://commons.wikimedia.org/wiki/Category:Sengkang_MRT/LRT_Station)
and on [Land Transport Guru](https://landtransportguru.net/sengkang-station/).

Still estimates: the number of gates, where exactly the Level 2 links meet the
buildings, the shops on Level 2, and the length of each flight. The place of
the first flight from B1 follows from the headroom it needs behind the end wall. The lift at Exit C is not modeled.

Coordinates in this section run along the station, s towards Punggol. The lift is at
s 30, not at s -5.4 as in the sections above. The check results above are from the
older layout. Run again on 29 December: directions 48 ways, stuck 17 flights, holes
817 standing points, ghosts, lifts 14 rides, signs 9 boards, journeys from all six
entries and one by LRT, all without faults.
