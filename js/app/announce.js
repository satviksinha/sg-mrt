// The voice in trains and stations. The clips in audio/ are made by tools/voices.py (a voice model, no recordings of real announcers).
// One voice at a time for the whole page: a job is a row of clips, and a more important job cuts a less important one short.
// What is known about the real wording and order, and what is a guess, is written in docs/notes/people-sound.md.
const ORDER = ['NS', 'EW', 'NE', 'CC', 'DT', 'TE', 'BP', 'SK', 'PG'], LRT = { BP: 1, SK: 1, PG: 1 }, SBS = { NE: 1, DT: 1, SK: 1, PG: 1 }, LANG = ['en', 'zh', 'ms', 'ta'], four = k => LANG.map(l => k+'-'+l);
// A row is a list of clips. '@st-x' is the name alone; '#in.NS' is a tune out of tunes.js; '#ding' the two falling notes.
import { tuneSecs, playTune } from './tunes.js';
const OLD_DING = /^(R151|C830)$/; // trains that still have the two falling notes instead of the line's tune
const inTune = (line, type) => line == 'TE' || OLD_DING.test(type) ? ['#ding'] : line == 'BP' ? [] : [LRT[line] ? '#in.LRT' : '#in.'+line];

export function changes(sv, slug, stations) { // the "change here" clip for a train of this service at this station
  const id = sv.path.id; if (slug == 'tanah-merah') return id == 'EW' ? ['ch-changi'] : ['ch-EW']; if (slug == 'promenade' && id == 'CC') return ['ch-dhoby']; if (slug == 'promenade' && id == 'CE') return ['ch-CC-DT'];
  const o = ORDER.filter(l => l != sv.line && stations[slug].lines.includes(l)); return o.length ? ['ch-'+o.join('-')] : []; }
// everything said between leaving one station and stopping at the next. The order on each line was taken down from recordings; see the notes
export function script(sv, o, stations, type = '') {
  const slug = sv.path.stations[o.next], end = !sv.loop && o.next == o.end, L = sv.line, late = L == 'TE', ch = changes(sv, slug, stations), cn = ch.map(k => k.replace('ch-', 'cn-')), T = inTune(L, type), gap = L == 'BP' ? ['gap-en'] : LRT[L] ? ['gap2-en'] : SBS[L] ? ['gap2-en', 'gap2-zh', 'gap2-ms', 'gap-ta'] : four('gap');
  const name = L == 'NE' ? 'ar-'+slug : '@st-'+slug, before = end && /^(NS|EW|CC)$/.test(L) && T[0] != '#ding' ? ['#end.'+L] : T;
  return { slug, end, next: [...(L == 'NE' ? [] : before), ...(late ? ['lean'] : LRT[L] && L != 'BP' ? ['lean2'] : []), 'st-'+slug, ...(end ? ['will-end', '@st-'+slug] : []), ...(late ? [] : cn)],
    arrive: [...(/^(NE|DT|CC)$/.test(L) ? T : []), name, ...gap, ...(end ? ['end'] : []), ...(late || end ? ch : []), ...(L == 'NE' && !end ? ['lean2'] : [])] }; }

export class Announcer {
  constructor(sound) { this.s = sound; this.a = sound.a; this.buf = new Map(); this.log = []; this.talk = true; this.job = null; this.q = []; this.said = {}; this.mark = {}; this.turn = 0; this.base = new URL('../../audio/', import.meta.url); }
  async list() { if (!this.asked) { this.asked = 1; try { this.clips = await (await fetch(new URL('clips.json', this.base))).json(); } catch (e) { console.warn('announcements', e.message); } } }
  build() { // two speakers: the small ones in a train ceiling, and the ones in a station hall
    const s = this.s, c = s.c, ir = (len, k) => { const n = c.sampleRate*len|0, b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let l = 0; for (let i = 0; i < n; i++) { l += (Math.random()*2-1-l)*.55; d[i] = l*Math.exp(-i/c.sampleRate*k); } } return b; };
    const speaker = (lo, hi, len, k, wet, vol) => { const i = s.filt('highpass', lo), p = s.filt('peaking', 1900, .8), f = s.filt('lowpass', hi), g = s.gain(vol, s.lim), cv = c.createConvolver(); p.gain.value = 4; cv.buffer = ir(len, k); s.chain(i, p, f, g); s.chain(f, cv, s.gain(wet, s.lim)); return i; };
    this.train = speaker(270, 5200, .28, 16, .16, .88); this.hall = speaker(300, 4300, 1.5, 3.6, .30, .56); }
  // ---- clips
  get(id) { let p = this.buf.get(id); if (p) { this.buf.delete(id); this.buf.set(id, p); return p; } p = fetch(new URL(id+'.mp3', this.base)).then(r => { if (!r.ok) throw new Error(id+' '+r.status); return r.arrayBuffer(); }).then(b => this.s.c.decodeAudioData(b)).catch(e => { console.warn('announcement', e.message); return null; }); this.buf.set(id, p); if (this.buf.size > 48) this.buf.delete(this.buf.keys().next().value); return p; } // only what is about to be said is loaded; the last 48 are kept
  id(k) { return k.replace(/^@/, ''); }
  secs(k) { if (k[0] == '#') return tuneSecs(k.slice(1)); const m = this.clips?.[this.id(k)]; return m ? m[0]-(k[0] == '@' ? m[1] || 0 : 0) : 0; }
  rest(k) { return k[0] == '#' ? 0 : k == 'will-end' ? .02 : /^st-/.test(k) ? .75 : .32; } // the pause after a clip
  length(row) { return row.reduce((t, k) => t+this.secs(k)+this.rest(k), 0); }
  // ---- saying things. prio: 5 doors, 4 station names, 3 arriving train, 1 now and then. by = give up if it cannot start within so many seconds
  say(row, { prio = 1, place = 'train', by = 3, out } = {}) {
    row = row.filter(k => k[0] == '#' || this.clips[this.id(k)]); if (!row.length) return; const j = { row, prio, place, out, until: this.s.c.currentTime+by, src: [] }; if (this.job && this.job.prio >= prio) { if (prio > 1) { this.q.push(j); this.q.sort((a, b) => b.prio-a.prio); if (this.q.length > 2) this.q.pop(); } return; }
    if (this.job) this.cut(.12); this.start(j); }
  async start(j) { this.job = j; j.end = 1e9; const B = await Promise.all(j.row.map(k => k[0] == '#' ? null : this.get(this.id(k)))); if (this.job != j) return; const s = this.s, c = s.c, t0 = c.currentTime+.03; if (t0 > j.until+1) { this.job = null; return; }
    j.g = s.gain(1, j.out || (j.place == 'train' ? this.train : this.hall)); let t = t0; j.row.forEach((k, i) => { if (k[0] == '#') playTune(s, j.g, k.slice(1), t-c.currentTime); else if (B[i]) { const b = c.createBufferSource(), from = k[0] == '@' ? this.clips[this.id(k)][1] || 0 : 0; b.buffer = B[i]; b.connect(j.g); b.start(t, from); j.src.push(b); } this.log.push({ t: +(this.a.time+t-t0).toFixed(1), clip: k, place: j.place, prio: j.prio }); t += this.secs(k)+this.rest(k); }); j.end = t; if (this.log.length > 900) this.log.splice(0, 300); }
  cut(sec = .3) { const j = this.job; this.job = null; if (!j) return; const t = this.s.c.currentTime; if (j.g) { j.g.gain.setTargetAtTime(0, t, sec/3); for (const b of j.src) try { b.stop(t+sec+.05); } catch {} setTimeout(() => j.g.disconnect(), sec*1000+400); } j.cut = true; }
  hush(sec) { this.q.length = 0; this.cut(sec); }
  // ---- every frame. b: the station you are in, P: the trains you can hear, nearest first
  update(eye, dt, b, P) {
    if (!this.clips) { this.list(); return; } const now = this.s.c.currentTime, A = this.a, R = A.mode == 'ride' ? A.riding : null, ride = R && R.view != 'out', hall = A.mode == 'walk' && b && (eye.inside || A.walker?.on); /* an open-air platform counts as outdoors, but you stand on its floor */ this.away = hall ? 0 : (this.away || 0)+dt; const j = this.job;
    if (j && now > j.end) { this.job = null; if (j.g) setTimeout(() => j.g.disconnect(), 1500); } if (!this.talk) { if (this.job) this.hush(.2); return; }
    if (this.job && (this.job.place == 'train' ? !ride : ride || this.away > 1.2)) this.hush(.35); this.q = this.q.filter(q => now < q.until && (q.place == 'train' ? ride : hall)); if (!this.job && this.q.length) this.start(this.q.shift());
    this.s.set(this.s.fx.gain, this.job ? (ride ? .42 : .6) : 1, this.job ? .12 : .5); if (ride) this.riding(R, dt); else { this.said = {}; this.on = null; if (hall) this.hallway(eye, b, P); } }
  since(k) { return this.a.time-(this.mark[k] ?? -1e9); }
  // one message now and then, in turn; the four-language ones only when there is time for all four
  extra(list, room, place) { const n = list.length; for (let i = 0; i < n; i++) { const r = list[(this.turn+i)%n], row = Array.isArray(r) ? r : [r], use = this.length(row) < room ? row : this.length(row.slice(0, 1)) < room ? row.slice(0, 1) : null; if (use) { this.turn += i+1; this.say(use, { prio: 1, place }); this.mark.extra = this.a.time; return; } } }
  riding(R) {
    const o = R.o, sv = R.tr.svc; if (this.on != R.tr.id) { this.on = R.tr.id; this.said = {}; this.mark.extra = this.a.time-25; } if (o.next === undefined) return; if (o.stop >= 0) { this.said = {}; return; }
    const S = this.said; if (!S.row) { S.row = script(sv, o, this.a.network.stations, R.tr.type); S.lead = this.length(S.row.arrive.filter(k => !/^(ch-|end|lean)/.test(k)))-.5; for (const k of [...S.row.next, ...S.row.arrive]) if (k[0] != '#') this.get(this.id(k)); }
    if (!S.next && Math.abs(o.v) > 6) { S.next = 1; if (o.left > S.lead+this.length(S.row.next)*.4) { this.say(S.row.next, { prio: 4, by: 8 }); this.mark.name = this.a.time; } }
    if (!S.arrive && o.left <= S.lead) { S.arrive = 1; if (o.left > 1.5) this.say(S.row.arrive, { prio: 4, by: 9 }); }
    if (S.next && !S.arrive && !this.job && this.since('extra') > 60 && this.since('name') > 14) this.extra(LRT[sv.line] ? ['seat', four('sec')] : ['seat', ...(sv.line == 'NE' ? ['move'] : []), four('sec'), 'food', 'centre'], o.left-S.lead-3, 'train'); }
  towards(sv, o) { return sv.loop ? (sv.line == 'CC' ? (o.dir > 0 ? 'to-anticlockwise' : 'to-clockwise') : 'to-any') : o.next == o.end ? 'to-any' : 'to-'+sv.path.stations[o.end]; } // "The train to ... is arriving"
  hallway(eye, b, P) {
    const A = this.a, slug = b.plan.slug; if (this.hall0 != slug) { this.hall0 = slug; this.mark.extra = A.time-70; this.seen = {}; this.nth = 0; for (const sv of A.services) if (sv.path.stations.includes(slug)) for (const c of sv.cycles) for (const g of c.runs) this.get(this.towards(sv, { end: g.S[g.S.length-1].stop, dir: g.dir, next: -1 })); for (const k of ['door', 'door2']) this.get(k); if (!eye.under) this.get('yellow-en'); }
    for (const p of P) { const q = p.q, sv = q.t.svc, o = p.o; if (sv.path.stations[o.next] != slug || Math.abs(p.y-eye.y) > 4 || p.d > 330) continue; const id = q.t.id; if (o.stop >= 0) { if (this.seen[id] == 1 && o.doors > .3) { this.seen[id] = 2; if (this.nth%3 == 1 && !this.job) this.say(['letoff'], { prio: 1, place: 'hall' }); } else if (o.doors < .1 && o.left < 3) this.seen[id] = 0; continue; }
      const tune = /^(NS|EW|CC)$/.test(sv.line); if (!this.seen[id] && o.left < (tune ? 18 : 13) && o.left > 4) { this.seen[id] = 1; this.nth++; const to = this.towards(sv, o), open = !eye.under, all = open && this.nth%4 == 1 && !P.some(r => r != p && r.o.stop < 0 && r.o.left < 32 && sv.path.stations[r.o.next] == slug); this.say([...(tune ? ['#'+sv.line+(o.dir > 0 ? '.up' : '.down')] : []), to, ...(open ? (all ? four('yellow') : ['yellow-en']) : [])], { prio: 3, place: 'hall', by: 7 }); } }
    if (this.job) return; const e = this.s.near; if (e < 7 && this.since('hold') > 110 && this.since('extra') > 25) { this.mark.hold = this.mark.extra = A.time; this.say(four('hold'), { place: 'hall' }); } else if (this.since('extra') > 95 && !P.some(p => p.o.stop < 0 && p.o.left < 20 && p.d < 330)) this.extra([four('sec'), 'food'], 60, 'hall'); }
  // "Doors are closing", from the speaker over your head or from the open doors of a train at the platform
  door(p, vol, k) { if (!this.talk || !this.clips) return; if (p.mine) this.say([k], { prio: 5, by: 1 }); else { const s = this.s, g = s.gain(1); s.chain(g, s.filt('highpass', 300), s.filt('lowpass', 3600), s.at(p.x, p.y+1, p.z, Math.min(.9, vol))); this.say([k], { prio: 2, place: 'hall', by: .5, out: g }); } }
}
