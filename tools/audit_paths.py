"""Compares the exits and passages of the model with the ways OpenStreetMap has inside and around the stations. Changes nothing in the project.
Run: .venv/bin/python -I tools/audit_paths.py <folder for scratch files> [plan] [check] [ways slug ...] [plot slug ...]
  plan   plans every station (node, 12 s) into <folder>/plans.json       check   the automatic comparison, one JSON line per finding, into <folder>/found.jsonl
  ways   prints the mapped indoor and underground ways, stairs, entrances, lifts and low shops near a station       plot   draws map and model over each other
What the checks look for is written at each of them. They only point at places to read by hand: tags are often missing, so a missing stair proves nothing."""
import collections, json, math, os, pickle, subprocess, sys
R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); sys.path.insert(0, R+'/tools')
from geo import xz
import shapely as sh
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
D, OUT = math.dist, os.path.abspath(sys.argv[1])
JS = r"""
import { readFileSync as R, writeFileSync as W } from 'node:fs';
const root = 'file://'+process.argv[1]+'/', J = f => JSON.parse(R(process.argv[1]+'/'+f)), P = await import(root+'js/station/plan.js'), L = (await import(root+'js/lines/index.js')).LINES; P.useLines?.(L); const { kindsOf } = await import(root+'js/station/exit-kinds.js');
const n = J('data/network.json'), F = {}, out = {}, r = v => +(+v).toFixed(1); for (const l of ['NS', 'EW', 'NE', 'CC', 'DT', 'TE', 'LRT']) F[l] = J(`data/facts/${l}.json`);
for (const s of Object.keys(n.stations)) try { const p = P.planStation(s, n, F), f = p.frame, c = Math.cos(f.yaw), q = Math.sin(f.yaw), w = (a, b) => [r(f.x+c*a-q*b), r(f.z+q*a+c*b)];
  out[s] = { frame: f, ground: p.ground, levels: p.levels.map(l => ({ id: l.id, kind: l.kind, y: r(l.y), body: l.body, street: l.street, rings: l.pieces.map(x => x.ring.map(a => w(...a))), paid: l.pieces.map(x => !!x.paid), path: l.path?.map(a => w(...a)), joins: l.joins })),
    moves: p.moves.filter(m => m.from).map(m => ({ kind: m.kind, paid: m.paid, l0: m.lvl0, l1: m.lvl1, y0: r(m.from[1]), rise: r(m.rise ?? 0), from: w(m.from[0], m.from[2]), to: w(m.from[0]+Math.cos(m.yaw)*(m.run || 0), m.from[2]+Math.sin(m.yaw)*(m.run || 0)) })),
    gates: p.gates.map(g => ({ level: g.level, id: g.id, p: w(g.s, g.t) })), exits: p.exits.map(e => ({ id: e.id, code: e.code, level: e.level, style: e.style, kind: e.kind, lost: e.lost, shut: e.shut, rise: r(e.rise ?? 0), top: w(e.top.s, e.top.t), y: r(e.top.y), path: e.path?.map(a => w(...a)) })), malls: (p.malls || []).map(m => m.name), net: n.stations[s].exits, kinds: kindsOf(s) }; } catch (e) { out[s] = { err: String(e) }; }
W(process.argv[2], JSON.stringify(out)); console.log(Object.keys(out).length, 'plans', Object.keys(out).filter(k => out[k].err).join(' '));"""
FOOT = ('footway', 'steps', 'corridor', 'pedestrian', 'path', 'elevator')
def low(t): # below the ground: a negative layer or level, or a tunnel that is no archway through a house
    v = str(t.get('level', '')); a = [x for x in v.replace(';', ' ').split() if x]
    if a: return a[0].startswith('-') and v not in ('0-1',)
    return str(t.get('layer', '0')).startswith('-') or t.get('tunnel') == 'yes' or t.get('location') == 'underground'
def lev(t):
    try: return [float(x) for x in str(t['level']).split(';')]
    except (KeyError, ValueError): return None
def load():
    f = OUT+'/map.pkl'
    if os.path.exists(f): return pickle.load(open(f, 'rb'))
    s = pickle.load(open(R+'/data/raw/osm/street.pkl', 'rb')); w = json.load(open(R+'/data/raw/walks.json')); W = {}
    q = lambda p: tuple(round(v, 1) for v in xz(*p))
    for i, t, n, p in s['ways']: W[i] = (i, dict(t), list(n), [q(x) for x in p])
    for x in w['ways']: W[x['id']] = (x['id'], {**W.get(x['id'], (0, {}))[1], **x['t']}, x['n'], [tuple(round(v, 1) for v in p) for p in x['p']])
    N = {i: (i, dict(t), q((x, y))) for i, x, y, t in s['nodes']}
    for x in w['nodes']: N[x['id']] = (x['id'], {**N.get(x['id'], (0, {}))[1], **x['t']}, tuple(round(v, 1) for v in x['p']))
    A = [(dict(t), [q(x) for x in r[0][0]]) for t, r in s['areas']]
    m = dict(ways=list(W.values()), nodes=list(N.values()), areas=A); pickle.dump(m, open(f, 'wb')); return m
class Near: # what lies within a box
    def __init__(s, m):
        s.m = m; s.tw = sh.STRtree([LineString(w[3]) if len(w[3]) > 1 else Point(w[3][0]) for w in m['ways']]); s.tn = sh.STRtree([Point(n[2]) for n in m['nodes']]); s.ta = sh.STRtree([Polygon(a[1]) if len(a[1]) > 3 else Point(a[1][0]) for a in m['areas']])
    def ways(s, g): return [s.m['ways'][i] for i in s.tw.query(g, 'intersects')]
    def nodes(s, g): return [s.m['nodes'][i] for i in s.tn.query(g, 'intersects')]
    def areas(s, g): return [s.m['areas'][i] for i in s.ta.query(g, 'intersects')]
def rooms(p, kinds=None, low_only=False): return [Polygon(r) for l in p['levels'] if (not kinds or l['kind'] in kinds) and (not low_only or l['y'] < -2) for r in l['rings']]
def zone(p, d=90): return unary_union([Point(e['top']).buffer(d) for e in p['exits']]+[r.buffer(d*.6) for r in rooms(p)])
KEYS = ('highway', 'footway', 'name', 'ref', 'level', 'layer', 'tunnel', 'covered', 'indoor', 'bridge', 'incline', 'conveying', 'step_count', 'access', 'foot', 'railway', 'entrance', 'shop', 'amenity', 'barrier', 'fee', 'building', 'note', 'description', 'location', 'room', 'operator')
brief = lambda t: {k: v for k, v in t.items() if k in KEYS}
def show(near, p, slug):
    z = zone(p, 60); print('==', slug, 'ground', p['ground'])
    for l in p['levels']: print('  L', l['id'], l['kind'], l['y'], l.get('path'))
    for e in p['exits']: print('  X', e['id'], e['style'], e.get('kind'), 'from', e['level'], 'rise', e['rise'], 'top', e['top'], 'y', e['y'])
    print('  G', [(g['id'], g['p']) for g in p['gates']])
    for i, t, n, q in sorted(near.ways(z), key=lambda w: w[1].get('highway') or ''):
        h = t.get('highway')
        if h in FOOT and (low(t) or 'level' in t or 'indoor' in t or h in ('steps', 'corridor') or t.get('bridge') or t.get('covered')) or t.get('indoor') or 'subway' in str(t.get('building')) or 'train_station' in str(t.get('building')): print('  W', i, brief(t), 'len', round(sum(D(a, b) for a, b in zip(q, q[1:])), 1), q if len(q) < 12 else [q[0], '..', q[len(q)//2], '..', q[-1]])
    for i, t, q in near.nodes(z):
        if 'railway' in t or t.get('highway') in ('elevator',) or t.get('entrance') in ('main', 'staircase', 'exit') or t.get('barrier') in ('turnstile',) or t.get('amenity') == 'ticket_validator' or str(t.get('level', '')).startswith('-'): print('  N', i, brief(t), q)
def plot(near, p, slug, k=None):
    from PIL import Image, ImageDraw, ImageFont
    z = zone(p, 45); x0, y0, x1, y1 = z.bounds; k = k or min(6, 1500/max(x1-x0, y1-y0)); im = Image.new('RGB', (int((x1-x0)*k), int((y1-y0)*k)), '#fff'); d = ImageDraw.Draw(im, 'RGBA'); F = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 13); T = lambda q: ((q[0]-x0)*k, (q[1]-y0)*k); b = sh.box(x0, y0, x1, y1)
    for t, q in near.areas(b):
        if 'building' in t: d.polygon([T(a) for a in q], fill='#f1e9dc', outline='#cba')
    for l in p['levels']:
        for r in l['rings']: d.polygon([T(a) for a in r], fill={'concourse': (90, 140, 255, 60), 'platform': (160, 160, 160, 50)}.get(l['kind'], (90, 200, 255, 90)), outline=(40, 90, 200, 160))
    for i, t, n, q in near.ways(b):
        h = t.get('highway'); c, w = None, 2
        if h in ('primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'trunk', 'service'): c, w = '#d5dde5', 5
        if h in FOOT: c, w = '#7b7', 2
        if h in FOOT and t.get('bridge'): c, w = '#089', 3
        if h in FOOT and (low(t) or t.get('indoor') or h == 'corridor'): c, w = '#d0d', 4
        if h == 'steps': c, w = ('#f60' if t.get('conveying') else '#d00'), 6
        if c and len(q) > 1: d.line([T(a) for a in q], fill=c, width=w)
        if h in FOOT and (low(t) or 'level' in t or h == 'steps') and k > 3 and len(q) > 1: m = T([(a+b)/2 for a, b in zip(q[0], q[-1])]) if len(q) < 3 else T(q[len(q)//2]); d.text(m, f"{i} {t.get('level', '')}", fill='#606', font=ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 10))
    for i, t, q in near.nodes(b):
        s = t.get('railway') == 'subway_entrance' and 'EXIT '+t.get('ref', t.get('name', '?')) or t.get('highway') == 'elevator' and 'lift '+t.get('level', '') or t.get('highway') == 'bus_stop' and 'bus' or t.get('amenity') == 'ticket_validator' and 'GATES' or str(t.get('level', '')).startswith('-') and t.get('name', '') or t.get('barrier') == 'turnstile' and 'turnstile'
        if s: a, c = T(q); d.ellipse((a-4, c-4, a+4, c+4), fill='#00f'); d.text((a+6, c-7), s[:30], fill='#00f', font=F)
    for m in p['moves']: d.line([T(m['from']), T(m['to'])], fill=(20, 60, 160, 255), width=2)
    for g in p['gates']: a, c = T(g['p']); d.rectangle((a-5, c-5, a+5, c+5), fill='#0a0')
    for e in p['exits']: a, c = T(e['top']); d.ellipse((a-6, c-6, a+6, c+6), outline='#f00', width=3); d.text((a+8, c+3), 'model '+e['id'], fill='#c00', font=F)
    im.save(f'{OUT}/plot-{slug}.png'); print(slug, im.size, 'scale', round(k, 1), 'px/m from', round(x0), round(y0))
TAN = math.tan(math.radians(30)); length = lambda q: sum(D(a, b) for a, b in zip(q, q[1:]))
def bends(q): # turns over 35 degrees, short side steps merged
    p = list(LineString(q).simplify(1.5).coords) if len(q) > 1 else q; n = 0
    for a, b, c in zip(p, p[1:], p[2:]): v = math.atan2(c[1]-b[1], c[0]-b[0])-math.atan2(b[1]-a[1], b[0]-a[0]); n += abs(math.atan2(math.sin(v), math.cos(v))) > .6
    return n
def entrances(near, p):
    o = []
    for i, t, q in near.nodes(zone(p, 130)):
        if t.get('railway') in ('subway_entrance', 'train_station_entrance'): o.append((i, t, q, (t.get('ref') or t.get('name', '').split('Exit')[-1]).strip()))
    return o
def check(near, P):
    owner = {} # an entrance belongs to the station with the nearest exit
    for s, p in P.items():
        for e in p['net']: owner.setdefault(s, []).append((e['x'], e['z']))
        owner[s] += [tuple(e['top']) for e in p['exits']]
    own = lambda q: min(owner, key=lambda s: min(D(q, a) for a in owner[s])); F = []; add = lambda s, k, w, **o: F.append(dict(station=s, kind=k, weight=round(w, 1), **o))
    for s, p in P.items():
        X = {e['code']: e for e in p['exits']}; E = [e for e in entrances(near, p) if own(e[2]) == s]; hall = unary_union(rooms(p)); z = zone(p, 100); W = near.ways(z); foot = [w for w in W if w[1].get('highway') in FOOT and len(w[3]) > 1]
        # 1 mapped passages and bridges that leave the model's rooms: pieces joined end to end, and joined to the station. Closed ways are outlines of floors, not walks
        L = [w for w in foot if w[2][0] != w[2][-1] and (low(w[1]) or w[1].get('indoor') or w[1]['highway'] == 'corridor' or w[1].get('bridge') or w[1]['highway'] == 'steps' and 'conveying' in w[1])]; at = collections.defaultdict(list); seen = set()
        for w in L:
            for n in w[2]: at[n].append(w)
        for w in L:
            if w[0] in seen: continue
            C, todo = [], [w]; seen.add(w[0])
            while todo:
                v = todo.pop(); C.append(v)
                for n in v[2]:
                    for u in at[n]:
                        if u[0] not in seen: seen.add(u[0]); todo.append(u)
            G = unary_union([LineString(v[3]) for v in C]); gap = min(G.distance(hall), min(G.distance(Point(e['top'])) for e in p['exits'])); rest = G.difference(hall.buffer(7)); out = rest.length
            if gap < 12 and out > 15: ends = [c for g in getattr(rest, 'geoms', [rest]) for c in (g.coords[0], g.coords[-1])]; under = sum(LineString(v[3]).difference(hall.buffer(7)).length for v in C if low(v[1])); bus = [n[1].get('name', '') for n in near.nodes(rest.buffer(40)) if n[1].get('highway') == 'bus_stop']; add(s, 'missing-way', under+.4*(out-under), out=round(out), under=round(under), gap=round(gap, 1), bus=len(set(bus)), ways=[(v[0], v[1]['highway'], v[1].get('level') or 'layer '+v[1].get('layer', '0'), round(LineString(v[3]).difference(hall.buffer(7)).length), v[3][0], v[3][-1]) for v in C if LineString(v[3]).difference(hall.buffer(7)).length > 6][:14])
        # 2 climbs at an exit against the mapped flights within reach of its door
        N = collections.defaultdict(list)
        for w in foot:
            for n in w[2]: N[n].append(w)
        for i, t, q, ref in E:
            e = X.get(ref)
            if not e: add(s, 'exit-not-in-model', 20 if ref else 5, ref=ref, node=i, at=q, name=t.get('name', ''), level=t.get('level'), nearest=min((round(D(q, x['top'])), x['id']) for x in p['exits'])); continue
            e = min((x for x in p['exits'] if x['code'] == ref), key=lambda x: D(x['top'], q))
            if D(q, e['top']) > 22: add(s, 'exit-off', D(q, e['top']), ref=ref, node=i, at=q, model=e['top'], level=t.get('level'), style=e['style'])
            reach, todo = {}, [(0, w) for w in N.get(i, [])]
            while todo: # ways within 45 m of the door along the net
                d, w = todo.pop(0)
                if w[0] in reach: continue
                reach[w[0]] = (d, w)
                for n in w[2]:
                    if d+length(w[3]) < 45 or w[1]['highway'] == 'steps' and d < 45: todo += [(d+length(w[3]), v) for v in N[n] if v[0] not in reach]
            st = [w for d, w in reach.values() if w[1]['highway'] == 'steps']; lo = [w for w in N.get(i, []) if low(w[1])]; open_ = [w for w in N.get(i, []) if not low(w[1]) and w[1]['highway'] != 'steps' and not w[1].get('bridge')]
            m = max([length(w[3])*TAN for w in st] or [0]); sc = [w[1].get('step_count') for w in st if w[1].get('step_count')]
            if lo and open_ and e['rise'] > 3 and not any(w in N.get(i, []) for w in st): add(s, 'level-way-out', 10+e['rise'], ref=ref, node=i, at=q, rise=e['rise'], low=[w[0] for w in lo], open=[w[0] for w in open_], steps=[(w[0], round(length(w[3])), w[1].get('conveying')) for w in st])
            elif st and e['style'] not in ('door',) and abs(e['rise']) > 2 and abs(m-abs(e['rise'])) > 4: add(s, 'climb-differs', abs(m-abs(e['rise'])), ref=ref, node=i, at=q, rise=e['rise'], mapped=round(m, 1), counted=sc, steps=[(w[0], round(length(w[3]), 1), w[1].get('conveying'), w[1].get('level')) for w in st])
            elif st and abs(e['rise']) <= 1 and m > 4 and e['style'] != 'door': add(s, 'no-climb-in-model', m, ref=ref, node=i, at=q, mapped=round(m, 1), steps=[(w[0], round(length(w[3]), 1), w[1].get('level')) for w in st])
        # 3 flights inside, by the levels they join, against the climbs of the model
        inside = unary_union([r for r in rooms(p, ('platform', 'concourse'))]).buffer(4); I = [(w, length(w[3])*TAN, lev(w[1])) for w in foot if w[1]['highway'] == 'steps' and w[1].get('conveying') and inside.contains(LineString(w[3]))]
        mod = sorted({(m['l0'], m['l1'], m['rise']) for m in p['moves'] if m['paid'] and m['kind'] == 'escalator'})
        if I: add(s, 'flights-inside', min([min(abs(h-abs(m[2])) for m in mod) for w, h, l in I] or [0]) if mod else 0, mapped=[(w[0], round(h, 1), w[1].get('level'), w[3][0], w[3][-1]) for w, h, l in I], model=mod)
        # 5 the passage of the model against the mapped line to the same exit
        for e in p['exits']:
            if e.get('path') and len(e['path']) > 2:
                l = next((l for l in p['levels'] if l['id'] == 'exit-'+e['id']), None); n = bends(e['path']); g = LineString(e['path']); M = [w for w in foot if low(w[1]) or w[1].get('bridge') or w[1].get('indoor')]; m = [w for w in M if LineString(w[3]).distance(Point(e['path'][-1])) < 15]
                if n >= 3: add(s, 'many-turns', n*3+(6 if m else 0), ref=e['id'], bends=n, length=round(g.length), straight=round(D(e['path'][0], e['path'][-1])), mapped=[w[0] for w in m][:8])
        # 7 shops below the ground beside the passages and halls, where the model has no mall
        B = unary_union([r for l in p['levels'] if l['y'] < -2 and l['kind'] != 'platform' for r in [Polygon(x) for x in l['rings']]]); M = unary_union(rooms(p, ('mall',))) if rooms(p, ('mall',)) else Point(0, 0)
        if not B.is_empty: 
            Q = [n for n in near.nodes(B.buffer(35)) if str(n[1].get('level', '')).startswith('-') and (n[1].get('shop') or n[1].get('amenity') in ('restaurant', 'cafe', 'fast_food', 'food_court', 'bank', 'pharmacy')) and Point(n[2]).distance(M) > 25]
            if Q: add(s, 'low-shops', len(Q), n=len(Q), at=[(n[1].get('name', '?')[:24], n[1]['level'], n[2], round(Point(n[2]).distance(B))) for n in Q][:12])
    json_ = sorted(F, key=lambda f: (f['kind'], -f['weight'])); open(OUT+'/found.jsonl', 'w').write('\n'.join(json.dumps(f) for f in json_)); print(collections.Counter(f['kind'] for f in F))
if __name__ == '__main__':
    a = sys.argv[2:]; os.makedirs(OUT, exist_ok=True)
    if a[:1] == ['plan']: subprocess.run(['node', '--input-type=module', '-e', JS, R, OUT+'/plans.json'], check=True); a = a[1:]
    P = json.load(open(OUT+'/plans.json')); near = Near(load())
    if a[:1] == ['check']: check(near, P)
    if a[:1] == ['ways']: [show(near, P[s], s) for s in a[1:]]
    if a[:1] == ['plot']: [plot(near, P[s], s) for s in a[1:]]
