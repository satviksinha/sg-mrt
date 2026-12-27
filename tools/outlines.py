"""The mapped underground outline of every station, passages included, for the route finder of the planner.
Run: .venv/bin/python -I tools/outlines.py    reads data/raw/walks.json (tools/extract_walks.py), writes js/station/outlines.js
An outline is a closed way tagged as a station, or the house of a hall under the ground. Mapped walks below the street count too, 6 m wide."""
import json, math, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); net = json.load(open(R+'/data/network.json'))['stations']; O = json.load(open(R+'/data/raw/walks.json'))
low = lambda t: str(t.get('layer', '0'))[:1] == '-' or '-' in str(t.get('level', '0')) or t.get('tunnel') not in (None, 'no') or t.get('location') == 'underground'
def inside(r, x, z):
    c = False
    for i in range(len(r)):
        a, b = r[i], r[i-1]
        if (a[1] > z) != (b[1] > z) and x < (b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]: c = not c
    return c
def far(p, r): return 0 if inside(r, *p) else min(math.hypot(a[0]+(b[0]-a[0])*f-p[0], a[1]+(b[1]-a[1])*f-p[1]) for a, b in zip(r, r[1:]+r[:1]) for f in [max(0, min(1, ((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/((b[0]-a[0])**2+(b[1]-a[1])**2 or 1)))])
def thin(P, e=.25): # leave out points that lie on the line of their neighbours
    P = [p for i, p in enumerate(P) if i == 0 or math.hypot(p[0]-P[i-1][0], p[1]-P[i-1][1]) > .3]; go = True
    while go and len(P) > 4:
        go = False
        for i in range(len(P)):
            a, b, c = P[i-1], P[i], P[(i+1) % len(P)]; L = math.hypot(c[0]-a[0], c[1]-a[1]) or 1
            if abs((c[0]-a[0])*(b[1]-a[1])-(c[1]-a[1])*(b[0]-a[0]))/L < e: P.pop(i); go = True; break
    return P
A = []; H = [] # H: mapped only as a building. Taken where the station has no outline of its own (HarbourFront; Dhoby Ghaut has both)
for w in O['ways']:
    t = w['t']; p = w['p']
    if t.get('highway') or len(p) < 5 or w['n'][0] != w['n'][-1]: continue
    if (t.get('public_transport') == 'station' or t.get('railway') == 'station') and t.get('amenity') != 'bus_station' and t.get('bus') != 'yes' and 'nterchange' not in t.get('name', '') and t.get('station') != 'monorail': A.append((t, thin(p[:-1])))
    elif t.get('building') == 'train_station' and t.get('underground') == 'yes': H.append((t, thin(p[:-1])))
W = [w for w in O['ways'] if w['t'].get('highway') in ('footway', 'corridor', 'path', 'pedestrian') and low(w['t']) and w['t'].get('bicycle') != 'designated']
out = {}
for s, v in net.items():
    if v.get('deck', 0) and v['deck'] > 2: continue
    c = [v['x'], v['z']]; E = [[e['x'], e['z']] for e in v['exits']]; r = [p for t, p in A if far(c, p) < 25 or v['name'].lower() in t.get('name', '').lower() and min(far(e, p) for e in E+[c]) < 30]
    if not r: r = [p for t, p in H if far(c, p) < 25]
    if not r: continue
    f = [w['p'] for w in W if any(far(q, a) < 2 for q in w['p'] for a in r)]
    out[s] = (r, f)
I = lambda q: '['+','.join(str(round(x)) if abs(x-round(x)) < .05 else f'{x:.1f}' for p in q for x in p)+']'
open(R+'/js/station/outlines.js', 'w').write('// Made by tools/outlines.py from OpenStreetMap (ODbL): the underground outline of a station, and mapped walks below the street. Page metres, x z x z ...\nexport const OUTLINES = {\n'+''.join(f"  '{s}': {{ rings: [{','.join(I(q) for q in r)}], walks: [{','.join(I(q) for q in f)}] }},\n" for s, (r, f) in out.items())+'};\n')
print(len(out), 'stations', os.path.getsize(R+'/js/station/outlines.js')//1000, 'kB'); print('none:', [s for s, v in net.items() if s not in out])
