// Riding a lift on foot: stand in front and it comes, walk in, the doors close, it goes, the doors open. The car and its doors are drawn and
// moved in js/parts/moves.js; this decides where the visitor is and what they may choose. No page and no three.js in here, so
// js/station/liftcheck.js can ride every lift with the same code.
const DOOR = .84; // further out than this, measured from the middle of the car, and the doors would close on you
export class LiftRider {
  constructor() { this.l = null; }
  reset() { if (this.l) { this.l.state.rider = false; this.l.state.block = false; } this.l = null; this.in = false; }
  // after every step of the walker. lifts: those of the station it walks in. Returns what to show, or null when no lift is near
  update(w, lifts, dt) {
    const s = w.s1, t = w.t1, y = w.y-w.f.y; let hit = null; for (const l of lifts || []) { const [u, v] = l.local(s, t); if (Math.abs(u) > 3.6 || Math.abs(v) > 1.6) continue; const S = l.state, inn = w.on === l.pad; let at = -1; l.levels.forEach((h, i) => { if (Math.abs(l.y0+h-y) < .45) at = i; }); const f = u*l.face(inn ? S.at : Math.max(at, 0)); if (inn || at >= 0 && f > 1 && f < 2.9 && Math.abs(v) < 1.15) { const d = Math.abs(u); if (!hit || d < hit.d) hit = { l, inn, at, f, v, d }; } }
    if (this.l && this.l !== hit?.l) { const S = this.l.state; S.rider = S.block = false; S.auto = true; S.to = S.at; S.wait = Math.max(0, Math.min(S.wait, 3)); this.l = null; this.in = false; } if (!hit) return null;
    const { l, inn, at, f, v } = hit, S = l.state; if (this.l !== l) { this.l = l; this.in = false; } S.rider = inn; S.auto = false; S.block = f > DOOR && f < 1.52 && Math.abs(v) < .8;
    const rest = !S.move, open = rest && S.open > .9, out = { lift: l, inside: inn, stops: l.stops, at: S.at, to: S.to, moving: S.move || rest && S.to != S.at, open };
    if (!inn) { this.in = false; if (S.move) { if (S.to != at) S.next = at; } else if (S.at != at) l.goTo(at); else { S.to = at; S.wait = Math.max(S.wait, 2.5); } out.here = at; return out; }
    if (!this.in) { this.in = true; this.t = 0; this.went = false; } if (S.next != null) S.next = null; const clear = f < DOOR-.02; if (clear && rest) this.t += dt;
    if (rest && S.to == S.at) { S.wait = Math.max(S.wait, .5); if (!this.went && l.levels.length == 2 && open && this.t > 1.1) this.pick(1-S.at); }
    return out; }
  pick(i) { const l = this.l; if (!l || !this.in || i == l.state.at && !l.state.move || l.state.move) return; this.went = true; l.goTo(i); }
}
