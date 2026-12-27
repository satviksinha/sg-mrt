# .venv/bin/python -I tools/doors_mapped.py plans.json [out.json]   which way the mapped stairs and escalators of an exit climb, against ours
# Reads data/raw/walks.json (tools/extract_walks.py) and a dump of our plans in map metres. Angles: 0 east, 90 south.
import json, math, os, sys, collections
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')+'/'; O = json.load(open(R+'data/raw/walks.json')); P = json.load(open(sys.argv[1]))
D = lambda a: (a+540)%360-180
def climb(w):  # the way up along this stair, or None
    t, p = w['t'], w['p']; inc = t.get('incline', ''); lv = t.get('level', '')
    a = math.degrees(math.atan2(p[-1][1]-p[0][1], p[-1][0]-p[0][0])); up = None
    if inc in ('up',) or inc.endswith('%') and not inc.startswith('-'): up = True
    elif inc == 'down' or inc.startswith('-') and len(inc) > 1: up = False
    if up is None: return None, a
    return D(a if up else a+180), a
E = [(P[s]['exits'][i], s) for s in P for i in range(len(P[s]['exits'])) if P[s]['exits'][i]['style'] in ('underground', 'lift', 'door') and P[s]['exits'][i].get('top') and P[s]['levels']]
F = {}
for w in O['ways']:
    if w['t'].get('highway') != 'steps' or len(w['p']) < 2: continue
    L = math.dist(w['p'][0], w['p'][-1])
    if L < 5: continue
    lay = w['t'].get('level', '')+w['t'].get('layer', '')
    if not ('-' in lay or w['t'].get('tunnel') or w['t'].get('conveying')): continue
    m = [(w['p'][0][i]+w['p'][-1][i])/2 for i in (0, 1)]
    e, s = min(E, key=lambda q: math.dist(q[0]['top'][:2], m)); d = math.dist(e['top'][:2], m)
    if d > 28: continue
    F.setdefault((s, e['id']), []).append((round(d), climb(w), round(L), w['t'].get('level') or w['t'].get('layer'), w['t'].get('conveying')))
out = {}
for (s, i), L in sorted(F.items()):
    e = next(q for q in P[s]['exits'] if q['id'] == i); y = D(math.degrees(e['yaw'])); U = [c[0] for _, c, *_ in L if c[0] is not None]; X = [c[1] for _, c, *_ in L]
    off = min((abs(D(u-y)) for u in U), default=None); ax = min(abs((x-y+90)%180-90) for x in X)
    out[f'{s}:{i}'] = {'ours': round(y), 'up': [round(u) for u in U], 'axis': [round(x) for x in X], 'off': off, 'n': len(L)}
    print(f"{s+':'+i:26} {e['style'][:6]:7} ours {y:5.0f}  up {[round(u) for u in U]}  axis {[round(x) for x in X]}", 'WRONG WAY' if off is not None and off > 50 else 'ACROSS' if off is None and ax > 50 else '', [(a, c, b, v) for a, _, c, b, v in L])
if len(sys.argv) > 2: json.dump(out, open(sys.argv[2], 'w'))
