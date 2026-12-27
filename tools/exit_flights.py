#!/usr/bin/env python3
"""Counts the escalators and stairs that OpenStreetMap maps at each underground exit and gives them in order across the flight.
   exit_flights.py plans.json [out.json]   (plans.json: world positions of the doors, from the planner)"""
import json, math, sys, collections
R = __import__('os').path.dirname(__import__('os').path.dirname(__import__('os').path.abspath(__file__)))+'/'
P = json.load(open(sys.argv[1])); W = json.load(open(R+'data/raw/walks.json'))['ways']; out = {}; tally = collections.Counter()
F = [w for w in W if w['t'].get('highway') == 'steps' and len(w['p']) > 1]
for slug, p in P.items():
    for e in p['exits']:
        if e.get('style') != 'underground' or not e.get('top'): continue
        x, z = e['top'][:2]; a = e['yaw']; h = (math.cos(a), math.sin(a)); got = []
        for w in F:
            A, B = w['p'][0], w['p'][-1]; L = math.hypot(B[0]-A[0], B[1]-A[1])
            if L < 6: continue
            d = ((B[0]-A[0])/L, (B[1]-A[1])/L)
            if abs(d[0]*h[0]+d[1]*h[1]) < .94: continue
            m = ((A[0]+B[0])/2-x, (A[1]+B[1])/2-z); along = m[0]*h[0]+m[1]*h[1]; across = -m[0]*h[1]+m[1]*h[0]
            if -L/2-9 < along < 5 and abs(across) < 9: got.append((round(across, 1), 'E' if w['t'].get('conveying') not in (None, 'no') else 'S', w['t'].get('conveying'), round(L)))
        if got: got.sort(); k = ''.join(g[1] for g in got); out[f"{slug}:{e['id']}"] = {'code': e.get('code'), 'set': k, 'flights': got, 'ours': e.get('set')}; tally[(e['line'] if 'line' in e else '', k)] += 1
if len(sys.argv) > 2: json.dump(out, open(sys.argv[2], 'w'), indent=0)
for k, v in out.items(): print(k, v['set'], v['ours'], v['flights'])
