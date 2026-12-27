# Fittings: gates, stairs, escalators, lifts, platform doors, furniture
Code: js/parts/gates.js, moves.js, platform.js. Reference pictures: ref/fittings/ (Wikimedia Commons, file names kept, dated 2020 to 2026 unless the name says otherwise).
Marks: [P] published figure, [S] scaled from a photo or drawing, [L] look confirmed by photo, [G] guess.

## Published sizes used
LTA Architectural Design Criteria, June 2015, Section 2 (rev A3) and Section 5.2 (rev A4), both PDFs on lta.gov.sg.
- Escalator: 1.0 m step, .75 m/s, 30 degrees, no obstruction within 300 mm of the handrail.
- Stair: same gradient as the escalator beside it, two handrails a side at 900 and 700 mm above the pitch line, barriers at least 1.1 m, landings at least 1.5 m, nosing tile 50 to 65 mm, at least three risers, rails 300 mm into the landing.
- Tactile: tiles 300 x 300, dots at 50 mm, bars at 75 mm, 300 mm deep strip at stair ends. Usually steel or pale stone, not yellow.
- Gates: wide gate at least 900 mm clear, service gate at least 1200 mm, dots across the wide gate from 300 mm beyond the cabinets.
Door positions and train lengths come from js/parts/stock.js (see docs/notes/trains.md).

## Fare gates
Which gate stands where, December 2026: red flaps on the NEL and the three LRT systems; swing paddles on the TEL (Cubic) and DTL (Thales, older); NSL, EWL and CCL gates replaced with paddles from 2024 (Thales contract, 1,350 gates with the JRL). Sources: sgtrains.com (search extracts only, the site blocks automated reading), theindependent.sg, railwaypro, and photos of Tampines and Hume, August 2025. How far the NSL, EWL and CCL replacement has got is not confirmed station by station.
- New gate: cabinet .20 wide, 1.60 long, 1.02 high [S]. Shape, grooved round end, moulded head, LED disc, priority panel [L]. Colours: teal with pale caps (NSL, EWL, CCL), turquoise throughout (TEL), blue (DTL) [L, tone by eye].
- Flap gate: .28 wide [S, LTA drawing], 1.90 long [S], 1.03 high [S], red fan flaps [L].
- Aisles .60 [S] and .92 [P minimum .90]. Opening time .32 s [G]. Fare amounts and screen words [G].
- Service centre: white booth with a line-coloured band (Tampines), steel counter with an orange band (TEL) [L]. Sizes [S]. Inside [G].
- Kiosks: teal faces, three types, ribbed steel wall (Maxwell 2022, Hume 2025) [L]. Sizes [S], screen contents [G].

## Escalators, stairs, lifts, travelators
- Step depth .405, transition radius 1.6 m, truss about 1.0 m deep [G, usual transit practice]. Overall width 1.6 m, handrail .93 m above the step line [S].
- Looks [L]: clear glass (NSL, EWL, NEL, CCL), steel sides with round lamps (DTL, Hume), glowing cream sides with the return wheel showing (TEL, Tanjong Katong). Green arrow and red bar on the noses, lit comb line, yellow step edges [L].
- Stair riser about .165 m, 18 risers to a flight [G within the rules]. Pale granite, dark nosing, central double rail over 3.2 m [L].
- Lift: glass shaft in a steel frame, red floor display, blue wheelchair sign (Maxwell) [L]. Doors 1.10 x 2.15 m, speed 1 m/s, dwell 5 to 9 s [G].
- Travelator after Dhoby Ghaut [L]. Speed .65 m/s [G].

## Platform doors
Full height: clear opening 1.9 m, door height 2.1 m, band .42 m, hood to about 3.05 m, all [S].
| look | lines | confirmed by |
|---|---|---|
| ns | NSL, EWL underground | Braddell 2024: steel frames, mid rail, solid lower panel in the wide bay, red dome lamp |
| ne | NEL | Punggol Coast 2024: blue-grey stiles, orange strip, adverts beside the doors |
| cc | CCL | Telok Blangah and Kent Ridge 2026: black frames, yellow strip, louvred hood |
| dt | DTL | Cashew 2026: black borders, mid rail with dots, red strip, rounded steel hood |
| te | TEL | Maxwell 2022, Tanjong Katong 2024: black borders, steel pilasters, line of light |
Differences between stations on one line (hoods most of all) are not modelled. The real bands on some lines lean towards the platform; here they are upright so the sign agent's fascia fits.
Half height: 1.5 m high, 2.0 m opening, .55 m pillars, sloped cap with a green (EWL) or red (NSL) top [S sizes, L look: Clementi, Khatib, Pasir Ris, Choa Chu Kang]. Lamps on the cap [G].
LRT: posts and glass 1.4 m with open gaps, KEEP CLEAR strip (Bukit Panjang) [L]. Sengkang and Punggol: steel and glass 1.15 m [L at the two town stations; other stops have a plain edge, use look 'open'].
Push bars on the fixed panels, solid colours of small stickers, which doors are priority doors: [G].

## Floor at the edge
Elevated: yellow line, dots, then arrows. NSL and EWL underground: dark stone 1.7 m deep, dots beyond. CCL: black slab at every door, bars 2 m out. DTL: grey slab, thin dark red lines, bars. NEL: arrows only. TEL: darker slab, bars, no arrows. All [L]; distances [S]; the exact dog-legs are simplified.

## Furniture
Seats [L]: granite slab on steel frames (Clementi), steel trough with arms (Serangoon), black stone with arms (Telok Blangah), pale block with arms (Khatib), blue pad (Newton, Braddell), perch rail (Buangkok), dark slats (LRT). DTL uses 'steel' and TEL uses 'stone' by default [G].
Bins, drinks machines, hose and extinguisher cabinets, information totem: ordinary types, sizes [G]. All brands and adverts are invented.
