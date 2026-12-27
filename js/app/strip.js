// The line diagram in the dock: one line drawn straight, with its stops, branches and moving trains. The stops spread out to fill the width there is.
const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const isLRT = l => ['BP', 'SK', 'PG'].includes(l), LEAN = 38*Math.PI/180, MIN = 31, MAX = 58, DROP = 36;
let pen; const wide = t => { pen ||= document.createElement('canvas').getContext('2d'); pen.font = `500 12px ${getComputedStyle(document.body).fontFamily}`; return pen.measureText(t).width; };

// Lays the line out with W between stops. Returns the markup, the width used and, for each service, where along the drawing a train stands.
function layout(app, color, id, W) {
  const n = app.network, paths = Object.entries(n.lines).filter(([l]) => id == 'LRT' ? isLRT(l) : l == id).flatMap(([l, q]) => q.paths.map(p => [l, p])), by = k => paths.find(q => q[1].id == k);
  const name = s => n.stations[s].name, longest = Math.max(...paths.flatMap(([, p]) => p.stations.map(s => wide(name(s))))), Y = Math.ceil(longest*Math.sin(LEAN))+24;
  let h = '', x = 6, low = 0, end = 0; const dots = [];
  const bar = (c, a, b) => { const dx = b[0]-a[0], dy = b[1]-a[1]; h += `<div class="bar" style="--c:${c};left:${a[0]}px;top:${a[1]-3}px;width:${Math.hypot(dx, dy)}px;transform:rotate(${Math.atan2(dy, dx)}rad)"></div>`; };
  const dot = (l, p, i, X, y, side) => { const s = p.stations[i], q = n.stations[s]; h += `<button data-s="${s}" class="${q.codes.length > 1 ? 'x' : ''}${side ? ' low' : ''}" style="--c:${color(l)};--y:${y}px;left:${X-W/2}px;width:${W}px;height:${side ? y+DROP-8 : y+26}px" title="${esc(q.name)}"><i></i><span>${esc(q.name)}</span><em>${esc(p.codes?.[i] || '')}</em></button>`; if (!side) end = Math.max(end, X+wide(q.name)*Math.cos(LEAN)+10); };
  const track = (p, at) => { const sv = app.services.find(v => v.path == p); if (sv) dots.push({ sv, at, el: [] }); };
  const note = (X, t, back) => { h += `<small style="top:${Y-8}px;left:${X}px${back ? ';transform:translateX(-100%)' : ''}">${t}</small>`; end = Math.max(end, X+(back ? 0 : wide(t))); };
  const flat = (l, p, x0, w, skip = -1) => { const at = f => [x0+f*w, Y], st = p.stations; bar(color(l), ...(w > 0 ? [at(0), at(st.length-1)] : [at(st.length-1), at(0)])); st.forEach((s, i) => { if (i != skip) dot(l, p, i, x0+i*w, Y); }); track(p, at); };
  // Branches hang on the station where they leave the line, and two loops share the station they start from, as on the ground.
  const runs = {
    CC() { const [l, a] = by('CE'), [k, b] = by('CC'), x0 = x+W/2, x1 = x0+(a.stations.length-1)*W; flat(l, a, x0, W, a.stations.length-1); flat(k, b, x1, W); x = x1+(b.stations.length-1)*W+16; note(x, 'round to Promenade'); x += wide('round to Promenade'); },
    EW() { const [l, a] = by('EW'), [k, b] = by('CG'), x0 = x+W/2, J = a.stations.indexOf(b.stations[0]), X = x0+J*W, y = Y+DROP+8, step = Math.max(104, W*2), at = f => f < 1 ? [X+f*W, Y+f*(y-Y)] : [X+W+(f-1)*step, y]; low = DROP; bar(color(k), at(0), at(1)); bar(color(k), at(1), at(b.stations.length-1)); flat(l, a, x0, W); for (let i = 1; i < b.stations.length; i++) dot(k, b, i, ...at(i), true); track(b, at); x = x0+(a.stations.length-.5)*W; },
    LRT() { const [l, a] = by('BP'), [k, b] = by('BPL'), x0 = x+W/2, x1 = x0+(a.stations.length-1)*W, m = b.stations.length-2; bar(color(k), [x1, Y], [x1+m*W, Y]); for (let i = 1; i <= m; i++) dot(k, b, i, x1+i*W, Y); track(b, f => [x1+Math.min(f, m)*W, Y]); flat(l, a, x0, W); x = x1+m*W+16; note(x, 'loops back'); x += wide('loops back')+22; twin('SW', 'SE'); x += 22; twin('PW', 'PE'); } };
  const twin = (A, B) => { const [l, a] = by(A), [k, b] = by(B), t = 'loop'; note(x, t); x += wide(t)+14; const x1 = x+(a.stations.length-1)*W; flat(l, a, x1, -W, 0); flat(k, b, x1, W); x = x1+(b.stations.length-1)*W+16; note(x, t); x += wide(t); };
  if (runs[id]) runs[id](); else for (const [l, p] of paths) { flat(l, p, x+W/2, W); x += p.stations.length*W; }
  return { h, w: Math.ceil(Math.max(x, end)+4), H: Y+30+low, dots };
}
export class Strip {
  constructor(app, color) { this.a = app; this.color = color; this.dots = []; this.id = null; const S = $('stops'); S.addEventListener('scroll', () => this.edges(), { passive: true });
    // the dock says how tall it is, so the station board can use exactly what is left
    new ResizeObserver(() => { const h = $('strip').offsetHeight; if (h) this.h = h, document.documentElement.style.setProperty('--dock', h+'px'); if (this.id && S.clientWidth && S.clientWidth != this.w) this.draw(this.id); }).observe($('strip')); }
  draw(id) { const S = $('stops'); this.id = id; this.dots = []; S.hidden = !id; $('strip').classList.toggle('open', !!id); if (!id) { S.innerHTML = ''; return; } const W = this.w = S.clientWidth, min = id == 'LRT' ? 26 : MIN, a = layout(this.a, this.color, id, min), b = layout(this.a, this.color, id, MAX), k = Math.max(0, Math.min(1, (W-a.w)/(b.w-a.w))), r = layout(this.a, this.color, id, Math.floor((min+(MAX-min)*k)*4)/4); S.innerHTML = `<div class="run" style="width:${r.w}px;height:${r.H}px">${r.h}</div>`; this.dots = r.dots; S.scrollLeft = 0; this.mark(this.a.slug); this.edges(); }
  edges() { const S = $('stops'), m = S.scrollWidth-S.clientWidth; S.classList.toggle('l', S.scrollLeft > 4); S.classList.toggle('r', S.scrollLeft < m-4); }
  mark(slug) { const S = $('stops'); for (const b of S.querySelectorAll('button')) { const on = b.dataset.s == slug; b.classList.toggle('on', on); if (on) { b.setAttribute('aria-current', 'true'); S.scrollLeft = b.offsetLeft-S.clientWidth/2; } else b.removeAttribute('aria-current'); } }
  trains(time) { const o = {}; for (const D of this.dots) { const run = $('stops').firstChild; D.sv.trains.forEach((t, i) => { let e = D.el[i]; if (!e) { e = D.el[i] = document.createElement('u'); run.append(e); } D.sv.state(t, time, o); const st = D.sv.tracks[o.track].stops; let f; if (o.stop >= 0) f = o.stop; else { const d = o.d, a = o.next, b = (a-o.dir+st.length)%st.length, L = Math.abs(st[a]-st[b]) || 1; f = Math.abs(a-b) > 1 ? b : b+(a-b)*Math.min(1, Math.abs(d-st[b])/L); } const q = D.at(f), g = D.at(f+.01); e.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) rotate(${Math.atan2(g[1]-q[1], g[0]-q[0]).toFixed(2)}rad)`; e.style.opacity = o.hide ? 0 : 1; }); } }
}
