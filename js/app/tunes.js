// The short tunes. All of them were written for this model. The real ones on the North South, East West and Circle Lines are a composer's
// work and are not copied: ours only share their length, their pace and the kind of instrument. What each stands for is in docs/notes/people-sound.md.
// A tune is [seconds per step, seconds until the voice may follow, instrument, 'note:step ...', softer second part].
const BELL = { p: [[1, 1], [2.76, .22], [5.4, .07]], ring: 1.3 }, MARIMBA = { p: [[1, 1], [4, .2], [9.2, .05]], ring: .5, twice: 1 }, VIBES = { p: [[1, 1], [4, .12]], ring: 1.6 };
const line = (step, sec, up, low) => ({ up: [step, sec, BELL, up, low], down: [step, sec, MARIMBA, up, low, -12] }); // one direction bright, the other an octave lower and struck twice, so that you can tell them apart without looking
export const TUNES = {
  // on the platform, while a train comes in
  NS: line(.27, 8.9, 'D5:0 G5:2 A5:3 B5:4 A5:6 D6:8 B5:10 A5:11 G5:12 E5:14 G5:16 A5:18 B5:19 E6:20 D6:22 B5:24 A5:26 B5:27 G5:28', 'G4:0 B4:4 E4:8 G4:12 C5:16 E4:20 D5:24 G4:28'),
  EW: line(.15, 9.1, 'A4:0 D5:4 E5:6 A5:8 G5:14 E5:16 F#5:20 B4:24 E5:28 G5:32 B5:36 A5:42 E5:44 G5:48 F#5:52 D5:55', 'D4:0 A4:8 E4:16 B4:24 C5:32 G4:36 A4:44 D4:55'),
  CC: line(.30, 9.0, 'A5:0 F5:1 G5:2 C5:3 A5:4 F5:5 G5:6 D6:7 C6:8 A5:9 Bb5:10 F5:11 G5:12 A5:16 F5:17 G5:18 C5:19 D5:20 F5:21 E5:22 G5:23 F5:24', 'F4:0 C5:4 D5:8 C5:12 F4:16 Bb4:20 F4:24'),
  // in the train, before "Next station"
  in: { NS: [.18, 2.7, BELL, 'D5:0 G5:1 B5:2 A5:3 D6:5 B5:6 G5:8', 'G4:0 D5:8'], EW: [.18, 2.7, BELL, 'A5:0 E5:1 F#5:2 B4:3 D5:5 G5:6 E5:8', 'D4:0 A4:8'], CC: [.18, 2.7, BELL, 'A5:0 F5:1 G5:2 C5:3 C6:5 A5:6 F5:8', 'F4:0 C5:8'], NE: [.53, 3.1, VIBES, 'E5:0 C5:1 G4:2 A4:3'], DT: [.42, 2.1, VIBES, 'G5:0 E5:1 A5:2'], LRT: [.4, .9, VIBES, 'A5:0'] },
  // in the train, before the last station
  end: { NS: [.17, 5.2, BELL, 'D6:0 B5:2 A5:3 G5:4 A5:6 B5:8 G5:10 E5:12 D5:14 E5:16 G5:18', 'G4:0 E4:6 C5:10 G4:18'], EW: [.17, 5.2, BELL, 'B5:0 G5:2 A5:3 E5:4 G5:6 F#5:8 D5:10 E5:12 B4:14 D5:18', 'D5:0 C5:6 A4:12 D4:18'], CC: [.17, 5.2, BELL, 'C6:0 A5:1 Bb5:2 G5:3 A5:4 F5:5 G5:6 E5:7 F5:8 D5:10 C5:12 G5:14 F5:18', 'F4:0 D5:6 Bb4:10 F4:18'] } };
const NAME = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const hz = n => 440*2**((NAME[n[0]]+(n[1] == '#' ? 1 : n[1] == 'b' ? -1 : 0)+12*(+n[n.length-1]+1)-69)/12);
export const pick = id => id.split('.').reduce((o, k) => o?.[k], TUNES); // 'in.NS', 'NS.up'
export const tuneSecs = id => id == 'ding' ? 2.1 : pick(id)?.[1] || 0;
export function playTune(s, to, id, t = 0) { // s: the Sound, t: seconds from now
  if (id == 'ding') return s.ding(to, t); const T = pick(id); if (!T) return; const [step, , I, up, low, move = 0] = T, k = 2**(move/12);
  for (const [part, v] of [[up, .2], [low, .09]]) for (const q of part ? part.split(' ') : []) { const [n, at] = q.split(':'); s.strike(to, hz(n)*k*(part == low && move ? 2 : 1), t+at*step, I.ring, v, I.p); if (I.twice && part == up) s.strike(to, hz(n)*k, t+at*step+step*(step < .2 ? 1 : .5), I.ring, v*.45, I.p); } }
