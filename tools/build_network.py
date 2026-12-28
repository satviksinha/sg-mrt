"""data/network.json: every MRT and LRT line in service on 26 December 2026, from OpenStreetMap and LTA's exit table.
  .venv/bin/python tools/fetch.py && .venv/bin/python tools/extract.py && .venv/bin/python tools/build_network.py
Re-run whenever data/facts/*.json changes: platform depths and layouts come from there when they exist.
What each key means beyond DESIGN.md: docs/notes/network-format.md"""
import json,os,pickle,math,re,sys,glob
import numpy as np, scipy.sparse as sp
from scipy.sparse.linalg import spsolve
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from net_spec import *; from ground import ground,X
import profile3 as PF
from scipy.spatial import cKDTree; import scipy.ndimage as nd
H=os.path.dirname(os.path.abspath(__file__)); D=os.path.join(H,'..','data'); R_=os.path.join(D,'raw')
raw=d=pickle.load(open(f'{R_}/osm/rail.pkl','rb')); W={w[0]:w for w in d['rail']}; N={n[0]:n for n in d['nodes']}; R={r[0]:r for r in d['rel']}
LRT={'BP','BPL','SE','SW','PE','PW'}
EDGE={'BP':1.45,'BPL':1.45,'SE':1.4,'SW':1.4,'PE':1.4,'PW':1.4}     # track centre to platform edge; 1.68 for the 3.2 m wide MRT trains
STEP=5.
# the pieces that open on 26 December 2026 are still tagged as under construction, outside the route relations
EXTRA={2313458:('end',[1388559109,1388559117,1388559114]),7981642:('start',[1388559115,1388559116,178063325]),
       2383439:('end',[474446523,1388559122,1388559120]),9627856:('start',[1388559121,1388559123,1388559110])}
# the relation puts both directions of a terminus on one rail; the second track is mapped, so the arriving track takes it:
# relation -> (leave the relation at the first node of this way / its last node, then follow these ways)
TAIL={445768:(141393961,0,[141393961,141393963])}
def stitch(r):
    ids=[x[1] for x in R[r][2] if x[0]=='w' and x[1] in W and W[x[1]][1].get('railway')!='platform']
    if r in EXTRA: ids=ids+EXTRA[r][1] if EXTRA[r][0]=='end' else EXTRA[r][1]+ids
    if r in TAIL:
        nd=W[TAIL[r][0]][2][TAIL[r][1]]; ids=ids[:[nd in W[w][2] for w in ids].index(True)+1]+TAIL[r][2]
    P=[];K=[];LY=[];ns=[]
    for i,w in enumerate(ids):
        n,c,t=W[w][2],W[w][3],W[w][1]
        if i==0: f=len(ids)>1 and n[0] in(W[ids[1]][2][0],W[ids[1]][2][-1])
        else:
            f=n[0]!=ns[-1]
            if f and n[-1]!=ns[-1]: raise SystemExit(f'gap in relation {r} before way {w}')
        if f: n=n[::-1];c=c[::-1]
        if r in TAIL and w not in TAIL[r][2]:
            nd=W[TAIL[r][0]][2][TAIL[r][1]]
            if nd in n: j=n.index(nd); n=n[:j+1]; c=c[:j+1]
        k=0 if t.get('tunnel') not in(None,'no') else 2 if t.get('bridge') not in(None,'no') else 1
        ly=float(t.get('layer','0').split(';')[0])
        s=0 if i==0 else 1; ns+=n[s:]; P+=[X(p) for p in c[s:]]; K+=[k]*(len(n)-1); LY+=[ly]*(len(n)-1)
    return np.array(P),np.array(K),np.array(LY),ns
def resamp(P,step):
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; k=np.r_[True,np.diff(s)>1e-6]; P,s0=P[k],s[k]
    n=max(2,int(round(s0[-1]/step))+1); q=np.linspace(0,s0[-1],n); return np.c_[np.interp(q,s0,P[:,0]),np.interp(q,s0,P[:,1])],q
def smooth(P,w,T,lam,loop):
    """Least squares on evenly spaced points: stay near T (weight w), keep the third difference (change of curvature) small."""
    n=len(T)
    if loop:
        e=sp.eye(n,format='csr'); S=sp.csr_matrix((np.ones(n),(np.arange(n),(np.arange(n)+1)%n)),(n,n)); d1=S-e; D3=d1@d1@d1
    else: D3=sp.diags([-1.,3.,-3.,1.],[0,1,2,3],(n-3,n))
    A=(sp.diags(w)+lam*(D3.T@D3)).tocsc(); return np.c_[spsolve(A,w*T[:,0]),spsolve(A,w*T[:,1])]
norm=lambda s:slug(re.sub(r'\s*\(.*?\)','',s or ''))
ALIAS={'ce2':'marina-bay','ns27':'marina-bay','ns27-ce2-te20':'marina-bay','ns26':'raffles-place','ew14':'raffles-place','ne17':'punggol','ptc':'punggol','c':'stevens',
 'sengkang-west-loop-clockwise':'sengkang','sengkang-west-loop-anticlockwise':'sengkang','sengkang-east-loop-clockwise':'sengkang','sengkang-east-loop-anticlockwise':'sengkang'}
CODE={c.lower():slug(n) for p in PATHS for c,n in p[2]}
def stop_slug(n,valid):
    t=N[n][3]
    for v in(norm(t.get('name')),(t.get('ref') or '').lower()):
        v=ALIAS.get(v,CODE.get(v,v))
        if v in valid: return v
class Path: pass
paths={}
def near_to(P,s,q,v,r=160.):     # nearest point of the line, looking only near distance v
    i=np.where(np.abs(s-v)<=r)[0]; a,b=max(i[0]-1,0),i[-1]+2; return nearest(P[a:b],s[a:b],q)
def nearest(P,s,q):
    a,b=P[:-1],P[1:]; v=b-a; t=np.clip(((q-a)*v).sum(1)/np.maximum((v*v).sum(1),1e-9),0,1); c=a+v*t[:,None]; dd=np.hypot(*(c-q).T); i=int(dd.argmin()); return s[i]+t[i]*(s[i+1]-s[i]),dd[i]
def load(pid,line,st,loop,rel,plen):
    p=Path(); p.id,p.line,p.loop,p.plen=pid,line,loop,plen; p.codes=[c for c,_ in st]; p.names=[n for _,n in st]; p.st=[slug(n) for n in p.names]
    if pid in('BP','BPL'): p.loop=False
    p.tr=[]
    for k,r in enumerate(rel):
        P,K,LY,ns=stitch(r); s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]
        occ=[]                      # (distance along, slug) of every mapped stop on this track
        seen=set()
        for x in R[r][2]:
            if x[0]=='n' and x[1] in N:
                g=stop_slug(x[1],set(p.st)); 
                if g and x[1] in ns: i=ns.index(x[1]); occ.append((s[i],g))
                elif g: occ.append((nearest(P,s,np.array(X(N[x[1]][1:3])))[0],g))
        if r in EXTRA:
            for name in('Xilin','Bedok South'):
                if slug(name) in p.st:
                    c=[(nearest(P,s,np.array(X(N[n][1:3]))),n) for n in N if N[n][3].get('name')==name and N[n][3].get('railway')=='stop']
                    (dd,_),n=min(c,key=lambda q:q[0][1]); occ.append((dd,slug(name)))
            if 'sungei-bedok' in p.st:                      # platform tunnel section; the station is midway along the paired tracks
                e=W[EXTRA[r][1][-1 if EXTRA[r][0]=='end' else 0]][3]; m=np.mean([X(e[0]),X(e[-1])],0); occ.append((nearest(P,s,m)[0],'sungei-bedok'))
        occ=sorted(set(occ)); p.tr.append(dict(P=P,K=K,LY=LY,s=s,occ=occ))
    return p
def cut(t,a,b):
    """The stretch a..b of a stitched track (reversed when a > b)."""
    rev=a>b; a,b=min(a,b),max(a,b); s,P=t['s'],t['P']; a=max(a,0); b=min(b,s[-1])
    i=np.where((s>a+1e-6)&(s<b-1e-6))[0]; q=lambda v:np.array([np.interp(v,s,P[:,0]),np.interp(v,s,P[:,1])])
    Q=np.vstack([q(a),P[i],q(b)]); ss=np.r_[a,s[i],b]; m=(ss[1:]+ss[:-1])/2; j=np.clip(np.searchsorted(s,m,'right')-1,0,len(t['K'])-1)
    K,LY=t['K'][j],t['LY'][j]; return (Q[::-1],K[::-1],LY[::-1]) if rev else (Q,K,LY)
report=[]
def order(p):
    """Turns each raw track into: Q points, k, layer in station order, plus stop distances S."""
    n=len(p.st); over=p.plen/2+70
    for k,t in enumerate(p.tr):
        occ=t['occ']; L=t['s'][-1]
        if p.id in('BP','BPL'):
            sl=[g for _,g in occ]; dd=[a for a,_ in occ]; b=[a for a,g in occ if g=='bukit-panjang']; b1,b2=min(b),max(b)
            if p.id=='BP':                                  # way out is track 0, way back (last part of the same trip) track 1
                S=[a for a,g in occ if a<=b1+1] if k==0 else [a for a,g in occ if a>=b2-1][::-1]
                a0,a1=(S[0]-60,S[-1]+45) if k==0 else (S[0]+60,S[-1]-45)
            else:
                S=[b1]+[a for a,g in occ if b1<a<b2]+[b2]; 
                if k==1: S=S[::-1]
                a0,a1=(S[0]-45,S[-1]+45) if k==0 else (S[0]+45,S[-1]-45)
            a0=max(0,min(L,a0)); q,K,LY=cut(t,a0,a1); t['S']=[abs(x-a0) for x in S]
        elif p.loop:
            pos={}
            for a,g in occ: pos.setdefault(g,a)
            S=np.array([pos[g] for g in p.st]); up=np.sum(((np.diff(S))%L)<L/2)>=n/2
            if not up: P=t['P'][::-1]; t.update(P=P,K=t['K'][::-1],LY=t['LY'][::-1]); t['s']=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; S=L-S
            a0=(S[-1]+((S[0]-S[-1])%L)/2)%L                 # the seam sits midway between the last and the first station
            A=cut(t,a0,L); B=cut(t,0,a0); q=np.vstack([A[0],B[0][1:]]); K=np.r_[A[1],B[1]]; LY=np.r_[A[2],B[2]]; t['S']=[(x-a0)%L for x in S]
        else:
            pos={}
            for a,g in occ: pos.setdefault(g,a)
            miss=[g for g in p.st if g not in pos]
            if miss: raise SystemExit(f'{p.id} track {k}: no stop for {miss}')
            S=[pos[g] for g in p.st]; sg=1 if S[-1]>S[0] else -1
            e1=over if not(p.id=='CE') else p.plen/2+25; a0=max(0,min(L,S[0]-sg*over)); a1=max(0,min(L,S[-1]+sg*e1))
            q,K,LY=cut(t,a0,a1); t['S']=[abs(x-a0) for x in S]
        if not p.loop:                                     # a mapped rail that stops short of the buffers: carry it on straight to the end of the platform
            need=p.plen/2+18
            if t['S'][0]<need: v=q[0]-q[1]; v=v/np.hypot(*v); e=need-t['S'][0]; q=np.vstack([q[0]+v*e,q]); K=np.r_[K[0],K]; LY=np.r_[LY[0],LY]; t['S']=[x+e for x in t['S']]; report.append(f'{p.id} track {k}: first {e:.0f} m extended past the mapped rail')
            l=np.hypot(*np.diff(q,axis=0).T).sum(); e=need-(l-t['S'][-1])
            if e>0: v=q[-1]-q[-2]; v=v/np.hypot(*v); q=np.vstack([q,q[-1]+v*e]); K=np.r_[K,K[-1]]; LY=np.r_[LY,LY[-1]]; report.append(f'{p.id} track {k}: last {e:.0f} m extended past the mapped rail')
        t['Q'],t['K'],t['LY']=q,K,LY
        assert all(np.diff(t['S'])>0),(p.id,k,[round(x) for x in t['S']])
for a in PATHS:
    p=load(*a); 
    if p.id=='BPL': p.st.append('bukit-panjang'); p.codes.append('BP6'); p.names.append('Bukit Panjang')
    order(p); paths[p.id]=p
facts={}
for f in sorted(glob.glob(f'{D}/facts/*.json')):
    try: facts[os.path.basename(f)[:-5]]=json.load(open(f))
    except Exception as e: print('skipping',f,e)
def fact(p,g):
    j=facts.get('LRT' if p.id in LRT else 'EW' if p.id=='CG' else p.line,{}).get(g) or {}
    return j
# ---------- platform polygons from OpenStreetMap
from shapely.geometry import Polygon,Point,LineString
PL=[]
for i,fw,t,r in d['plat']:
    if t.get('railway')=='platform' or (t.get('public_transport')=='platform' and t.get('subway')=='yes'):
        for o,h in r:
            q=Polygon([X(c) for c in o]).buffer(0)
            if q.is_empty or q.area<80: continue
            PL.append((q.minimum_rotated_rectangle.centroid,q,t))
# ---------- per station: axis, offsets of the two tracks, platform slab
def at(Q,s,v): return np.array([np.interp(v,s,Q[:,0]),np.interp(v,s,Q[:,1])])
LAY=lambda t,v: t['LY'][min(max(np.searchsorted(t['sq'],v)-1,0),len(t['LY'])-1)]
# the middle of a platform where the stop node is off: (path, station) -> page metres. Dhoby Ghaut: halfway between the feet of the two flights mapped on the Circle Line platform (OpenStreetMap 1359775361 to 1359775364).
# Bukit Panjang: 51 m north of the stop node, from three films of the walk (docs/notes/stations.md, "Bukit Panjang")
CENTRE={('CE','dhoby-ghaut'):(2889.6,5861.6),('DT','bukit-panjang'):(-6475.7,-2981.8)}
def stations(p):
    p.sta=[]
    for i,g in enumerate(p.st):
        ax=[];c=[]
        for t in p.tr:
            s=np.r_[0,np.cumsum(np.hypot(*np.diff(t['Q'],axis=0).T))]; t['sq']=s; v=t['S'][i]; h=p.plen/2
            a,b=at(t['Q'],s,max(0,v-h)),at(t['Q'],s,min(s[-1],v+h)); ax.append((b-a)/np.hypot(*(b-a))); c.append(at(t['Q'],s,v))
        u=ax[0]+ax[1]; u/=np.hypot(*u); m=(c[0]+c[1])/2
        # along-axis centre: mapped platform areas win over stop nodes
        r=np.array([-u[1],u[0]]); near=[q for q in PL if q[0].distance(Point(m))<60 and q[1].length>90]; along=[]
        for ce,q,t in near:
            z=(np.array(q.exterior.coords)-m)@np.c_[u,r]
            if np.abs(z[:,1]).max()<18 and np.ptp(z[:,0])<p.plen*1.35 and np.ptp(z[:,0])>p.plen*.6: along.append((z[:,0].max()+z[:,0].min())/2)
        if along: m=m+u*np.mean(along)
        if (p.id,g) in CENTRE: m=m+u*((np.array(CENTRE[p.id,g])-m)@u)
        f=fact(p,g); s=dict(slug=g,m=m,u=u,edge=EDGE.get(p.id,1.68),lay=(f.get('platform') or {}).get('layout') or '',fact=f,mapped=bool(along))
        p.sta.append(s); measure(p,i)
def measure(p,i):
    """Offsets of the two tracks from the station axis, and which one runs on the higher OSM layer."""
    s=p.sta[i]; u=s['u']; r=s['r']=np.array([-u[1],u[0]]); m=s['m']; off=[];dev=0;ly=[]
    for t in p.tr:
        v0=near_to(t['Q'],t['sq'],m,t['S'][i])[0]; vs=np.linspace(max(0,v0-p.plen/2),min(t['sq'][-1],v0+p.plen/2),15); z=(np.array([at(t['Q'],t['sq'],v) for v in vs])-m)@r
        off.append(z.mean()); dev=max(dev,np.abs(z-z.mean()).max()); t['S'][i]=v0; ly.append(LAY(t,v0))
    mid=(off[0]+off[1])/2; s['m']=m+r*mid; s['gap']=off[1]-off[0]; s['dev']=dev; s['ly']=ly
    t=p.tr[0]; j=min(np.searchsorted(t['sq'],t['S'][i])-1,len(t['K'])-1); s['under']=bool(t['K'][j]==0)
BROAD={'sungei-bedok':16.}   # width of an island read from photographs, where the mapped tracks lie too close together (docs/notes/DT-TE-look.md)
def layout(p,s):
    """island or side or stacked, and the gap between track centres that the platform needs."""
    g,gap,e,lay=s['slug'],abs(s['gap']),s['edge'],s['lay']; sg=1 if s['gap']>=0 else -1; lrt=p.id in LRT
    guess='stacked' if s['under'] and (gap<2.6 or (gap<7.6 and s['ly'][0]!=s['ly'][1])) else 'side' if gap<(6.4 if not lrt else 5.6) else 'island'
    if p.id=='EW' and g=='gul-circle': guess='stacked'
    if gap<.3 and not s['under']: guess='single'
    want={'side':'side','stacked':'stacked','island':'island','split-island':'island','cross-platform':'stacked' if gap<4 else 'island'}.get(lay,guess); src='facts' if lay else 'osm'
    if want!=guess and lay and guess!='single':
        # the published layout wins unless the mapped tracks make it impossible
        if want=='island' and gap<4.5: report.append(f'{p.id} {g}: facts say {lay} but the mapped tracks are {gap:.1f} m apart: kept {guess}'); want=guess; src='osm'
        elif want=='stacked' and gap>9 and s['ly'][0]==s['ly'][1]: report.append(f'{p.id} {g}: facts say {lay}, mapped tracks are {gap:.1f} m apart on one layer: stacked kept')
        elif want=='side' and gap>9 and not lrt: report.append(f'{p.id} {g}: facts say side platforms, mapped tracks are {gap:.1f} m apart: both kept')
    if guess=='single': want=guess; src='osm'
    kind=want
    if kind=='single': w=0
    elif kind=='side': w=min(max(gap,3.2 if lrt else 3.8),9 if gap<9 else gap)
    elif kind=='island':
        cap=11. if not s['under'] and not lrt and gap<20 else 32.; lo=(3. if p.id in('BP','BPL') else 4.) if lrt else 6.5 if not s['under'] else 7.
        w=max(min(max(gap-2*e,lo),cap),BROAD.get(g,0))+2*e
    else: w=gap
    s.update(kind=kind,want=sg*w,src=src,toff=[-sg*w/2,sg*w/2])
for p in paths.values():
    stations(p)
# stations where two paths use the same platforms or stand side by side: the second takes the first one's axis
ALIGN=[('city-hall','NS','EW'),('raffles-place','NS','EW'),('bayfront','DT','CC'),('jurong-east','EW','NS'),('tanah-merah','EW','CG'),('sengkang','SE','SW'),('punggol','PE','PW'),
       ('promenade','CC','CE'),('bukit-panjang','BP','BPL')]
# TEL island directly above the DTL island (facts); OpenStreetMap draws the two boxes side by side, so both move to the middle
g='sungei-bedok'; A,B=(paths[q].sta[paths[q].st.index(g)] for q in('TE','DT')); sg=1 if A['u']@B['u']>=0 else -1; B['u']=sg*A['u']; B['r']=sg*A['r']; c=(A['m']+B['m'])/2; A['m']=c.copy(); B['m']=c.copy(); A['moved']=B['moved']=True
SAME={('SE','SW'),('PE','PW'),('CC','CE'),('BP','BPL')}
for g,a,b in ALIGN:
    A=paths[a].sta[paths[a].st.index(g)]
    for i,s in enumerate(paths[b].sta):
        if s['slug']!=g: continue
        sg=1 if A['u']@s['u']>=0 else -1; s['u']=sg*A['u']; al=(s['m']-A['m'])@A['u']; s['m']=s['m']-A['u']*al; measure(paths[b],i); s['twin']=(a,b)
        if (a,b) in SAME: s['m']=A['m'].copy()
for p in paths.values():
    for s in p.sta: layout(p,s)
for g,a,b in ALIGN:
    if (a,b) in SAME:
        A=paths[a].sta[paths[a].st.index(g)]
        for si,s in enumerate(paths[b].sta):
            if s['slug']!=g: continue
            s['kind']=A['kind']; s['want']=math.copysign(abs(A['want']),s['gap'] if abs(s['gap'])>.4 else A['gap']); s['toff']=[]
            for k,t in enumerate(paths[b].tr):   # each track sits on whichever of the platform's two rails it is mapped on
                o=(at(t['Q'],t['sq'],near_to(t['Q'],t['sq'],s['m'],t['S'][si])[0])-s['m'])@s['r']; s['toff'].append(math.copysign(abs(A['want'])/2,o if abs(o)>.8 else (k-.5)*s['want']))
# ---------- smooth centre lines, straight and parallel through each platform
def finish(p):
    lam=(2e2 if p.id in LRT else 6e3)
    for k,t in enumerate(p.tr):
        T,q=resamp(t['Q'],STEP); w=np.ones(len(T)); lock=np.zeros(len(T),bool); C=q[-1]
        for i,s in enumerate(p.sta):
            c=s['m']+s['r']*s['toff'][k]; ext=p.plen/2+(4 if p.id in LRT else 12); v=(T-c)@s['u']; near=np.abs(q-t['S'][i]); 
            if p.loop: near=np.minimum(near,C-near)
            if s.get('moved'): w[near<420]=.004
            j=(np.abs(v)<ext)&(near<ext*1.6); T[j]=c+np.outer(v[j],s['u']); w[j]=4e3; lock|=j
        if p.loop: T=T[:-1]; w=w[:-1]
        F=smooth(None,w,T,lam,p.loop)
        for _ in range(4):                                    # mapped corners tighter than a real metro curve: loosen them and let the curve open
            if p.id in LRT: break
            h=np.unwrap(np.arctan2(*np.diff(F,axis=0).T[::-1])); c=np.r_[0,np.abs(np.diff(h))/STEP,0]; b=nd.maximum_filter1d((c>1/185.).astype(float),25)>0
            if not b.any(): break
            w=np.where(b&(w<100),w*.35,w); F=smooth(None,w,T,lam,p.loop)
        t['move']=float(np.hypot(*(F-T).T).max())
        if p.loop: F=np.vstack([F,F[:1]])
        s0=np.r_[0,np.cumsum(np.hypot(*np.diff(F,axis=0).T))]
        mid=(t['sq'][1:]+t['sq'][:-1])/2; kk=np.interp(q,t['sq'],np.arange(len(t['sq']))); jj=np.clip(kk.astype(int),0,len(t['K'])-1)
        t['F'],t['s'],t['k'],t['ly']=F,s0,t['K'][jj].copy(),t['LY'][jj].copy()
        t['S']=[near_to(F,s0,s['m']+s['r']*s['toff'][k],v)[0] for s,v in zip(p.sta,t['S'])]
        h=np.unwrap(np.arctan2(*np.diff(F,axis=0).T[::-1])); t['turn']=np.r_[0,np.abs(np.diff(h)),0]
for p in paths.values(): finish(p)
def snap(a,b):
    """Where path b runs on path a's rails (branches, loops that share a station) its points go exactly onto a's centre line."""
    A=paths[a];B=paths[b]
    for kb,t in enumerate(B.tr):
        F=t['F']; n=len(F); w=np.zeros(n); G=F.copy()
        for q in (A.tr if b!='CE' else [A.tr[kb]]):
            tr=cKDTree(q['F']); dd,j=tr.query(F)
            for i in np.where(dd<8)[0]:
                v,e=nearest(q['F'][max(0,j[i]-3):j[i]+4],q['s'][max(0,j[i]-3):j[i]+4],F[i]); 
                if e<1.6 and (1.6-e)>w[i]: w[i]=1.6-e; G[i]=at(q['F'],q['s'],v)
        on=w>0; lab,m=nd.label(on); 
        for q in range(1,m+1):
            if (lab==q).sum()*STEP<90: on[lab==q]=False          # a crossing, not a shared rail
        e=np.where(~on)[0]; far=np.abs(np.arange(n)[:,None]-e[None,:]); far=np.minimum(far,n-1-far) if B.loop else far; far=far.min(1)*STEP if len(e) else np.full(n,1e3); k=np.clip(far/70,0,1); T=F+(G-F)*(k*k*(3-2*k))[:,None]
        if not B.loop and on.any():                               # ease the turnout: free the 90 m around the point where the rails part
            wt=np.where(on&(k>=1),1e3,1.); edge=np.where(np.diff((k>=1).astype(int)))[0]
            for q in edge: wt[(np.abs(np.arange(n)-q)*STEP<110)&(k<1)]=.01
            for q in B.sta: 
                v=near_to(T,t['s'],q['m'],t['S'][B.sta.index(q)] if False else t['S'][[x is q for x in B.sta].index(True)])[0]; wt[np.abs(t['s']-v)<B.plen/2+6]=1e3
            T=smooth(None,wt,T,6e3 if b not in LRT else 2e2,False)
        t['F']=T
        t['s']=np.r_[0,np.cumsum(np.hypot(*np.diff(t['F'],axis=0).T))]; h=np.unwrap(np.arctan2(*np.diff(t['F'],axis=0).T[::-1])); t['turn']=np.r_[0,np.abs(np.diff(h)),0]
    kk=lambda s,k:s['m']+s['r']*s['toff'][k]
    for k,t in enumerate(B.tr): t['S']=[near_to(t['F'],t['s'],kk(s,k),v)[0] for s,v in zip(B.sta,t['S'])]
t0,t1=paths['CG'].tr; j=cKDTree(t0['F']).query(t1['F']); on=j[0]<4      # Changi trains use one rail at Tanah Merah: track 1 takes track 0's line until they part
q=np.where(~on)[0][0] if (~on).any() else len(on)
for i in range(q):
    v=nearest(t0['F'],t0['s'],t1['F'][i])[0]; g_=at(t0['F'],t0['s'],v); k=min(1,(q-i)*STEP/60); k=k*k*(3-2*k); t1['F'][i]=t1['F'][i]*(1-k)+g_*k
t1['s']=np.r_[0,np.cumsum(np.hypot(*np.diff(t1['F'],axis=0).T))]; h=np.unwrap(np.arctan2(*np.diff(t1['F'],axis=0).T[::-1])); t1['turn']=np.r_[0,np.abs(np.diff(h)),0]
for a,b in(('EW','CG'),('CC','CE'),('BP','BPL'),('SE','SW'),('PE','PW')): snap(a,b)
# ---------- heights
for p in paths.values():
    for t in p.tr: t['g']=ground(t['F'][:,0],t['F'][:,1])
# ---------- exits
ex=json.load(open(f'{R_}/gov/exits.geojson'))['features']; EX={}
code2={c:slug(n) for p in PATHS for c,n in p[2]}
allslug={g for p in paths.values() for g in p.st}
for f in ex:
    a=f['properties']; n=a['STATION_NA'].strip(); m=re.match(r'^([A-Z]{2}\d+)( ?/.*)?$',n)
    g=code2.get(m.group(1)) if m else slug(re.sub(r'\s+(MRT|LRT) STATION.*$','',n,flags=re.I))
    if g not in allslug: report.append(f'exit row for unknown station {n}'); continue
    c=re.sub(r'^exit\s*','',str(a['EXIT_CODE']).strip(),flags=re.I) or '?'; EX.setdefault(g,[]).append((c,)+X(f['geometry']['coordinates'][:2])+('LRT' in n,))
def street(g,m):
    """Street level at a station: the middle value over the ground at the platform and at the exits within 260 m of it."""
    q=[m]+[np.array(e[1:3]) for e in EX.get(g,[]) if math.hypot(e[1]-m[0],e[2]-m[1])<260]; q=np.array(q); return float(np.median(ground(q[:,0],q[:,1])))
for p in paths.values():
    for s in p.sta: s['street']=street(s['slug'],s['m'])
for g,a,b in ALIGN+[('sungei-bedok','TE','DT')]:
    for s in paths[b].sta:
        if s['slug']==g: s['street']=next(q['street'] for q in paths[a].sta if q['slug']==g)
PF.NOTES.clear(); G=PF.solve(paths,LRT,fact,ground)
for p in paths.values():                                # dead level along each platform, eased out over 45 m
    for t in p.tr:
        L=t['s'][-1]
        for v in t['S']:
            e=np.abs(t['s']-v); e=np.minimum(e,L-e) if p.loop else e; h=p.plen/2+3; m=e<=h; c=t['y'][m].mean(); k=np.clip(1-(e-h)/45,0,1); near=np.interp(np.clip(t['s'],v-h,v+h),t['s'],t['y']); t['y']=t['y']+(c-near)*(k*k*(3-2*k))
        if p.loop: t['y'][-1]=t['y'][0]
OE=[(n[3].get('ref'),)+X(n[1:3]) for n in d['nodes'] if n[3].get('railway')=='subway_entrance']
out={'meta':dict(date='2026-12-26',axes='x east, z south, y up, metres; origin 103.8198 E 1.3521 N',note='see docs/notes/network-format.md'),'lines':{},'stations':{}}
r2=lambda v:round(float(v),2)
def rdp_keep(t,loop):   # 5 m on curves, up to 15 m on the straight; station ends always kept
    n=len(t['F']); keep=np.zeros(n,bool); keep[[0,-1]]=True; last=0; acc=0
    cy=np.abs(np.r_[0,np.diff(t['y'],2),0])
    for i in range(1,n-1):
        acc+=t['turn'][i]+cy[i]*.3
        if i-last>=3 or acc>.012 or t['k'][i]!=t['k'][i-1] or t['k'][i]!=t['k'][i+1]: keep[i]=True; last=i; acc=0
    return np.where(keep)[0]
for lid,(nm,col) in LINES.items():
    L=dict(name=nm,color=col,paths=[])
    for p in paths.values():
        if p.line!=lid: continue
        q=dict(id=p.id,loop=p.loop,stations=p.st,codes=p.codes,tracks=[],stops=[])
        for t in p.tr:
            i=rdp_keep(t,p.loop); F=np.c_[t['F'][i],t['y'][i]].round(2); q['tracks'].append([[r2(a),r2(b),r2(c),int(k)] for (a,b,c),k in zip(F,t['k'][i])])
            ss=np.r_[0,np.cumsum(np.hypot(*np.diff(F[:,:2],axis=0).T))]        # stop distances are measured on the published points, in plan
            stops=[]
            for s,v in zip(p.sta,t['S']):
                c=np.array([np.interp(v,t['s'],t['F'][:,0]),np.interp(v,t['s'],t['F'][:,1])]); w=np.where(np.abs(ss-v)<250)[0]; a,b=max(w[0]-1,0),w[-1]+2
                stops.append(r2(nearest(F[a:b,:2],ss[a:b],c)[0]))
            q['stops'].append(stops)
        if p.id in('DT','TE'): q['guess']=False; q['note']='Bayshore to Sungei Bedok' if p.id=='TE' else 'Expo to Sungei Bedok'; q['note']+=' opens 26 Dec 2026; its track is from OpenStreetMap ways still tagged as under construction'
        L['paths'].append(q)
        for i,s in enumerate(p.sta):
            if p.id=='BPL' and i==len(p.sta)-1: continue
            g=s['slug']; S=out['stations'].setdefault(g,dict(name=p.names[i],codes=[],lines=[],x=0,z=0,ground=0,yaw=0,platforms=[],exits=[]))
            if p.codes[i] not in S['codes']: S['codes'].append(p.codes[i])
            if lid not in S['lines']: S['lines'].append(lid)
            yaw=round(math.atan2(s['u'][1],s['u'][0]),5); ys=[float(np.interp(t['S'][i],t['s'],t['y'])) for t in p.tr]
            s['ys']=ys; s['yaw']=yaw; s['path']=p; s['line']=lid
    out['lines'][lid]=L
# ---------- platform slabs. One entry per path and per physical platform; entries with the same "slab" are the same platform.
def slab(sid,s,pt,y,w,lay,tr,**kw):
    p=s['path']; out['stations'][s['slug']]['platforms'].append(dict(line=s['line'],path=p.id,slab=sid,x=r2(pt[0]),z=r2(pt[1]),y=r2(y),ground=r2(s['street']),yaw=s['yaw'],length=p.plen,width=r2(w),layout=lay,tracks=tr,edge=s['edge'],**kw,depthFrom=s.get('src_y','guess'),source=s['src'],guess=s['src']!='facts' and not s['mapped']))
sta={(p.id,s['slug']):s for p in reversed(list(paths.values())) for s in reversed(p.sta) if 'ys' in s}
trk=lambda s,k: s['m']+s['r']*s['toff'][k]
OSMT=[(i,t,LineString([X(c) for c in co])) for i,t,ns,co in d['rail'] if t.get('railway')=='subway' and t.get('service') in('siding',None) and len(co)>1]
def row(g,members,extra=()):
    """Parallel tracks at one level: an island between each neighbouring pair. members: (path id, track)."""
    A=sta[(members[0][0],g)]; o=sorted([((trk(sta[(a,g)],k)-A['m'])@A['r'],a,k) for a,k in members]+[(v,None,None) for v in extra],key=lambda q:q[0]); n=0
    for q0,q1 in zip(o,o[1:]):
        w=q1[0]-q0[0]-2*A['edge']
        if w<2.5: continue
        n+=1; pt=A['m']+A['r']*((q0[0]+q1[0])/2); ids=[q for q in(q0,q1) if q[1]]
        for a in dict.fromkeys(q[1] for q in ids):
            s=sta[(a,g)]; tr=[q[2] for q in ids if q[1]==a]; kw={}
            if len(ids)<2: kw['thirdTrack']=True          # the other face is a middle track
            sh=[[q[1],q[2]] for q in ids if q[1]!=a]
            if sh: kw['shared']=sh
            slab(f'{g}-{A["path"].id}-{n}',s,pt,np.mean([s['ys'][k] for k in tr]),w,'island',tr,**kw)
def off_way(g,pid,i):
    s=sta[(pid,g)]; l=LineString([s['m']-s['r']*40,s['m']+s['r']*40]); z=l.intersection(next(w for j,t,w in OSMT if j==i)); return float((np.array([z.x,z.y])-s['m'])@s['r'])
done=set()
# Jurong East and Tanah Merah: four tracks, three islands
row('jurong-east',[('EW',1),('NS',0),('EW',0),('NS',1)]); row('tanah-merah',[('EW',1),('CG',0),('EW',0)],[off_way('tanah-merah','EW',1456275860)]); done|={('NS','jurong-east'),('EW','jurong-east'),('EW','tanah-merah'),('CG','tanah-merah')}
for g,a,b in ALIGN[:3]:                                 # both lines on each level, one island per level between them
    A,B=sta[(a,g)],sta[(b,g)]; up=sorted((0,1),key=lambda k:-A['ys'][k]); ub=sorted((0,1),key=lambda k:-B['ys'][k])
    for lv in(0,1):
        c0,c1=trk(A,up[lv]),trk(B,ub[lv]); w=abs((c1-c0)@A['r'])-2*A['edge']; pt=(c0+c1)/2; pt=A['m']+A['r']*((pt-A['m'])@A['r'])
        for s,o_,k,kk in((A,b,up[lv],ub[lv]),(B,a,ub[lv],up[lv])): slab(f'{g}-{lv}',s,pt,s['ys'][k],w,'island',[k],shared=[[o_,kk]],stacked=True)
    done|={(a,g),(b,g)}
for q in out['stations']['tanah-merah']['platforms']:
    if q['path']=='CG': q['tracks']=[0,1]               # the shuttle comes and goes on one rail
sidings={'tanah-merah':[('EW',1456275860)]}
BOXES=[Polygon([X(c) for c in o]).buffer(0) for i,fw,t,r in raw['plat'] if t.get('railway')=='station' or t.get('station')=='subway' or t.get('building')=='train_station' for o,h in r if len(o)>3]
def side_sign(s):
    """One-sided platforms lie on the side of the tracks where the mapped station box is."""
    b=[q for q in BOXES if q.area>800 and q.distance(Point(s['m']))<8]
    if not b: return 1
    l=LineString([s['m']-s['r']*60,s['m']+s['r']*60]); q=max(b,key=lambda q:q.area).intersection(l)
    if q.is_empty: return 1
    o=[(np.array(c)-s['m'])@s['r'] for g_ in getattr(q,'geoms',[q]) for c in g_.coords]; return 1 if max(o)+min(o)>=0 else -1
for (pid,g),s in sorted(sta.items()):
    if (pid,g) in done: continue
    p=s['path']; tw=s.get('twin'); 
    if tw in SAME and pid==tw[1]:                       # same rails and platform as the other path: same slab ids
        s0=sta[(tw[0],g)]
    else: s0=s
    sid=f"{g}-{s0['path'].id}"; ys=s['ys']; gp=abs(s0['want']); e=s['edge']; sg=1 if s['want']>=0 else -1
    if s['kind']=='island':
        ex=[]
        if gp>22 and p.id not in LRT:                   # a mapped middle track splits the platform in two
            l=LineString([s['m']-s['r']*(gp/2-4),s['m']+s['r']*(gp/2-4)])
            for i,t,w in OSMT:
                z=l.intersection(w)
                if z.geom_type=='Point': ex.append((float((np.array([z.x,z.y])-s['m'])@s['r']),i))
        if ex:
            row(g,[(pid,0),(pid,1)],[np.mean([v for v,_ in ex])]); sidings.setdefault(g,[]).append((pid,ex[0][1]))
        else: slab(sid,s,s['m'],np.mean(ys),gp-2*e,'island',[0,1])
        if (pid,g)==('BP','choa-chu-kang'):             # the two outer platforms of 2016, for getting off only
            for k in(0,1): slab(f'{sid}-out{k}',s,trk(s,k)+s['r']*(math.copysign(1,s['toff'][k])*(e+1.6)),ys[k],3.2,'side',[k],use='alighting')
    elif (pid,g)==('NS','bishan'):                      # the old island walled off on one side (inside track 1), a newer platform outside track 0
        slab(f'{sid}-0',s,trk(s,0)+s['r']*(math.copysign(1,s['toff'][0])*(e+2.5)),ys[0],5.,'side',[0]); slab(f'{sid}-1',s,trk(s,1)-s['r']*(math.copysign(1,s['toff'][1])*(e+2.75)),ys[1],5.5,'side',[1])
    elif s['kind']=='side':
        w=5. if p.id not in LRT else 3.5
        for k in(0,1): q=1 if s['toff'][k]>0 else -1; slab(f'{sid}-{0 if q*(1 if s["r"]@s0["r"]>0 else -1)<0 else 1}',s,s['m']+s['r']*(q*(gp/2+e+w/2)),ys[k],w,'side',[k] if (pid,g)!=('BPL','bukit-panjang') else [0,1])
    else:
        w=7.; sd=side_sign(s0)*(1 if s['r']@s0['r']>0 else -1); hi=0 if ys[0]>=ys[1] else 1
        for k in(0,1): slab(f'{sid}-{0 if k==hi else 1}',s,s['m']+s['r']*(s['toff'][k]+sd*(e+w/2)),ys[k],w,'side',[k],stacked=True)
for g,l in sidings.items():                             # middle tracks through a platform, for the record: plan from OSM, height of the platform track
    for pid,i in l:
        w=[q for q in OSMT if q[0]==i][0][2]; P,_=resamp(np.array(w.coords),10.); t=paths[pid].tr[0]; j=cKDTree(t['F']).query(P)[1]
        out['stations'][g].setdefault('middleTracks',[]).append([[r2(a),r2(b),r2(t['y'][k]),int(t['k'][k])] for (a,b),k in zip(P,j)])
FX={}
for j in facts.values():
    for g,r in j.items(): FX.setdefault(g,set()).update(str(e['code']) for e in r.get('exits') or [])
near4=lambda x,z:[(min([math.hypot(a['x']-x,a['z']-z) for a in S['platforms']]),g) for g,S in out['stations'].items() if S['platforms']]
for g,S in out['stations'].items():
    S['platforms'].sort(key=lambda q:S['lines'].index(q['line'])); P=S['platforms']; main=[q for q in P if q['line']==S['lines'][0]]; main=[q for q in main if q['path']==main[0]['path']]
    S['x']=r2(np.mean([q['x'] for q in main])); S['z']=r2(np.mean([q['z'] for q in main])); S['yaw']=main[0]['yaw']; S['ground']=main[0]['ground']
    seen=set(); have={c for c,*_ in EX.get(g,[])}
    for r,x,z in OE:                                    # exits newer than LTA's file: taken from OpenStreetMap when the researched exit list has the letter too
        if r and r not in have and r in FX.get(g,()) and min(math.hypot(a['x']-x,a['z']-z) for a in P)<330 and g==min(near4(x,z),key=lambda q:q[0])[1]: EX.setdefault(g,[]).append((r,x,z,False,'osm'))
    if g=='tanah-merah' and {'1','2'}<={e[0] for e in EX[g]}: EX[g]=[e for e in EX[g] if e[0] not in('A','B')]      # renumbered in 2025; LTA's file still has the letters
    for c,x,z,l,*o in sorted(EX.get(g,[])):
        k=(c,round(x/4),round(z/4))
        if k in seen: continue
        seen.add(k); e=dict(code=c,x=r2(x),z=r2(z),ground=r2(ground(np.array([x]),np.array([z]))[0]))
        if l: e['lrt']=True
        if o: e['source']='osm'
        S['exits'].append(e)
out['meta']['services']=[dict(line='CC',name='Loop',legs=[['CC',0]]),dict(line='CC',name='Loop, other way',legs=[['CC',1]]),
 dict(line='CC',name='Dhoby Ghaut - Prince Edward Road (weekday peaks)',legs=[['CE',0],['CC',0,'promenade','prince-edward-road']]),
 dict(line='CC',name='Dhoby Ghaut - Stadium (other times)',legs=[['CE',0],['CC',0,'promenade','stadium']]),
 dict(line='EW',name='Changi Airport branch shuttle',legs=[['CG',0]]),dict(line='BP',name='A',legs=[['BP',0],['BPL',1],['BP',1]]),dict(line='BP',name='B',legs=[['BP',0],['BPL',0],['BP',1]])]
from sengkang_stops import apply_sengkang_stops
apply_sengkang_stops(out)
json.dump(out,open(f'{D}/network.json','w'),separators=(',',':'),ensure_ascii=False)
print('stations',len(out['stations']),'exits',sum(len(s['exits']) for s in out['stations'].values()),'KB',os.path.getsize(f'{D}/network.json')//1024)
for p in paths.values(): print(p.id,'moved by smoothing, max m',[round(t['move'],1) for t in p.tr],'gaps',[f"{s['slug']}:{s['gap']:.1f}{s['kind'][0]}" + (f"!{s['dev']:.1f}" if s['dev']>2.5 else '') for s in p.sta])
print(*report,sep='\n')
