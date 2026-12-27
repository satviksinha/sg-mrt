// A station house on the street right over the ticket hall (docs/notes/stations.md, "Station house"): escalators inside the hall climb through its ceiling into one street
// hall, and several exits are doors of that house. Belongs to the planner in plan.js; option: house: { on, y, rect, h, look, flights, doors, ways }, station metres.
import { rect, xf, fwd, strip } from './geo.js';
import { wrap } from './base.js';
const SLAB = .5;
export const houseWays = {
  //   on: the hall. y: floor of the house. rect [s0, t0, s1, t1]
  //   flights [{ set, s, t, dir, way }]   s, t: the head. dir 1 or -1: which way it climbs along s
  //   doors [{ exit, s, t, side, w, out }]   side 1 or -1: the wall on +t or -t. out: metres of covered way in front of the door
  //   body: the whole building [s0, t0, s1, t1], when only a part of it is open to people
  house(H) {
    const b = this.B.find(q => q.id == H.on), id = 'house', y = H.y, h = H.h || 4, ring = xf(b.f, rect(...H.rect)), hall = b.lv;
    const l = { id, zone: id, kind: 'concourse', y, h, body: b.id, street: true, house: b.id, look: H.look, shell: H.body && xf(b.f, rect(...H.body)), box: H.body || H.rect, open: H.rect, f: b.f, glazed: H.glazed, pieces: [{ ring, paid: false, h }], holes: [], over: [], paid: [], joins: [b.id], ring, feet: [] }; this.levels.push(l);
    this.busy.push({ ring: l.shell || ring, y0: y-SLAB, y1: y+h+.7, kind: 'hall', id });
    for (const f of H.flights) { const k = this.bank(f.set, y-b.yc), w = k.width/2+.06, a = f.dir > 0 ? 0 : Math.PI, gid = `h${this.moves.length}`, E = k.items.filter(i => i.kind == 'E');
      for (const i of k.items) { const p = fwd(b.f, [f.s-f.dir*i.run, f.t+f.dir*i.off]); this.moves.push({ id: `${gid}-${i.kind}${i.off.toFixed(1)}`, group: gid, kind: i.kind == 'E' ? 'escalator' : 'stair', from: [p[0], b.yc, p[1]], yaw: wrap(a+b.f.yaw), rise: k.rise, run: i.run, width: i.width-(i.kind == 'E' ? .7 : .3), box: i.width, dir: i.kind == 'E' ? (E.length > 1 && i == E.at(-1) ? 'down' : 'up') : null, lvl0: b.id, lvl1: id, paid: false }); }
      const hF = k.back(k.rise-SLAB), hC = k.back(b.hc), cut = q => xf(b.f, rect(f.s-f.dir*q, f.t-w, f.s, f.t+w)), hole = cut(hF); l.holes.push(hole); hall.over.push(cut(hC)); this.cuts.push({ ring: hole, y });
      (this.wells ||= []).push({ id: gid, body: id, low: b.id, high: id, s: f.s, t: f.t, dir: f.dir, w: w*2, f: b.f, y0: b.yc, rise: k.rise, hF, hC, yCeil: b.yc+b.hc, yFloor: y, outer: false, house: true, items: k.items, foot: f.s-f.dir*k.run });
      l.feet.push({ at: fwd(b.f, [f.s-f.dir*(k.run+.9), f.t]), head: wrap(a+b.f.yaw), top: fwd(b.f, [f.s+f.dir, f.t]) }); this.busy.push({ ring: strip(fwd(b.f, [f.s-f.dir*k.run, f.t]), fwd(b.f, [f.s, f.t]), w*2), y0: b.yc, y1: y+3, kind: 'shaft', id: b.id }); }
    this.housed = new Set(); for (const d of H.doors) { const e = this.want.find(q => q.id == d.exit), w = d.w || 6, out = d.out ?? 3, p = v => fwd(b.f, [d.s, d.t+d.side*v]), q = p(out); this.housed.add(e.id); this.streetPath({ id, yc: y }, { ...e, y: d.y ?? e.y }, [p(-2), q], w, 'exit-'+e.id, Math.hypot(d.s-e.s, d.t-e.t)); Object.assign(this.exits.at(-1), { body: b.id, house: true }); this.level('exit-'+e.id).housed = true; } },
  // a public passage between two others, or between a hall and a passage, on the floor of the hall: { id, pts, w }, page metres
  way(b, W) { const lv = this.addPass(b, W.id, W.pts.map(p => this.at(p)), W.w || 5.6, b.yc, false); lv.joins = W.joins || [b.id]; b.pass = b.pass.filter(q => q.id != W.id); } };
