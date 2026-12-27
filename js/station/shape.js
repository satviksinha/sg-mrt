// The mapped outline of a station in station coordinates, and how deep a point lies inside it. Data: outlines.js, made by tools/outlines.py.
import { unplace } from '../core/math.js';
import { OUTLINES } from './outlines.js';
const seg = (x, y, a, b) => { const dx = b[0]-a[0], dy = b[1]-a[1], f = Math.max(0, Math.min(1, ((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy || 1))); return Math.hypot(a[0]+dx*f-x, a[1]+dy*f-y); };
const pts = (q, f) => { const r = []; for (let i = 0; i < q.length; i += 2) r.push(unplace(f, q[i], q[i+1])); return r; };
export function shapeOf(slug, frame) { const o = OUTLINES[slug]; if (!o) return null; return { rings: o.rings.map(q => pts(q, frame)), walks: o.walks.map(q => pts(q, frame)) }; }
// metres from the edge, positive inside. A mapped walk counts as 6 m wide
export function within(S, [x, y]) { let best = -99; for (const r of S.rings) { let c = false, d = 1e9; for (let i = 0, n = r.length; i < n; i++) { const a = r[i], b = r[(i+1)%n]; if ((a[1] > y) != (b[1] > y) && x < (b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]) c = !c; d = Math.min(d, seg(x, y, a, b)); } best = Math.max(best, c ? d : -d); } for (const w of S.walks) for (let i = 1; i < w.length; i++) best = Math.max(best, 3-seg(x, y, w[i-1], w[i])); return best; }
