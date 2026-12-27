// Works out station layouts away from the page's own thread, so walking and flying stay smooth.
import { planStation, useLines } from '../station/plan.js'; import { LINES } from '../lines/index.js';
useLines(LINES); let N, F; onmessage = e => { const m = e.data; if (m.network) { N = m.network; F = m.facts; return; } try { const p = planStation(m.slug, N, F); delete p.extras; delete p.facts; postMessage({ slug: m.slug, plan: p }); } catch (err) { postMessage({ slug: m.slug, error: String(err) }); } };
