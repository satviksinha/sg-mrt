"""data/island/: the land the network runs through. base.bin is enough for the whole-island view, t_<i>_<j>.bin are 1 km tiles.
  .venv/bin/python tools/build_island.py          (needs data/network.json for the station positions)
Format: docs/notes/island-format.md. Decoder: js/world/data.js."""
import os,sys,json,gzip,struct,pickle,math,csv,re,glob,numpy as np,tifffile
import scipy.ndimage as nd, collections as C
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from ground import ground,X,coast_polys,MX,MY,LO,LA
from shapely.geometry import Polygon,LineString,box,Point,MultiPolygon
from shapely.ops import unary_union,linemerge
from shapely.strtree import STRtree
from shapely import make_valid
H=os.path.dirname(os.path.abspath(__file__)); D=os.path.join(H,'..','data'); R=f'{D}/raw'; O=f'{D}/island'; os.makedirs(O,exist_ok=True)
for f in glob.glob(f'{O}/*.bin'): os.remove(f)
w=pickle.load(open(f'{R}/osm/world.pkl','rb')); net=json.load(open(f'{D}/network.json'))
BOX=box(-30000,-19000,32700,17000)
polys=lambda g:[g] if g.geom_type=='Polygon' else [p for q in getattr(g,'geoms',[]) for p in polys(q)]
def P(o,hs=()):
    try: p=Polygon([X(c) for c in o],[[X(c) for c in h] for h in hs if len(h)>3])
    except Exception: return Polygon()
    return p if p.is_valid else unary_union(polys(make_valid(p)))
# ---------- land
land=[p.intersection(BOX) for p in coast_polys()]; land=[q for p in land for q in polys(p) if q.area>2e4]
main=max((p for p in land if p.contains(Point(3000,0))),key=lambda p:p.area)
def malaysian(p):
    c=p.representative_point(); return p is not main and (p.contains(Point(0,-17500)) or c.y<-15500 or (c.x>20000 and c.y<-11000) or p.centroid.x>27500 and c.y<-4000 or (c.x<-23900 and c.y<4000) or p.area>8e7)
sg=[p for p in land if not malaysian(p)]; my=[p for p in land if malaysian(p)]
print('land',len(land),'Singapore km2',round(sum(p.area for p in sg)/1e6,1),'Johor km2',round(sum(p.area for p in my)/1e6,1))
SG=unary_union(sg).buffer(60); from shapely.prepared import prep; pSG=prep(SG)
KM={}                      # tiles
def tile(x,z): return KM.setdefault((math.floor(x/1000),math.floor(z/1000)),dict(b=[],r=[],g=[]))
# ---------- water and green
def cls(t):
    if t.get('natural')=='water' or t.get('landuse')=='reservoir' or t.get('waterway')=='riverbank': return 0
    if t.get('natural')=='wood' or t.get('landuse')=='forest': return 1
    if t.get('leisure')=='golf_course' or t.get('landuse')=='golf_course': return 3
    if t.get('leisure') in('park','nature_reserve'): return 2
    if t.get('natural')=='beach': return 5
    if t.get('natural') in('scrub','heath','grassland','wetland') or t.get('landuse') in('grass','recreation_ground','cemetery'): return 4
    if t.get('aeroway') in('runway','apron'): return 6
AR=C.defaultdict(list)
for i,t,r in w['areas']:
    c=cls(t)
    if c is None or t.get('intermittent')=='yes': continue
    for o,hs in r:
        p=P(o,hs)
        if p.area>600 and pSG.intersects(p): AR[c].append(p)
base_area=[]
for c,l in AR.items():
    u=unary_union([p.buffer(0) for p in l]); mn={0:9e3,5:6e3,6:2e4}.get(c,3e4)
    for p in polys(u):
        if p.area>mn: 
            q=p.simplify(5 if c in(0,5,6) else 9)
            for q in polys(q if q.is_valid else q.buffer(0)): base_area.append((c,Polygon(q.exterior,[h for h in q.interiors if Polygon(h).area>mn/3])))
        elif p.area>700:
            q=p.simplify(1.); 
            for q in polys(q if q.is_valid else q.buffer(0)): a=q.representative_point(); tile(a.x,a.y)['g'].append((c,q))
# ---------- roads
RC=dict(motorway=0,trunk=1,primary=2,secondary=3,tertiary=4,residential=5,unclassified=5,living_street=5); WD=[3.7,3.6,3.5,3.4,3.3,3.2]; NL=[3,3,2,2,1,2]
grp=C.defaultdict(list)
for i,t,c in w['roads']:
    h=t['highway']; link=h.endswith('_link'); k=RC[h.replace('_link','')]; l=LineString([X(q) for q in c])
    if l.length<4 or not pSG.intersects(l) or (l.centroid.y<-11000 and not pSG.contains(l.centroid)): continue
    if (t.get('opening_date') or '')>'2026-12-24': continue # not open yet when the map was taken
    one=t.get('oneway') in('yes','1') or t.get('junction')=='roundabout' or h=='motorway'
    try: n=int(re.match(r'\d+',t.get('lanes','')).group())
    except Exception: n=(1 if link else NL[k]) * (1 if one or k==5 else 2)
    wd=round((n*WD[k]+(1.5 if k<2 else .6))*4)
    ly=0
    try: ly=int(float(t.get('layer','0').split(';')[0]))
    except Exception: pass
    if t.get('bridge') not in(None,'no'): ly=max(1,ly)
    elif t.get('tunnel') not in(None,'no'): ly=min(-1,ly)
    else: ly=0
    grp[(k,min(255,wd),ly,int(link),int(one))].append(l)
base_road=[]
for key,l in grp.items():
    m=linemerge(l) if len(l)>1 else l[0]
    for q in (m.geoms if m.geom_type=='MultiLineString' else [m]):
        if key[0]<=3: base_road.append((key,q.simplify(2.5)))
        else:
            q=q.simplify(.8); a=q.interpolate(.5,normalized=True); tile(a.x,a.y)['r'].append((key,q))
print('roads km, base',round(sum(q.length for _,q in base_road)/1e3),'tiles',round(sum(q.length for t in KM.values() for _,q in t['r'])/1e3))
# ---------- buildings
from hdb import HDB,ab,check; GONE,_,DONE=check(w['bld'])
A=np.concatenate([tifffile.imread(f'{R}/terrain/cop_{e}.tif') for e in('E103','E104')],1); A=nd.maximum_filter(A[1500:3400,1500:4300],3); 
dsm=lambda x,z: float(nd.map_coordinates(A,[[(2-(LA-z/MY))*3600-1500],[(LO+x/MX-103)*3600-1500]],order=1)[0])
def num(s):
    m=re.match(r'\s*(\d+(\.\d+)?)',s or ''); return float(m.group(1)) if m else None
HOUSE={'house','terrace','semidetached_house','detached','bungalow','farm','hut'}
def kind(t,hd):
    b=t.get('building') or t.get('building:part')
    if b in('train_station','transportation'): return 9
    if b in('roof','carport','canopy'): return 8
    if hd: return 10 if hd['multistorey_carpark']=='Y' and hd['residential']!='Y' else 2
    if b in HOUSE: return 1
    if b in('residential','apartments','dormitory'): return 2 if t.get('residential')=='HDB' else 3
    if b in('commercial','retail','office','hotel','supermarket','kiosk'): return 4
    if b in('industrial','warehouse','storage_tank','hangar','data_center','substation','utility','service','silo','factory','manufacture'): return 5
    if b in('school','university','hospital','college','kindergarten','public','government','civic','grandstand','stadium','sports_hall','library'): return 6
    if b in('temple','church','mosque','cathedral','chapel','shrine'): return 7
    if b in('parking','garage','garages'): return 10
    return 0
DEF={0:9,1:8,2:36,3:24,4:18,5:12,6:14,7:12,8:5,9:9,10:14}; FL={1:3.1,2:2.8,3:3.1,4:4.0,5:4.8,6:3.8,0:3.4}
B=[];parts=[];st=C.Counter()
for i,t,r in w['bld']:
    hd=HDB.get(((t.get('addr:housenumber') or '').upper(),ab(t.get('addr:street') or '')))
    if i in GONE or t.get('building')=='construction' and i not in DONE or t.get('location')=='underground' or t.get('building')=='no' or ((t.get('layer') or '').startswith('-') and not hd and (t.get('location')!='surface' or t.get('building')=='train_station')): continue
    for o,hs in r:
        x0,z0=X(o[0])
        if not(-26000<x0<27000 and -14500<z0<16500): continue
        p=P(o,hs)
        if p.is_empty: continue
        for p in polys(p):
            if p.area<12 or not pSG.contains(p.representative_point()): continue
            k=kind(t,hd); q=p.representative_point(); g=float(ground(np.array([q.x]),np.array([q.y]))[0])
            lo=num(t.get('min_height')) or ((num(t.get('building:min_level')) or 0)*FL.get(k,3.4)); h=num(t.get('height')); src=0
            if not h:
                n=num(t.get('building:levels')); src=1
                if n: h=n*FL.get(k,3.4)+(1.5 if k in(2,3,4) else .8)+(1.5 if k==2 else 0)
                elif hd: h=int(hd['max_floor_lvl'])*2.8+3; src=2
                else:
                    src=3; e=dsm(q.x,q.y)-g
                    if p.area>350 and k!=1: h=min(max(e*1.05,5),160)
                    else: h=DEF[k] if k in(1,8) else min(DEF[k],max(5,e)) if e>3 else 6
            if k==8 and not lo: lo=max(2.5,h-1)
            h=min(max(h,2.5),290); st[src]+=1; rec=[p,h,min(lo,h-.5),k,src,g,t.get('name')]
            (parts if 'building:part' in t and not t.get('building') else B).append(rec)
tr=STRtree([p[0] for p in parts]); keep=[]
for b in B:                                          # an outline whose mapped 3D parts cover it is replaced by them
    j=tr.query(b[0],predicate='intersects'); a=sum(parts[k][0].intersection(b[0]).area for k in j) if len(j) else 0
    if a<.55*b[0].area: keep.append(b)
B=keep+parts; print('buildings',len(B),'height source: tag, levels, HDB table, surface model or type',dict(st))
SP=np.array([(p['x'],p['z']) for s in net['stations'].values() for p in s['platforms']])
nr=lambda x,z: np.hypot(SP[:,0]-x,SP[:,1]-z).min()
low=[]; marks=[]; cnt=[0,0]
for p,h,lo,k,src,g,name in B:
    c=p.centroid; near=nr(c.x,c.y)<560; want=near or h>25 or p.area>1500
    q=p.simplify(.35 if near else 1.0); q=q if q.is_valid and q.geom_type=='Polygon' and q.area>5 else p
    if q.geom_type!='Polygon': continue
    q=Polygon(q.exterior,[z for z in q.interiors if Polygon(z).area>60]); cnt[0 if want else 1]+=1
    tile(c.x,c.y)['b'].append((0 if want else 1,q,h,lo,k,src,g))
    if h>=28 or p.area>5000:
        m=p.minimum_rotated_rectangle
        if m.geom_type=='Polygon' and k!=8:
            e=np.array(m.exterior.coords); a,b=e[1]-e[0],e[2]-e[1]; la,lb=np.hypot(*a),np.hypot(*b); f=math.sqrt(min(1,p.area/m.area)); low.append((c.x if f<.8 else m.centroid.x,c.y if f<.8 else m.centroid.y,la*f,lb*f,math.atan2(a[1],a[0]),h,k,g))
    if name and h>=140: marks.append([name,round(c.x),round(c.y),round(h)])
print('kept to the brief',cnt[0],'extra small ones far from stations',cnt[1],'low-detail boxes',len(low))
# ---------- writing: a JSON head, then typed arrays, all gzipped
T={'i16':'<i2','u16':'<u2','u8':'|u1','i8':'|i1','i32':'<i4'}
def pack(path,head,arr):
    dv=[];o=0;L=[]
    for n,(t,a) in arr.items():
        b=np.asarray(a).round().astype(T[t]).tobytes() if len(a) else b''; pad=(-o)%4; dv.append(b'\0'*pad+b); o+=pad; L.append([n,t,o,len(a)]); o+=len(b)
    j=json.dumps(dict(head,arrays=L),separators=(',',':'),ensure_ascii=False).encode(); j+=b' '*((-len(j))%4)
    b=gzip.compress(b'SGI1'+struct.pack('<I',len(j))+j+b''.join(dv),9,mtime=0); open(path,'wb').write(b); return len(b)
def ccw(r):
    a=np.array(r.coords)[:-1]; s=np.sum(a[:,0]*np.roll(a[:,1],-1)-np.roll(a[:,0],-1)*a[:,1]); return a if s>0 else a[::-1]
def areas(l,scale,ox,oz):
    k=[];rn=[];rl=[];pt=[]
    for c,p in l:
        rs=[ccw(p.exterior)]+[ccw(h)[::-1] for h in p.interiors]; k.append(c); rn.append(len(rs))
        for r in rs: rl.append(len(r)); pt.append((r-[ox,oz])*scale)
    return k,rn,rl,(np.vstack(pt).ravel() if pt else [])
def roads(l,scale,ox,oz):
    a=[];n=[];pt=[]
    for (k,wd,ly,link,one),q in l:
        c=np.array(q.coords); a+=[k,wd,ly+8,link|one<<1]; n.append(len(c)); pt.append((c-[ox,oz])*scale)
    return a,n,(np.vstack(pt).ravel() if pt else [])
tot=0; idx=[]
for (i,j),t in sorted(KM.items()):
    ox,oz=i*1000+500,j*1000+500; t['b'].sort(key=lambda b:b[0]); nb=sum(b[0]==0 for b in t['b']); at=[];hh=[];gg=[];rn=[];rl=[];pt=[]
    for _,p,h,lo,k,src,g in t['b']:
        rs=[ccw(p.exterior)]+[ccw(q)[::-1] for q in p.interiors]; at+=[k,src]; hh+=[h*10,lo*10]; gg.append(g*10); rn.append(len(rs))
        for r in rs: rl.append(len(r)); pt.append((r-[ox,oz])*10)
    gk,gr,gl,gp=areas([(c,p) for c,p in t['g']],10,ox,oz); ra,rc,rp=roads(t['r'],10,ox,oz)
    lim=lambda a:np.clip(a,-32767,32767) if len(a) else a
    sz=pack(f'{O}/t_{i}_{j}.bin',dict(i=i,j=j,origin=[ox,oz],scale=.1,main=nb),dict(bRings=('u8',rn),bLen=('u16',rl),bPts=('i16',np.vstack(pt).ravel() if pt else []),bH=('u16',hh),bG=('i16',gg),bAttr=('u8',at),
        aKind=('u8',gk),aRings=('u8',gr),aLen=('u16',gl),aPts=('i16',lim(gp)),rAttr=('u8',ra),rLen=('u16',rc),rPts=('i16',lim(rp))))
    tot+=sz; idx.append([i,j,len(t['b']),sz])
TG=dict(x0=-25500,z0=-14400,cell=60,nx=901,nz=501); gx,gz=np.meshgrid(TG['x0']+np.arange(TG['nx'])*60,TG['z0']+np.arange(TG['nz'])*60); h=np.round(ground(gx,gz)*10).astype(int); dh=np.diff(h,axis=1,prepend=0)
sk,sr,sl,sp=areas([(0,p.simplify(7)) for p in sg]+[(1,p.simplify(25)) for p in my],1,0,0); ak,ar,al,ap=areas(base_area,1,0,0); ra,rc,rp=roads(base_road,1,0,0)
bx=[];
for x,z,a,b,th,hh,k,g in low: bx+=[x,z,a*10,b*10,(th%math.pi)/math.pi*10000,hh*10,g*10,k]
sz=pack(f'{O}/base.bin',dict(terrain=TG,tiles=idx,landmarks=sorted(marks,key=lambda m:-m[3])),dict(terrain=('i16',dh.ravel()),landKind=('u8',sk),landRings=('u16',sr),landLen=('u16',sl),landPts=('i16',sp),
    aKind=('u8',ak),aRings=('u16',ar),aLen=('u16',al),aPts=('i16',ap),rAttr=('u8',ra),rLen=('u16',rc),rPts=('i16',rp),box=('i16',bx)))
print('base.bin',sz//1024,'KB;',len(idx),'tiles',tot//1024,'KB, largest',max(q[3] for q in idx)//1024,'KB; areas',len(ak),'roads',len(rc),'landmarks',len(marks))
