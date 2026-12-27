"""Where OpenStreetMap has the door of every exit: the entrance node with the letter of the exit, the entrance house round it, the paths and stairs that end there.
Run: .venv/bin/python -I tools/mapped_doors.py    writes data/raw/doors.json (used by tools/apply_places.mjs, not by the page)
One entry per exit id: { node [x, z], d (metres from the LTA point), house [[x, z], ...] | null, on (metres from the node to the wall), out (degrees of the way out through the wall
nearest to the node, 0 east 90 south), paths [degrees], stairs [degrees] (ways that leave the node: on the ground, and down into the station),
near { path | stair | bridge: [metres, degrees] } the closest way of each kind }"""
import json, math, pickle, os
import osmium
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from geo import LA, LO, MX, MY; xz = lambda lon, lat: (round((lon-LO)*MX, 2), round(-(lat-LA)*MY, 2))
nodes = []
class H(osmium.SimpleHandler):
    def node(self, n):
        if n.tags.get('railway') in ('subway_entrance', 'train_station_entrance'): nodes.append((*xz(n.location.lon, n.location.lat), dict(n.tags)))
C = R+'/data/raw/doors-nodes.json'
if os.path.exists(C): nodes = json.load(open(C))
else: H().apply_file(R+'/data/raw/osm/msb.osm.pbf'); json.dump(nodes, open(C, 'w'))
net = json.load(open(R+'/data/network.json'))['stations']; d = pickle.load(open(R+'/data/raw/osm/street.pkl', 'rb'))
cell = lambda x, z: (int(x//100), int(z//100)); near = {(i+a, j+b) for s in net.values() for e in s['exits'] for i, j in [cell(e['x'], e['z'])] for a in (-1, 0, 1) for b in (-1, 0, 1)}
def inside(r, x, z):
    c = False
    for i in range(len(r)):
        a, b = r[i], r[i-1]
        if (a[1] > z) != (b[1] > z) and x < (b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]: c = not c
    return c
def edge(r, x, z):
    best = (1e9, 0); A = sum(r[i-1][0]*r[i][1]-r[i][0]*r[i-1][1] for i in range(len(r)))
    for i in range(len(r)):
        a, b = r[i-1], r[i]; dx, dz = b[0]-a[0], b[1]-a[1]; L = math.hypot(dx, dz)
        if L < .5: continue
        f = max(0, min(1, ((x-a[0])*dx+(z-a[1])*dz)/L/L)); q = math.hypot(a[0]+dx*f-x, a[1]+dz*f-z)
        if q < best[0]-.05: best = (q, math.degrees(math.atan2(-dx, dz) if A > 0 else math.atan2(dx, -dz)))
    return best
house, ways = [], []
def put(t, r):
    b = t.get('building') or t.get('building:part')
    if (b in ('train_station', 'transportation', 'subway_entrance', 'roof', 'yes', 'entrance') and (b in ('train_station', 'transportation', 'subway_entrance') or 'MRT' in t.get('name', '') or 'Exit' in t.get('name', ''))) and not str(t.get('layer', '0')).startswith('-') and any(cell(*p) in near for p in r): house.append((t, r))
for w in d['ways']:
    t = w[1]; c = w[3]
    if len(c) > 3 and tuple(c[0]) == tuple(c[-1]) and (t.get('building') or t.get('building:part')): put(t, [xz(*p) for p in c[:-1]])
    if t.get('highway') in ('footway', 'steps', 'path', 'pedestrian', 'cycleway', 'corridor', 'elevator'):
        p = [xz(*q) for q in c]
        if any(cell(*q) in near for q in p): ways.append((t, p))
for t, polys in d['areas']:
    if t.get('building') or t.get('building:part'):
        for o, _ in polys: put(t, [xz(*p) for p in o][:-1])
area = lambda r: abs(sum(r[i-1][0]*r[i][1]-r[i][0]*r[i-1][1] for i in range(len(r))))/2
out = {}
for s, st in net.items():
    n = {}
    for e in st['exits']:
        n[e['code']] = n.get(e['code'], 0)+1; i = e['code']+(f"-{n[e['code']]}" if n[e['code']] > 1 else '')
        L = sorted((math.hypot(q[0]-e['x'], q[1]-e['z']), k) for k, q in enumerate(nodes) if (q[2].get('ref') or '').replace('Exit', '').strip() == e['code'])
        if not L or L[0][0] > 90: continue
        D, k = L[0]; x, z, t = nodes[k]; hs = sorted((area(r), r) for _, r in house if inside(r, x, z) or edge(r, x, z)[0] < 2.5); h = hs[0][1] if hs else None; g = edge(h, x, z) if h else None; P, T = [], []; B = {}
        for wt, p in ways:
            hid = wt.get('tunnel') not in (None, 'no') or str(wt.get('layer', '0')).startswith('-') or str(wt.get('level', '0')).startswith('-') or wt.get('indoor') not in (None, 'no') or wt['highway'] in ('elevator', 'corridor'); kind = 'stair' if wt['highway'] == 'steps' or hid else 'path'
            if kind == 'path' and wt.get('bridge') not in (None, 'no'): kind = 'bridge'
            for a, b in zip(p, p[1:]): # the nearest point of each kind of way
                dx, dz = b[0]-a[0], b[1]-a[1]; f = max(0, min(1, ((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz or 1))); u, v = a[0]+dx*f-x, a[1]+dz*f-z; m = math.hypot(u, v)
                if m < 14 and m < B.get(kind, (99,))[0]: B[kind] = (round(m, 1), round(math.degrees(math.atan2(v, u))))
            for j, q in enumerate(p):
                if math.hypot(q[0]-x, q[1]-z) > .6: continue
                down = wt['highway'] in ('steps', 'elevator') or wt.get('tunnel') not in (None, 'no') or str(wt.get('layer', '0')).startswith('-') or str(wt.get('level', '0')).startswith('-') or wt.get('indoor') not in (None, 'no') or wt['highway'] == 'corridor'
                for m in (j-1, j+1):
                    if 0 <= m < len(p) and math.hypot(p[m][0]-x, p[m][1]-z) > .5: (T if down else P).append(round(math.degrees(math.atan2(p[m][1]-z, p[m][0]-x))))
                break
        out.setdefault(s, {})[i] = {'node': [x, z], 'd': round(D, 1), 'house': h, 'area': round(area(h)) if h else None, 'in': bool(h and inside(h, x, z)), 'on': round(g[0], 1) if g else None, 'out': round(g[1]) if g else None, 'paths': sorted(set(P)), 'stairs': sorted(set(T)), 'near': B, 'tags': {a: b for a, b in t.items() if a in ('level', 'wheelchair', 'name', 'entrance', 'layer')}}
json.dump(out, open(R+'/data/raw/doors.json', 'w')); v = [q for s in out.values() for q in s.values()]; print(len(v), 'exits with a mapped door;', sum(q['house'] is not None for q in v), 'with a house;', sum(bool(q['paths']) for q in v), 'with a path;', sum(bool(q['stairs']) for q in v), 'with stairs or tunnel')
