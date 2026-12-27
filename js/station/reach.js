// Every way in and out as people have it: escalators only run their own way, gates let people through both ways, lifts always work.
// Uses the grid the crowd walks on (js/app/people.nav.js), so what passes here is what people in the app can do.
import { Nav } from '../app/people.nav.js';
import { STREET } from './base.js';
export function grid(plan, k) { const nav = new Nav({ kit: k, plan }); for (const _ of nav.make()); return nav; }
export function reach(plan, k) { // -> { bad: ['A -> P:NS left', ...], n }
  const nav = grid(plan, k);
  const next = new Map(); for (const p of nav.ports) { if (!next.has(p.ca)) next.set(p.ca, new Set()); next.get(p.ca).add(p.cb); }
  const from = c => { const s = new Set([c]), q = [c]; while (q.length) for (const n of next.get(q.pop()) || []) if (!s.has(n)) { s.add(n); q.push(n); } return s; };
  const E = nav.exits, T = nav.tracks.filter(t => t.c >= 0), bad = [], apart = (a, b) => STREET.has(plan.slug) && a != b, name = t => `${t.p.id} ${t.side < 0 ? 'left' : 'right'}`; let n = 0;
  for (const e of plan.exits) if (!e.lost && !e.shut && e.style != 'over' && !E.some(q => q.e === e)) bad.push(`exit ${e.id}: nowhere to stand`); for (const t of nav.tracks) if (t.c < 0) bad.push(`${name(t)}: nowhere to wait`);
  const R = new Map(); for (const c of [...E, ...T].map(q => q.c)) R.has(c) || R.set(c, from(c));
  for (const t of T) for (const e of E) { if (apart(t.p.body, e.e.body)) continue; n += 2; if (!R.get(e.c).has(t.c)) bad.push(`${e.e.id} > ${name(t)}`); if (!R.get(t.c).has(e.c)) bad.push(`${name(t)} > ${e.e.id}`); }
  for (const a of T) for (const b of T) if (a.p !== b.p && !apart(a.p.body, b.p.body)) { n++; if (!R.get(a.c).has(b.c)) bad.push(`change ${name(a)} > ${name(b)}`); }
  return { bad, n, cells: nav.N }; }
