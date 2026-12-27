# People and sound

## Files

| File | What it does |
| --- | --- |
| `js/app/people.js` | `makePeople(app)`: who is about, what they wear, which trains have people inside |
| `js/app/people.sim.js` | What each person does: one `Station` for the place you are in, one `Cabin` per train you can see into |
| `js/app/people.nav.js` | Where people can walk: a 0.4 m grid over the station's real floors, and the links between levels |
| `js/app/people.rig.js` | Bones, poses, walk, skinning shader and drawing |
| `js/app/people.body.js` | The 12 bodies, built as solids and turned into meshes in a worker |
| `js/app/people.lab.js` | Bodies on their own: `lab.html?mod=js/app/people.lab.js&view=line`, `walk`, `pose` or `many` |
| `js/app/sound.js` | `makeSound(app)`: everything you hear except the voice |
| `js/app/announce.js` | the announcements: what is said, when, and the two speaker tones |
| `audio/` | the spoken clips (mp3) and `clips.json` (length, and where the station name starts) |
| `tools/voices.py` | makes `audio/`; holds the pronunciation of all 187 names |

Both are updated after `places.update` and `fleet.update`, with `(eye, dt, time)`.

## People

- Positions are in the station's own frame: `x` along, `z` across, `y` above `plan.ground`.
- The grid is flood-filled from the exits, platforms, stairs and escalators through `Walker`, so people obey the same floors and walls as the visitor. It is built in slices of a few milliseconds after the station is built.
- Links between floors are one-way: escalators in their own direction, stairs and gates both ways. Lifts are a costly last resort: the person fades at the door and appears on the other level.
- Queue places follow the painted arrows in `js/parts/platform.js` (`queueCell`). If that drawing moves, change the numbers in `Nav.doors()`.
- Escalator riders are locked to real steps. The step position repeats the sum in `js/parts/moves.js`; if the step size or speed changes there, change `STEP` and `escLine` in `people.nav.js`.
- Somebody who makes no headway for 1.5 s ignores other people for a moment. They also pass closer to the visitor if they are being held up. The second time they follow the grid cell by cell, which always gets through.
- Walking has two layers. `go`, `shuffle` and `Station.walk` move a person: they turn first and speed up as they come round, and a push or a small shift is a shuffle of at most 0.28 m/s without turning round. Then `track()` notes what the person's own feet did, without the escalator step or the train that carries them.
- In `people.rig.js` each shoe (`Foot`) stays where it stands on the ground until it is lifted, so feet cannot slide, and turning on the spot takes real steps. `p.gc` and `p.gs` say which way the legs go compared with the body. New code that moves a person should use `go` or `shuffle`; if it writes `p.x` itself, keep it slow or set `a.cx`, `a.cz` for ground that moves.
- Station people stop arriving at 205. The hard limit, with train riders, is 340.
- Detail falls with distance and with the triangle budget of 600,000.

### Checking how people walk

`node tools/walkers.mjs` watches everybody at seven places for a minute each, frame by frame, half of the time with a visitor walking through them. It prints how far the body is turned away from the way it moves, how much the planted foot slides, steps a minute at each speed, turning, jumps, and how many people board, tap and change level. `--strip out.jpg --who cross` (or `queue`, `turn`, `seat`, `stair`, `esc`, `alight`) puts ten pictures of one person side by side. `--old /js/app/other.js` measures another version.

Rules it should show: nobody above 0.3 m/s more than 20 degrees off for longer than 0.3 s, planted foot under 0.05 m/s, no jumps.

On 25 December 2026 people walked sideways because the facing in `walk()` mixed a step in metres with a direction of length 1, so anybody crossing a platform kept looking along it.

## Sound

- Nothing is created until `on(true)`, which must be called from a click. `on(false)` fades out and suspends the audio. The first visit to a station or a train with the sound off points out the Sound button once.
- Everything except the voice and two backgrounds is noise and oscillators. The tunes are in `tunes.js`.
- The backgrounds are `audio/beds/hall.mp3` (underground stations, from a recording at Orchard) and `audio/beds/cab.mp3` (inside a train). Both are CC0 and cut to a stretch without speech; see credits.md. The made-up air is turned down while they play. If a file is missing, the made-up air plays alone.
- Loudness by distance is worked out in `update`; the panners only give direction.
- Door sounds depend on `Service.state`: the leaves move from 4.8 s to 3.05 s before `left` reaches 0. Every start time in `DOORS` counts back from that. If the dwell sums in `js/app/sim.js` change, change those numbers.

### Door signals, measured

Measured on 25 December 2026 from the sound of two videos: [doors closing on the MRT lines](https://www.youtube.com/watch?v=HhnhXUnjGJU) and [melodies and chimes](https://www.youtube.com/watch?v=Jjj5w80SwW4). Only the numbers were kept. Nothing from either recording is in the project. "Thud" is the moment the leaves meet.

| Trains | Two falling notes | Voice | Train's beeps | Platform doors' own signal |
|---|---|---|---|---|
| North South, East West (four recordings) | yes, 1.4 to 2.8 s before the voice | "Doors are closing.", 1.3 s, ends 0.3 s before the beeps | one even row of 11, 764 Hz with strong 3rd and weaker 5th harmonic, 0.127 s apart, about 0.06 s long, 1.33 s in all, ending 2.0 to 3.4 s before the thud | none heard |
| Circle (two recordings) | yes, 1.8 to 1.9 s before the voice | same | the same signal, 10 or 11 beeps | none heard |
| Thomson-East Coast | no | same, while the platform signal sounds | the same signal but only 7 beeps, 0.9 s | 2,915 Hz, every 0.204 s, long beeps, 6.4 s, about 31 |
| Downtown | no | "Doors closing.", during the platform signal | 764 Hz, 0.127 s apart, about 25 beeps, 3.2 s, going on while the leaves move | tones near 3,060, 3,680 and 4,900 Hz, every 0.13 s, starts 2.3 s before the train's |
| North East | no | "Doors closing.", during the platform signal | 737 Hz, 0.130 s apart, about 26 beeps, 3.4 s, going on while the leaves move | 1,902 Hz over 634 Hz, 0.13 s on and 0.13 s off, 5.7 to 6.2 s, 22 to 24 beeps |

- The two notes are E5 (659 Hz) and C5 (523 Hz), 0.62 s apart, with a strong third harmonic. The Thomson-East Coast Line plays them before "Next station" instead of before the doors.
- "Beep beep beep beep, three times" is close in number, 12 against 11, but the real row has no gaps in it. Ours is now even.
- No chime was heard when doors open, so ours is gone, except one note on the Sengkang and Punggol LRT.
- The LRT lines are in neither video. [Gough Lui's recordings](https://goughlui.com/2020/02/29/sgjphk2017-travelling-around-singapore-mrt-lrt-bus-etc/) describe them: Bukit Panjang has the voice and no beeps; Kangkar, on the Sengkang line, has one note, "Doors closing. Please stand clear of doors.", quick beeps, then "Please hold on to the handrail. Thank you." The pitch and count of those beeps are guesses (the MRT signal is used).
- Not measured on their own: C801, C810 and C851E trains. The video does not say which clip is which train, so the match of clip to type follows the order in its list.
- Loudness between the parts is set by judgement. The recordings were made at different places in the car.

### Motors, measured

`run` in `DOORS` holds the main note of the motors against speed, read from the same video by assuming the train gains about 1 m/s each second. The clearest are the oldest North East trains (602 Hz held for a second, a climb to 898, held for two seconds, a climb to about 1,500, then again from 883) and the Circle Line's C830 (a climb from about 970 to 1,800 Hz). LRT trains keep an invented note.

- Gate beeps come from the gate leaves opening (`kit.gateLines`), in the same order as `kit.marks.gate`.
- The balance was set from offline renders (loudness by band and spectrograms), not by ear. The levels to change are the `this.set(this.….g` lines at the top of `update`, and the last number of the two `speaker(...)` lines in `announce.js` for the voice.

## Announcements

One voice at a time for the whole page. Doors come first, then station names, then an arriving train, then the messages that play now and then (at least 60 s apart in a train, 95 s in a station, and only when they fit before the next station name). Other sounds drop to about half while somebody speaks. A train message stops when you leave the train; a station message stops when you leave the station. `app.sound.pa.talk = false` turns the voice off and keeps the rest. `app.sound.pa.log` lists what was said and when.

### What each part is based on

| Part | Found | Guessed |
|---|---|---|
| "Next station, X" after leaving, X again on arrival. On the North East Line the arrival is "X station." | heard in the videos; [SGTrains, June 2025](https://blog.sgtrains.com/2025/06/more-smrt-trains-observed-using-new-4-language-please-mind-the-platform-gap-announcement/) | the exact second |
| Gap message, SMRT: English, Mandarin, Malay, Tamil, after the station name, also at surface stations | wording and order from the same article, except the Tamil, which is reworded (see "Tamil wording is not SMRT's"). It prints the Malay as "ruang di platform"; the usual order "di ruang platform" is used | |
| Gap message, North East and Downtown: "Please mind the gap", four languages | heard on both lines, the Mandarin (请小心空隙) too. The Malay without "Sila" was [heard on the Downtown Line](https://www.stomp.sg/trending-now/whats-happy-happy-mrt-mrt-announcement-puzzles-commuter) | |
| "Change at the next station for the Downtown Line." after the first naming; "Change at this station for the X or Y." at the last stop and on the Thomson-East Coast Line | heard: the first form on the East West Line, the second at Marina Bay on the Circle Line | the same words on the North East and Downtown Lines |
| "Please do not lean against the train doors." before "Next station" on the Thomson-East Coast Line, "Please do not lean against the doors." after the gap message on the North East Line and before "Next station" on the Sengkang and Punggol LRT | heard in the video; the LRT from Gough Lui | |
| "Please move to the centre of the car, and hold on to the handrail." now and then on the North East Line | heard, but through noise | the exact words |
| Door signals | measured, see above | the LRT beeps |
| "Please stand behind the yellow line", "give way to alighting passengers", no eating or drinking, move to the centre of the car, call 999 | forum transcripts, some of them old. The 999 message is known to be in four languages | exact words, and how often they play today |
| "This train service will end at X." and "This train service ends here." | heard on the Circle Line | that other lines say the same |
| "The train to X is arriving", seat message | only the idea is confirmed | wording and timing |
| Where tunes play: on the platform as a train comes in, and in the train before "Next station" (North South, East West, Circle); before the arrival (Circle, North East, Downtown) | heard; [Mothership, 2023](https://mothership.sg/2023/11/smrt-teng-company-new-chimes/) and [2024](https://mothership.sg/2024/02/smrt-new-chimes-train-arrivals-departures/) | which trains still have the two notes: R151 and C830 here |

Not included: the side the doors open on (no source says it is announced), and a last train message (trains in the model never stop for the night).

### The tunes

All tunes are our own. The real ones are arrangements by The TENG Company of a Chinese children's song (North South), "Chan Mali Chan" (Circle) and "Singai Naadu" (East West). They were measured for length, pace and kind of sound, and then different melodies were written.

| Ours | Stands for | Real one, measured | Ours |
|---|---|---|---|
| `NS.up`, `NS.down` | the platform tune of the North South Line, one per direction | 8.6 to 18 s, a note every 0.27 s, struck metal in one direction, lower and fuller in the other | 8.9 s, 0.27 s, bells or marimba |
| `EW.up`, `EW.down` | the same, East West Line | about 9 to 13.5 s, 0.15 s steps | 9.1 s, 0.15 s |
| `CC.up`, `CC.down` | the same, Circle Line | 9.1 to 13.5 s, 0.30 s steps | 9.0 s, 0.30 s, a figure that keeps turning back |
| `in.NS`, `in.EW`, `in.CC` | the chime before "Next station" | 2.8 s, 7 to 9 notes, 0.18 s apart, bells | 2.7 s, 7 notes, 0.18 s |
| `in.NE` | the North East Line's arrival chime | 3.5 s, 4 slow notes, low and soft | 3.1 s, 4 notes |
| `in.DT` | the Downtown Line's chime | about 2 s, 2 or 3 notes | 2.1 s, 3 notes |
| `end.NS`, `end.EW`, `end.CC` | the longer chime before the last station | 5 to 6 s, 0.14 to 0.22 s steps | 5.2 s, 0.17 s |

Which of the long tunes belongs to which line was judged by pace and order, because the first video has no spoken labels. The maker of the real ones says that one direction sounds bright and the other mellow. The videos do not say which is which. Our tunes were compared with the real ones in all twelve keys: they are no closer than the same notes in random order, while two real versions of one tune score clearly higher.

### Making the clips again

`~/.cache/hyperframes/kokoro-venv/bin/python tools/voices.py [part of a clip name]`. The names are written in phonemes in `SAY`; Mandarin is written in pinyin with tone numbers. A clip is 24 kHz mono mp3 at 40 kbit/s, evened out to -19 dB while speaking. In a `st-` clip "Next station," and the name are said apart and joined with a pause; `clips.json` holds where the name starts, so one file serves both "Next station, X" and "X".

### Voices and licences

- Every clip is made with Kokoro-82M (weights and voices under Apache Licence 2.0), so they may be put online. English and Malay: a blend of two stock British voices, 60% `bf_alice` and 40% `bf_isabella`; Until 25 December 2026 the Mandarin, Malay and Tamil messages came from Kokoro too (`zf_xiaoxiao`, the English blend, `hf_beta`); they sounded artificial and were replaced.
- **The 14 Mandarin, Malay and Tamil messages** are made with Gemini (`gemini-3.8-flash-lite-tts`, stock voice `Kore`) by `tools/voices_gemini.py`, 0.88 US cents for all. The raw sound is in `data/raw/voices`; with `--raw data/raw/voices` the levels can be redone without asking Google again. `tools/voices.py` leaves these clips alone unless they are named. Google's Gemini API terms and prohibited use policy were read on 26 December 2026: they do not bar publishing the output; it must not imitate a person or be passed off as human. The About box says it is a computer voice. Read back by Whisper medium: Mandarin and Malay word for word; in Tamil it wrote two words differently (நடைமேடை, பின்னால்), so a Tamil speaker should listen.
- The blend was picked because its pitch, liveliness and pace lie near those of the real announcements. It is the same kind of voice, not a copy of a person: no recording was given to any voice model.
- The voices built into macOS (Amira, Vani, Tingting) are not used. Apple's licence allows them for personal, non-commercial projects only and rules out publishing or public sharing. Vani would sound more natural in Tamil, but only on a private copy.
- A Tamil speaker should listen to the `-ta` clips before the project goes online.

### Tamil wording is not SMRT's

The Tamil safety messages here are deliberately not the words that SMRT plays. The voice has no ள and says ல in its place. SMRT's gap message ends in "கொள்ளுங்கள்" (kollungal), and with a plain l that sounds like the word for "kill". So no Tamil line uses ள. ழ is left out too, because the voice sometimes turned it into ற, and so is ண, to be safe. The English, Mandarin and Malay messages are not affected.

| Clip | Says now | Meaning |
|---|---|---|
| `gap-ta` | தயவு செய்து ரயிலுக்கும் நடைமேடைக்கும் இடையே கவனமாக இருக்கவும். | Please be careful between the train and the platform. |
| `yellow-ta` | பாதுகாப்பிற்காக கோட்டிற்குப் பின்னால் நிற்கவும். | For safety, please stand behind the line. (The word for yellow, மஞ்சள், has ள.) |
| `sec-ta` | சந்தேகத்திற்குரிய எதையாவது பார்த்தால், நிலைய அதிகாரியிடம் தெரிவிக்கவும், அல்லது ஒன்பது ஒன்பது ஒன்பதுக்கு போன் செய்யவும். | If you see anything suspicious, please tell a station officer or phone 999. |
| `hold-ta` | பாதுகாப்பிற்காக கைப்பிடியைப் பிடிக்கவும். | For safety, please hold the handrail. |

The sentences are our own. Their parts were compared with Tamil news about trains and escalators, all read on 24 December 2026:

- "between the train and the platform" (ரயிலுக்கும், நடைமேடைக்கும் இடையே): [Vikatan](https://www.vikatan.com/government-and-politics/women-locked-in-between-train-and-platform-later-rescued)
- "be careful" (கவனமாக இருக்க வேண்டும்): [TV9 Tamil](https://www.tv9tamilnews.com/tamil-nadu/diwali-travel-alert-carrying-firecrackers-and-inflammable-items-on-trains-can-lead-to-3-years-in-jail-116780.html); the polite ending -க்கவும் in a metro notice (இருக்கவும்): [Thanthi TV](https://thanthitv.com/news/breaking/a-request-from-the-metro-administration-for-the-kind-attention-of-passengers)
- "stand behind the line" (கோட்டுக்குப் பின்னால் நிற்க) and "tell station staff" (தெரிவிக்க): [Dinakaran](https://www.dinakaran.com/district/kanchipuram-241226-3)
- "hold the handrail" (கைப்பிடியைப் பிடித்து): [Asianet News Tamil](https://tamil.asianetnews.com/gallery/life-style/escalator-safety-what-to-do-when-saree-or-footwear-gets-stuck-4gtmb8w)

No source was found for the whole sentences, nor for சந்தேகத்திற்குரிய and "போன் செய்யவும்" in `sec-ta`. No Tamil speaker has checked them.

### Checks (24 and 25 December 2026)

- Every clip was read back by a speech recogniser (Whisper medium, on this Mac). Level is within 1 dB, nothing clips, and no pause inside a clip is longer than half a second.
- Whole rides on every service in both directions, run by script with the real `announce.js` and the real timetable: 422 trips between stations, all 187 stations, each named once after leaving and once before stopping, no message cut short. Live rides in the page: Dover to Clementi, Upper Thomson to Caldecott, Sengkang to Compassvale, and a Downtown Line ride to Bugis.
- The sound was also rendered offline for one trip on each of East West, North East, Downtown, Thomson-East Coast, Circle and Sengkang West: beep counts and pitches came out as in the table, no errors.
- The voices were compared by numbers only, and the recogniser spells many local names in its own way. Names to check by ear: Bencoolen, Khatib, Bakau, Bras Basah, Dhoby Ghaut, Esplanade, Gul Circle, Hougang, Joo Koon, Kadaloor, Kembangan, Layar, Mattar, Pasir Ris, Petir, Punggol, Samudera, Segar, Soo Teck, Tampines, Tuas Link and all `-ta` clips. In `gap-ta` the recogniser hears இடையே (between) as இதையே (this very thing), so the ட may be soft.

## Recordings compared on 26 December 2026

66 clips, compared with what we play. Only pitch and rhythm were read from clips without a free licence.

- "Next Station Novina" (North South Line): two falling notes near 659 and 523 Hz before "Next station", and 764 Hz beeps with a strong third harmonic. Both match ours. On the older trains the two notes come before "Next station" as well as before the doors.
- "Doors are closing" from the Changi Airport line (simulator pack): the same two notes, then the voice, then the 764 Hz beeps. Matches.
- A platform door signal from a simulator pack: 2,796 Hz, a beep about every 0.2 s. Ours on the Thomson-East Coast Line is 2,915 Hz at the same pace, measured from a film. The pack does not say which station it is from, so ours stays.
- Our announcements are a computer voice, because no recording of the real announcers has a licence that lets us use it. About says so.
