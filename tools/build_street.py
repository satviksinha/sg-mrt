"""Street level round every station exit, from the OpenStreetMap extract (tools/extract_street.py first).
  data/street/s_<i>_<j>.json.gz, one per square kilometre that has an exit near by. Format: docs/notes/world.md, "Street level".
Mapped: roads, lanes, paths, crossings, plazas, car parks, bus stops, block numbers, covered ways, trees, fences.
Worked out here: a pavement beside a road where the map has none (flag 1), width of paths without a width tag."""
import pickle,json,gzip,math,os,re,collections as C
import numpy as np
from shapely.geometry import LineString,Polygon,Point,box,MultiPolygon
from shapely.ops import linemerge
from shapely.strtree import STRtree
from shapely.validation import make_valid
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data'); O=f'{R}/street'; os.makedirs(O,exist_ok=True)
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from geo import LA, LO, MX, MY; CELL=125; REACH=165
X=lambda q:((q[0]-LO)*MX,-(q[1]-LA)*MY)
net=json.load(open(f'{R}/network.json')); d=pickle.load(open(f'{R}/raw/osm/street.pkl','rb'))
EX=[(e['x'],e['z']) for s in net['stations'].values() for e in s['exits']]
cells=set()
for x,z in EX:
    for i in range(int((x-REACH)//CELL),int((x+REACH)//CELL)+1):
        for j in range(int((z-REACH)//CELL),int((z+REACH)//CELL)+1):
            if math.hypot(max(i*CELL-x,0,x-(i+1)*CELL),max(j*CELL-z,0,z-(j+1)*CELL))<REACH: cells.add((i,j))
print('cells',len(cells)); tiles=C.defaultdict(lambda:dict(cells=[],R=[],F=[],X=[],A=[],S=[],B=[],T=[],L=[],K=[],J=[]))
for i,j in sorted(cells): tiles[(i//8,j//8)]['cells'].append([i%8,j%8])
def where(b,m=14): # squares a thing with these bounds must be written to: those with a wanted cell near it
    s=set()
    for i in range(int((b[0]-m)//CELL),int((b[2]+m)//CELL)+1):
        for j in range(int((b[1]-m)//CELL),int((b[3]+m)//CELL)+1):
            if (i,j) in cells: s.add((i//8,j//8))
    return s
near=lambda b:bool(where(b))
def num(s):
    m=re.match(r'\s*(\d+(\.\d+)?)',s or ''); return float(m.group(1)) if m else None
def layer(t):
    v=(t.get('level') or '0').split(';')
    if t.get('layer') is None and t.get('highway') and '0' not in v and 'highway' in t and t['highway']=='service': return -1 # aisles inside a building, on another floor
    l=num((t.get('layer') or '0').replace('-','')) or 0; l=-l if (t.get('layer') or '').startswith('-') else l
    if t.get('bridge') not in(None,'no','boardwalk'): return max(1,l)
    if t.get('tunnel') in('yes','covered','culvert') : return min(-1,l) if t.get('tunnel')=='yes' else l
    return l if t.get('covered')!='yes' or abs(l)<1 else l
SH=dict(AVENUE='Ave',STREET='St',ROAD='Rd',BUKIT='Bt',NORTH='Nth',SOUTH='Sth',CENTRAL='Ctrl',CRESCENT='Cres',DRIVE='Dr',LORONG='Lor',JALAN='Jln',UPPER='Upp',CLOSE='Cl',TANJONG='Tg',PLACE='Pl',TERRACE='Ter',GARDENS='Gdns',KAMPONG='Kg',BOULEVARD='Blvd')
sign=lambda s:' '.join(SH.get(q.upper(),q) for q in s.split())
# ---------- roads: the same widths as tools/build_island.py
RC=dict(motorway=0,trunk=1,primary=2,secondary=3,tertiary=4,residential=5,unclassified=5,living_street=5,busway=4); WD=[3.7,3.6,3.5,3.4,3.3,3.2]; NL=[3,3,2,2,1,2]; SW=dict(driveway=4.2,parking_aisle=5.6,alley=4,emergency_access=4)
ways=[];deg=C.defaultdict(list)
for i,t,n,c in d['ways']:
    h=t.get('highway')
    if not h or (t.get('opening_date') or '')>'2026-12-24': continue
    l=h.endswith('_link'); b=h.replace('_link','')
    if b not in RC and b!='service': continue
    one=t.get('oneway') in('yes','1','-1') or t.get('junction')=='roundabout' or b=='motorway'
    if t.get('oneway')=='-1': n=n[::-1]; c=c[::-1]
    if b=='service': k=6; L=0; w=num(t.get('width')) or SW.get(t.get('service'),5.2); w=min(9,max(3,w))
    else:
        k=RC[b]; L=num(t.get('lanes')) or (1 if l else NL[k])*(1 if one or k==5 else 2); L=int(L); w=round((L*WD[k]+(1.5 if k<2 else .6))*4)/4
    ly=layer(t); ways.append(dict(k=k,w=w,L=L,one=one,link=l,ly=ly,name=t.get('name','') if k<6 else '',n=n,p=[X(q) for q in c],park=t.get('service') in('parking_aisle',),t=t))
    for a,q in enumerate(n): deg[q].append((len(ways)-1,a))
# cut at every node where roads meet, so each piece is one edge between two meeting places
meet={}
for q,L in deg.items():
    e=0; big=0
    for w,a in L:
        m=1 if a in(0,len(ways[w]['n'])-1) else 2; e+=m; big+=m if ways[w]['k']<6 else 0
    meet[q]=(e,big)
edges=[]
for wi,w in enumerate(ways):
    s=0
    for a in range(1,len(w['n'])):
        if a==len(w['n'])-1 or meet[w['n'][a]][0]>2:
            if a>s: edges.append(dict(w,n0=w['n'][s],n1=w['n'][a],p=w['p'][s:a+1]))
            s=a
# joined again where only two pieces of the same road meet
key=lambda e:(e['k'],e['w'],e['L'],e['one'],e['link'],e['ly'],e['name'],e['park']); at=C.defaultdict(list)
for i,e in enumerate(edges): at[e['n0']].append(i); at[e['n1']].append(i)
dead=set()
for q in list(at): # the list is read here, not before: an earlier join may have changed it, and a road joined to a piece that is gone would be lost
    L=at[q]
    if meet[q][0]!=2 or len(L)!=2 or L[0]==L[1]: continue
    a,b=[edges[i] for i in L]
    if key(a)!=key(b): continue
    if a['n1']==q and b['n0']==q: pass
    elif b['n1']==q and a['n0']==q: a,b=b,a; L=L[::-1]
    elif a['one']: continue
    elif a['n1']==q: b.update(p=b['p'][::-1],n0=b['n1'],n1=b['n0'])
    else: a.update(p=a['p'][::-1],n0=a['n1'],n1=a['n0'])
    if a['n1']!=q or b['n0']!=q: continue
    a['p']=a['p']+b['p'][1:]; a['n1']=b['n1']; dead.add(L[1])
    at[b['n1']]=[L[0] if i==L[1] else i for i in at[b['n1']]]
edges=[e for i,e in enumerate(edges) if i not in dead and len(e['p'])>1]
ids={}; nid=lambda q:ids.setdefault(q,len(ids))
sig={i for i,_,_,t in d['nodes'] if t.get('highway')=='traffic_signals' or t.get('crossing')=='traffic_signals'}
names={}
E=[]
for e in edges:
    l=LineString(e['p'])
    if l.length<1: continue
    e['g']=l.simplify(.15); E.append(e)
print('road pieces',len(E))
flat=[e for e in E if e['ly']==0]; rt=STRtree([e['g'] for e in flat])
# ---------- paths
paths=[];cross=[]
PW=dict(steps=2.2,cycleway=2.2,pedestrian=5,path=1.6,footway=2.1)
SF=dict(paving_stones=1,sett=1,tiles=2,wood=3,dirt=4,ground=4,gravel=4,grass=4,fine_gravel=4,compacted=4,unpaved=4)
nodeof={i:t for i,_,_,t in d['nodes']}
for i,t,n,c in d['ways']:
    h=t.get('highway')
    if h not in PW: continue
    lev=(t.get('level') or '0').split(';')[0].split(',')[0]
    if layer(t)!=0 or t.get('indoor')=='yes' or lev not in('0','0.0','') or t.get('area')=='yes' or t.get('tunnel')=='yes': continue
    p=[X(q) for q in c]
    if len(p)<2 or LineString(p).length<.5: continue
    w=num(t.get('width')); est=w is None; w=PW[h] if est else min(12,max(.9,w))
    if est and t.get('footway')=='sidewalk': w=2.2
    if est and t.get('bicycle') in('yes','designated') and h=='footway': w=2.6
    f=t.get('footway'); 
    if f=='crossing': cross.append((t,n,p)); continue
    paths.append(dict(p=LineString(p).simplify(.12),w=w,cov=t.get('covered') in('yes',) or t.get('tunnel')=='covered',k=dict(steps=2,cycleway=1).get(h,0),s=SF.get(t.get('surface'),0),inv=0,n=n))
print('paths',len(paths),'crossing ways',len(cross))
pt=STRtree([q['p'] for q in paths])
# ---------- buildings: only to know what stands where
bl=[];num_=[]
shops=[X((x,y)) for _,x,y,t in d['nodes'] if 'shop' in t or t.get('amenity') in('restaurant','cafe','fast_food','food_court','bank','pharmacy','clinic')]
sp=STRtree([Point(q) for q in shops])
areas=[];shopb=[]
from hdb import ab,check; GONE={q[:2] for q in check(pickle.load(open(f'{R}/raw/osm/world.pkl','rb'))['bld'])[1]} # flats that are not built yet
def poly(o,hs):
    p=Polygon([X(q) for q in o],[[X(q) for q in h] for h in hs if len(h)>3])
    if not p.is_valid: p=make_valid(p)
    return [g for g in (p.geoms if hasattr(p,'geoms') else [p]) if g.geom_type=='Polygon' and g.area>1]
AK=['plaza','parking','grass','concrete','play','pitch','garden','busbay','mud','court']
def akind(t):
    a=t.get('amenity');l=t.get('leisure');u=t.get('landuse')
    if (t.get('level') or '0').split(';')[0] not in('0',''): return None
    if layer(t)!=0: return None
    if t.get('highway')in('pedestrian','footway') or t.get('place')=='square' or a=='marketplace': return 0
    if a=='parking': return 1 if t.get('parking','surface') in('surface','street_side','lane') else None
    if u in('grass','village_green') or t.get('natural')=='grassland': return 2
    if u=='industrial': return 3
    if l in('playground','fitness_station'): return 4
    if l=='pitch': return 5
    if l=='garden' or t.get('natural')=='scrub': return 6
    if a=='bus_station': return 7
    if u=='construction': return 8
    if u=='retail': return 9
    return None
for t,o in d['areas']:
    if 'building' in t:
        if t['building']=='no' or t.get('location')=='underground' or (ab(t.get('addr:street')),(t.get('addr:housenumber') or '').upper()) in GONE: continue
        for r,hs in o:
            for g in poly(r,hs):
                if t['building'] not in('roof','canopy','carport'): bl.append(g)
                if t['building'] in('yes','retail','commercial','office','hotel','civic','public','supermarket','mall','library','cinema') and t.get('residential')!='HDB' and g.area>250: shopb.append(g)
                hn=t.get('addr:housenumber'); n=len([1 for q in sp.query(g.buffer(1.5)) if g.buffer(1.5).contains(Point(shops[q]))])
                if hn or n: c=g.representative_point(); num_.append((c.x,c.y,(hn or '').upper().replace('BLK','').split(';')[0].strip()[:6],n))
        continue
    k=akind(t)
    if k is None: continue
    for r,hs in o:
        for g in poly(r,hs):
            if near(g.bounds): areas.append((k,g.simplify(.15)))
bt=STRtree(bl); print('buildings',len(bl),'areas',C.Counter(AK[k] for k,_ in areas))
# the open ground between shops and offices that stand close together is paved, as in every town centre (worked out, not mapped)
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
from shapely.ops import unary_union
sbt=STRtree(shopb); green=[g for k,g in areas if k in(2,6)]; gt=STRtree(green); Q=5; M=60; n=(1000+2*M)//Q; yy,xx=np.mgrid[-9:10,-9:10]; disc=(xx*xx+yy*yy<=81).astype(float); disc/=disc.sum(); made=0
for (i,j),t in sorted(tiles.items()):
    if not t['cells']: continue
    x0,z0=i*1000-M,j*1000-M; im=Image.new('L',(n,n)); dr=ImageDraw.Draw(im)
    for q in sbt.query(box(x0,z0,x0+n*Q,z0+n*Q)): dr.polygon([((a-x0)/Q,(b-z0)/Q) for a,b in shopb[q].exterior.coords],fill=1)
    a=ndi.convolve(np.asarray(im,float),disc,mode='constant')>.42; a[:M//Q]=a[-(M//Q):]=False; a[:,:M//Q]=a[:,-(M//Q):]=False; lab,m=ndi.label(a)
    for q in range(1,m+1):
        ys,xs=np.nonzero(lab==q)
        if len(ys)<40: continue
        rows=[box(x0+xs[ys==y][0]*Q,z0+y*Q,x0+xs[ys==y][-1]*Q+Q,z0+y*Q+Q) if np.all(np.diff(xs[ys==y])==1) else unary_union([box(x0+x*Q,z0+y*Q,x0+x*Q+Q,z0+y*Q+Q) for x in xs[ys==y]]) for y in np.unique(ys)]
        g=unary_union(rows).buffer(7).buffer(-7).simplify(2.5)
        for h in (g.geoms if hasattr(g,'geoms') else [g]):
            for u in gt.query(h): h=h.difference(green[u])
            for h2 in (h.geoms if hasattr(h,'geoms') else [h]):
                if h2.geom_type=='Polygon' and h2.area>200: areas.append((9,h2)); made+=h2.area
print('paved between shops, ha',round(made/1e4))
plz=[g for k,g in areas if k==0]; pz=STRtree(plz)
# ---------- pavements beside roads that have none on the map
inv=0
def free(p):
    q=Point(p)
    if any(bl[i].distance(q)<1.2 for i in bt.query(q.buffer(1.3))): return False
    if any(flat[i]['g'].distance(q)<flat[i]['w']/2+.7 for i in rt.query(q.buffer(14))): return False
    return True
def covered(p,dx,dz,r):
    q=Point(p)
    for i in pt.query(q.buffer(r)):
        g=paths[i]['p']
        if g.distance(q)>r: continue
        a=g.project(q); u=g.interpolate(max(0,a-2)); v=g.interpolate(min(g.length,a+2)); lx,lz=v.x-u.x,v.y-u.y; l=math.hypot(lx,lz)
        if l and abs(lx*dx+lz*dz)/l>.8: return True
    return any(plz[i].contains(q) for i in pz.query(q))
new=[]
for e in flat:
    if e['k'] in(0,6) or e['link'] or not near(e['g'].bounds): continue
    g=e['g']; gap={1:2.4,2:2.2,3:2.0,4:1.8,5:1.0}[e['k']]; w=2.2 if e['k']<5 else 1.6; off=e['w']/2+gap+w/2; n=max(1,int(g.length//4))
    for s in((-1,1) if not e['one'] else (-1,1)):
        run=[]
        def end():
            if len(run)>=4: new.append(dict(p=LineString(run).simplify(.15),w=w,cov=False,k=0,s=0,inv=1,n=[]))
        for a in range(n+1):
            u=g.length*a/n; q=g.interpolate(u); b=g.interpolate(max(0,u-1)); f=g.interpolate(min(g.length,u+1)); dx,dz=f.x-b.x,f.y-b.y; l=math.hypot(dx,dz) or 1; dx/=l; dz/=l; P=(q.x-dz*off*s,q.y+dx*off*s)
            if free(P) and not covered(P,dx,dz,5.5): run.append(P)
            else: end(); run=[]
        end()
print('pavements added',len(new),'km',round(sum(q['p'].length for q in new)/1e3)); paths+=new; pt=STRtree([q['p'] for q in paths])
# every exit joined to the nearest path or plaza
for x,z in EX:
    q=Point(x,z); best=None
    for i in pt.query(q.buffer(60)):
        a=paths[i]['p']; m=a.distance(q)
        if best is None or m<best[0]: best=(m,a)
    if best and 2.5<best[0]<60: c=best[1].interpolate(best[1].project(q)); paths.append(dict(p=LineString([(x,z),(c.x,c.y)]),w=3,cov=False,k=0,s=0,inv=1,n=[]))
# ---------- crossings: where a path meets a road at a marked point
where_=C.defaultdict(list)
for t,n,p in cross:
    for a,q in enumerate(n): where_[q].append((t,p[max(0,a-1)],p[min(len(p)-1,a+1)]))
for q in paths:
    pass
seen=set(); XK=C.Counter()
def ckind(t):
    c=t.get('crossing',''); m=t.get('crossing:markings','')
    if c in('traffic_signals','pedestrian_signals') or t.get('crossing:signals')=='yes': return 1
    if c=='zebra' or m=='zebra' or t.get('crossing_ref')=='zebra': return 0
    if c in('marked','uncontrolled') and m not in('no',): return 0
    if c in('unmarked','informal') or m=='no': return 3
    return 3
fp=C.defaultdict(list)
for i,t,n,c in d['ways']:
    if t.get('highway') in PW:
        for a,q in enumerate(n):
            if q in deg: fp[q].append((X(c[max(0,a-1)]),X(c[min(len(n)-1,a+1)])))
xy={}
for i,x,y,t in d['nodes']: xy[i]=X((x,y))
crossings=[]
for q,L in deg.items():
    tn=nodeof.get(q,{}); W=where_.get(q,[]); 
    if not W and tn.get('highway')!='crossing' and 'crossing' not in tn: continue
    k=min([ckind(t) for t,_,_ in W]+[ckind(tn)])
    if q in sig and tn.get('highway')=='crossing': k=1
    if k==3: continue
    r=[ways[w] for w,_ in L if ways[w]['ly']==0]
    if not r: continue
    w=max(r,key=lambda w:w['w']); a=[a for i,a in L if ways[i] is w][0]; p=w['p']; b,f=p[max(0,a-1)],p[min(len(p)-1,a+1)]; dx,dz=f[0]-b[0],f[1]-b[1]; l=math.hypot(dx,dz)
    if not l: continue
    nx,nz=-dz/l,dx/l; c=p[a]; D=(W[0][1:] if W else (fp[q][0] if fp.get(q) else None))
    if D:
        ux,uz=D[1][0]-D[0][0],D[1][1]-D[0][1]; m=math.hypot(ux,uz)
        if m and abs(ux*nx+uz*nz)/m>.75: s=1 if ux*nx+uz*nz>0 else -1; nx,nz=ux/m*s,uz/m*s
    XK[k]+=1; crossings.append((k,c[0],c[1],nx,nz,w['w']/2/max(.75,abs(nx*-dz/l+nz*dx/l)),w['k']))
print('crossings zebra, signal',XK[0],XK[1])
# ---------- writing: whole decimetres from the middle of the square
def put(b,k,f):
    for s in where(b): tiles[s][k].append(f(s))
rel=lambda pts,s:[int(round(v)) for p in pts for v in((p[0]-s[0]*1000-500)*10,(p[1]-s[1]*1000-500)*10)]
NM={}
for e in E:
    if e['ly']<0: continue
    fl=(1 if e['one'] else 0)|(2 if e['link'] else 0)|(4 if e['park'] else 0)|(8 if meet[e['n0']][1]>2 else 0)|(16 if meet[e['n1']][1]>2 else 0)
    put(e['g'].buffer(e['w']/2).bounds,'R',lambda s:[e['k'],int(e['w']*4),e['L'],fl,int(e['ly']),nid(e['n0']),nid(e['n1']),sign(e['name']),rel(e['g'].coords,s)])
for q in paths: put(q['p'].bounds,'F',lambda s:[q['k'],int(round(q['w']*10)),int(q['cov'])|q['inv']<<1,q['s'],rel(q['p'].coords,s)])
for k,g in areas: put(g.bounds,'A',lambda s:[k]+[rel(list(r.coords)[:-1],s) for r in [g.exterior]+list(g.interiors)])
for k,x,z,nx,nz,h,c in crossings: put((x,z,x,z),'X',lambda s:[k]+rel([(x,z)],s)+[round(nx,3),round(nz,3),round(h,1),c])
for x,z,n,m in num_: put((x,z,x,z),'B',lambda s:rel([(x,z)],s)+[n,m])
SG=STRtree([Point(X((x,y))) for i,x,y,_ in d['nodes'] if i in sig]) # lights are mapped at the stop line, so a junction has them when one is close
st=0
for i,x,y,t in d['nodes']:
    q=X((x,y)); b=(*q,*q)
    if t.get('highway')=='bus_stop' and t.get('shelter')!='no' or t.get('highway')=='bus_stop': st+=1; put(b,'S',lambda s:rel([q],s)+[t.get('name','')[:40],t.get('ref','')[:6],0 if t.get('shelter')=='no' else 1])
    elif t.get('natural')=='tree': put(b,'T',lambda s:rel([q],s))
    elif t.get('amenity')=='bicycle_parking': put(b,'K',lambda s:rel([q],s))
for i,e in ids.items(): # places where three or more ends meet
    if meet[i][0]<3: continue
    w,a=deg[i][0]; q=ways[w]['p'][a]; put((*q,*q),'J',lambda s:[e]+rel([q],s)+[1 if len(SG.query(Point(q).buffer(32),predicate='intersects')) and meet[i][1]>2 else 0])
for i,t,n,c in d['ways']:
    p=[X(q) for q in c]; b=t.get('barrier')
    if t.get('amenity')=='bicycle_parking' : g=LineString(p).centroid; put((g.x,g.y,g.x,g.y),'K',lambda s:rel([(g.x,g.y)],s))
    if t.get('natural')=='tree_row':
        g=LineString(p); m=max(1,int(g.length//8))
        for a in range(m+1): u=g.interpolate(g.length*a/m); put((u.x,u.y,u.x,u.y),'T',lambda s:rel([(u.x,u.y)],s))
    if b in('fence','hedge','wall','guard_rail','retaining_wall','bollard') and len(p)>1 and layer(t)==0: g=LineString(p).simplify(.2); put(g.bounds,'L',lambda s:[dict(fence=0,hedge=1,wall=2,guard_rail=3,retaining_wall=2,bollard=4)[b],int((num(t.get('height')) or 0)*10),rel(g.coords,s)])
print('bus stops',st); tot=0; big=0; L=[]
for f in os.listdir(O):
    if f.startswith('s_'): os.remove(f'{O}/{f}')
for (i,j),t in sorted(tiles.items()):
    if not t['cells']: continue
    b=gzip.compress(json.dumps(t,separators=(',',':'),ensure_ascii=False).encode(),9,mtime=0); open(f'{O}/s_{i}_{j}.json.gz','wb').write(b); tot+=len(b); big=max(big,len(b)); L.append((f'{i}_{j}',[b*8+a for a,b in t['cells']]))
json.dump(dict(L),open(f'{O}/index.json','w'),separators=(',',':')); print(len(L),'squares',tot//1024,'KB, largest',big//1024,'KB')
