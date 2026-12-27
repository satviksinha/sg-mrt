"""data/locality/<slug>.json: the streets, buildings, parks and water round each station, for the locality map on its walls.
  .venv/bin/python tools/build_locality.py [slug ...]        source: OpenStreetMap (data/raw/osm/world.pkl), positions: data/network.json
All numbers are whole metres from c (model x east, z south). r: [width class 0-4, name, [x,z,x,z...]]  g/w/b: parks, water, buildings as rings, b with a name when it is a landmark"""
import os,sys,json,pickle,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from ground import X
from shapely.geometry import Polygon,LineString,box
from shapely.ops import linemerge
from shapely.strtree import STRtree
from shapely import make_valid
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data'); O=f'{D}/locality'; os.makedirs(O,exist_ok=True)
w=pickle.load(open(f'{D}/raw/osm/world.pkl','rb')); net=json.load(open(f'{D}/network.json'))
CL={'motorway':4,'trunk':4,'motorway_link':2,'trunk_link':2,'primary':3,'primary_link':2,'secondary':3,'secondary_link':1,'tertiary':2,'tertiary_link':1,'residential':1,'unclassified':1,'living_street':1,'service':0,'pedestrian':0}
R=[]
for i,t,c in w['roads']:
    k=CL.get(t.get('highway'));
    if k is None or len(c)<2 or t.get('tunnel')=='yes': continue
    if k==0 and t.get('highway')=='service' and not t.get('name'): continue
    R.append((k,t.get('name:en') or t.get('name') or '',LineString([X(p) for p in c])))
def polys(g): return [g] if g.geom_type=='Polygon' else [p for q in getattr(g,'geoms',[]) for p in polys(q)]
def rings(L):
    out=[]
    for i,t,ps in L:
        for o,hs in ps:
            if len(o)>3:
                p=Polygon([X(c) for c in o])
                for q in polys(p if p.is_valid else make_valid(p)): out.append((t,q))
    return out
A=[]
for t,p in rings(w['areas']):
    k='w' if t.get('natural')=='water' or t.get('landuse')=='reservoir' or t.get('waterway')=='riverbank' else 'g' if t.get('leisure') in('park','golf_course','nature_reserve','garden') or t.get('natural')=='wood' or t.get('landuse') in('forest','recreation_ground','grass','cemetery') else None
    if k: A.append((k,t.get('name:en') or t.get('name') or '',p))
B=[(t,p) for t,p in rings(w['bld']) if p.area>120]
tR,tA,tB=STRtree([r[2] for r in R]),STRtree([a[2] for a in A]),STRtree([b[1] for b in B]); H=460
def nm(t):
    n=t.get('name:en') or t.get('name') or ''
    if t.get('building') in('residential','apartments') and not n: n=('Blk '+t['addr:housenumber']) if t.get('addr:housenumber') else ''
    return n
tot=0
for s,v in net['stations'].items():
    if len(sys.argv)>1 and s not in sys.argv[1:]: continue
    P=[(e['x'],e['z']) for e in v['exits']] or [(v['x'],v['z'])]; cx=round((min(p[0] for p in P)+max(p[0] for p in P))/2); cz=round((min(p[1] for p in P)+max(p[1] for p in P))/2); bx=box(cx-H,cz-H,cx+H,cz+H)
    f=lambda c:[round(q) for p in c for q in(p[0]-cx,p[1]-cz)]
    byn={}
    for i in tR.query(bx):
        k,n,l=R[i]; g=l.intersection(bx)
        for q in getattr(g,'geoms',[g]):
            if q.geom_type=='LineString' and q.length>4: byn.setdefault((k,n),[]).append(q)
    r=[]
    for (k,n),L in byn.items():
        m=linemerge(L) if len(L)>1 else L[0]
        for q in getattr(m,'geoms',[m]): r.append([k,n,f(q.simplify(1.2).coords)])
    r.sort(key=lambda a:a[0]); o=dict(c=[cx,cz],h=H,r=r,g=[],w=[],b=[])
    for i in tA.query(bx):
        k,n,p=A[i]
        for q in polys(p.buffer(0).intersection(bx)):
            if q.area>150: o[k].append([n,f(q.simplify(2).exterior.coords[:-1])])
    for i in tB.query(bx):
        t,p=B[i]
        for q in polys(p.buffer(0).intersection(bx)):
            if q.area>120: o['b'].append([nm(t),f(q.simplify(1.5).exterior.coords[:-1])])
    j=json.dumps(o,separators=(',',':'),ensure_ascii=False); tot+=len(j); open(f'{O}/{s}.json','w').write(j)
print('files',len(os.listdir(O)),'MB',round(tot/1e6,2))
