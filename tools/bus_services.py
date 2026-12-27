"""The bus services at each stop near a station exit, as OpenStreetMap has them (tag route_ref of the stop). Nothing is added.
Run: .venv/bin/python -I tools/bus_services.py    reads data/raw/stops.json (tools/extract_walks.py), writes js/world/services.js"""
import json, os, re
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); S = json.load(open(R+'/data/raw/stops.json')); O = {}; none = 0
key = lambda s: (int(re.match(r'\d+', s).group()) if s[0].isdigit() else 9999, s)
for b in S:
    t = b['t']; c = t.get('ref', ''); r = sorted({q.strip() for q in re.split('[;,]', t.get('route_ref', '')) if re.fullmatch(r'[A-Z]{0,3}\d{0,3}[A-Za-z]{0,2}', q.strip()) and q.strip()}, key=key)
    if re.fullmatch(r'\d{5}', c) and r: O[c] = ' '.join(r)
    elif c: none += 1
open(R+'/js/world/services.js', 'w').write('// Made by tools/bus_services.py from OpenStreetMap (ODbL): stop code -> services that call there\nexport const SERVICES = {\n'+''.join(f"  '{c}': '{O[c]}',\n" for c in sorted(O))+'};\n')
print(len(O), 'stops with services,', none, 'with a code and no services,', os.path.getsize(R+'/js/world/services.js')//1000, 'kB')
