"""Named buildings and malls round every exit, from the OpenStreetMap extract: the names the exit audit uses, with their outlines in the page's metres.
Run: .venv/bin/python -I tools/named_buildings.py    writes data/raw/named.json (used by tools/apply_audit.mjs, not by the page)"""
import json, math, pickle, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from geo import LA, LO, MX, MY
d = pickle.load(open(R+'/data/raw/osm/street.pkl', 'rb')); net = json.load(open(R+'/data/network.json')); xz = lambda c: [round((c[0]-LO)*MX, 2), round(-(c[1]-LA)*MY, 2)]
E = [(e['x'], e['z']) for s in net['stations'].values() for e in s['exits']]; cells = {(int(x//120)+i, int(z//120)+j) for x, z in E for i in (-1, 0, 1) for j in (-1, 0, 1)}
ok = lambda t: t.get('name') and (t.get('building') or t.get('building:part') or t.get('shop') in ('mall', 'department_store') or t.get('amenity') == 'bus_station' or t.get('public_transport') == 'station'); L = []
def put(t, ring):
    if len(ring) < 4: return
    if any((int(x//120), int(z//120)) in cells for x, z in ring): L.append({'name': t['name'], 'kind': t.get('building') or t.get('shop') or t.get('amenity'), 'levels': t.get('building:levels'), 'ring': ring[:-1] if ring[0] == ring[-1] else ring})
for w in d['ways']:
    if ok(w[1]) and w[3][0] == w[3][-1]: put(w[1], [xz(c) for c in w[3]])
for t, polys in d['areas']:
    if ok(t):
        for o, _ in polys: put(t, [xz(c) for c in o])
seen, out = set(), []
for q in L:
    k = (q['name'], tuple(q['ring'][0]), len(q['ring']))
    if k not in seen: seen.add(k); out.append(q)
json.dump(out, open(R+'/data/raw/named.json', 'w')); print(len(out), 'buildings')
