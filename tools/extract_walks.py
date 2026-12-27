"""Everything OpenStreetMap knows about the ways inside and under the stations, and the bus stops near the exits, with the service numbers on their poles.
Run: .venv/bin/python -I tools/extract_walks.py    writes data/raw/walks.json { ways [{ id, t (tags), n (node ids), p [[x, z], ...] }], nodes [{ id, t, p }] } and data/raw/stops.json"""
import json, math, os
import osmium
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from geo import LA, LO, MX, MY; C = 100
xz = lambda n: [round((n.lon-LO)*MX, 2), round(-(n.lat-LA)*MY, 2)]
net = json.load(open(R+'/data/network.json'))['stations']; near = {(int(e['x']//C)+a, int(e['z']//C)+b) for s in net.values() for e in s['exits'] for a in range(-3, 4) for b in range(-3, 4)}
ok = lambda p: (int(p[0]//C), int(p[1]//C)) in near
low = lambda t: str(t.get('layer', '0'))[:1] == '-' or '-' in str(t.get('level', '0')) or t.get('tunnel') not in (None, 'no') or t.get('location') == 'underground'
class H(osmium.SimpleHandler):
    def __init__(s): super().__init__(); s.w = []; s.n = []; s.b = []
    def node(s, n):
        t = n.tags
        if not len(t): return
        k = t.get('highway') in ('elevator', 'bus_stop') or 'railway' in t or t.get('barrier') in ('turnstile', 'gate', 'entrance', 'wicket_gate', 'full-height_turnstile') or 'entrance' in t or 'indoor' in t or 'level' in t
        if k:
            p = xz(n.location)
            if ok(p): (s.b if t.get('highway') == 'bus_stop' else s.n).append(dict(id=n.id, t=dict(t), p=p))
    def way(s, w):
        t = w.tags; h = t.get('highway')
        if not (h in ('footway', 'steps', 'corridor', 'elevator', 'path', 'pedestrian') and (low(t) or 'level' in t or 'indoor' in t or 'conveying' in t or h in ('corridor', 'elevator', 'steps')) or 'indoor' in t or t.get('railway') in ('platform', 'subway_entrance') or t.get('public_transport') == 'station' or t.get('building') in ('train_station', 'subway_entrance') or low(t) and (h or 'building' in t or 'shop' in t)): return
        p = [xz(n) for n in w.nodes if n.location.valid()]
        if any(ok(q) for q in p): s.w.append(dict(id=w.id, t=dict(t), n=[n.ref for n in w.nodes], p=p))
    def area(s, a): # outlines made of several ways
        t = a.tags
        if a.from_way() or not (t.get('public_transport') == 'station' or t.get('railway') == 'station' or t.get('building') == 'train_station'): return
        for r in a.outer_rings():
            p = [xz(n) for n in r]
            if any(ok(q) for q in p): s.w.append(dict(id=a.orig_id(), t=dict(t), n=[n.ref for n in r], p=p))
h = H(); h.apply_file(R+'/data/raw/osm/msb.osm.pbf', locations=True, idx='flex_mem')
json.dump(dict(ways=h.w, nodes=h.n), open(R+'/data/raw/walks.json', 'w')); json.dump(h.b, open(R+'/data/raw/stops.json', 'w')); print(len(h.w), 'ways', len(h.n), 'nodes', len(h.b), 'bus stops')
