"""Rail heights for all tracks at once: one quadratic program.
 stays near the wanted height (stations strongly, viaducts at their usual clearance, tunnels only loosely),
 level through platforms, grade and vertical-curve limits, tunnels stay under cover away from portals,
 and any two tracks that cross in plan are kept apart (7 m between tunnels, 6.5 m between viaducts)."""
import numpy as np,scipy.sparse as sp,osqp,json,os,re
import scipy.ndimage as nd
from scipy.spatial import cKDTree
KN=15.                       # knot spacing, metres
# rail level against the street when no fact exists yet: by line, then the odd ones out (guess)
DEEP={'NS':-15,'EW':-14,'NE':-18,'CC':-18,'CE':-18,'DT':-20,'TE':-22,'CG':-16}
UP={'NS':9,'EW':9.5,'CG':10}
SEP_T,SEP_V=7.,6.6
# where the facts give a level but no depth
LEVEL={'B1':-9.5,'B2':-15.5,'B3':-21.5,'B4':-27.5,'B5':-33.5,'B6':-43}
# two platforms one above the other: (path, station) -> rail level of track 0 and track 1. Which is on top comes from the platform
# lists in data/facts (letters and directions per level); the figures are the ones in the facts' notes, else the level table
STACK={('NS','city-hall'):(-21,-15),('EW','city-hall'):(-15,-21),('NS','raffles-place'):(-23,-17),('EW','raffles-place'):(-23,-17),('EW','gul-circle'):(21,14),
 ('CC','promenade'):(-24,-14),('CE','promenade'):(-24,-14),('CC','prince-edward-road'):(-23,-30),('CC','bayfront'):(-20,-14),('DT','bayfront'):(-14,-20),('DT','promenade'):(-36,-42),('DT','stevens'):(-10,-31),
 ('TE','napier'):(-12,-24),('TE','maxwell'):(-24.5,-31),('TE','shenton-way'):(-31.5,-38),('TE','marina-bay'):(-33.5,-40),('TE','katong-park'):(-20,-26.8),('TE','tanjong-katong'):(-18.4,-25)}
# the lower platform's depth is published for these, the upper one is a storey higher (estimate)
PUB_STACK={('CC','prince-edward-road'),('DT','promenade'),('TE','maxwell'),('TE','shenton-way'),('TE','marina-bay'),('TE','katong-park'),('TE','tanjong-katong')}
# (path,slug): rail level that the facts give under another line's record
FIX={('TE','caldecott'):-35.}
# Outram Park: LTA lists the TEL platform on B2, the floor of the EWL's, and OpenStreetMap draws its escalators from the hall as long as the EWL's (11.9 and 12.3 m), so both platforms lie equally deep
# (estimate, like the EWL's). The TEL tunnels run directly under the EWL's and over the NEL's (contract T222 paper, Taylor & Francis 9780429424441 ch. 583): that is west of the station, 300 to 800 m out
# Stevens: the TEL runs between the two DTL tracks, which lie one above the other, and a level walk from the lower DTL platform ends in a hall one floor below the TEL platform (landtransportguru.net and stills
# of a film). So 34.2 m, the published depth of the station, is taken for that lowest floor with its slab, not for the TEL's rails
# Orchard: the walk to the NSL goes down from both platforms to a floor below them, and long escalators climb from it straight onto the TEL platform (film). So the published 30 m is taken for that floor
EST={('TE','outram-park'):-13.,('TE','stevens'):-23.6,('TE','orchard'):-21.6}
# estimates held as firmly as a published depth, because something else in the station fixes them
FIRM={('TE','outram-park'),('TE','stevens'),('TE','orchard')}
# between two stations whose levels are both well backed but far apart: (path, from, to) -> steepest grade, tightest vertical curve in metres. Maxwell's lower platform is 31 m deep (published), 490 m from Outram Park's at B2
STEEP={('TE','outram-park','maxwell'):(.055,1100.)}
# a line that runs between the two tracks of another: (paths in the order of the crossing, x, z, radius) -> 1 where that track of the first path is on top, -1 where it is below. Stevens (landtransportguru.net)
BETWEEN={(('DT','TE'),620.,3501.,200.):{0:1.,1:-1.}}
NOTES=[]
def depth_of(p,s,fact,lrt,k=0):
    """Rail level against the street and where it came from: published, estimate (the facts' own estimate or the level table) or guess."""
    f=s['fact'].get('platform') or {}; v=f.get('depth'); note=f.get('note') or ''; key=(p.id,s['slug'])
    pub='published' in note and not re.search(r'(depth|height|rail)[^.;]*(guess|estimate|inferred)|(guess|estimate)[^.;]*depth|no published',note,re.I)
    ev=(s['fact'].get('evidence') or {}).get('depth')
    if ev: pub=ev=='found'
    if key in STACK:            # which track is on top and the storey between them: STACK. The level itself: the facts (city hall and raffles place give the upper one, the rest the lower)
        a=STACK[key]; hi,lo=max(a),min(a); dd=f.get('depths')
        if dd: hi,lo=max(dd.values()),min(dd.values())
        elif isinstance(v,(int,float)): hi,lo=(v,v-(hi-lo)) if key[1] in('city-hall','raffles-place') else (v+(hi-lo),v)
        return (hi if a[k]==max(a) else lo),'published' if key in PUB_STACK else 'estimate'
    if key in EST: return EST[key],'estimate'
    if key in FIX: return FIX[key],'published'
    if isinstance(v,(int,float)):
        if s['under'] and -75<v<-4 or not s['under'] and -9<v<30: return v,'published' if pub else 'estimate'
        NOTES.append(f"depth {v} of {p.id} {s['slug']} does not fit an {'underground' if s['under'] else 'above-ground'} track: ignored")
    m=re.match(r'B\d',f.get('level') or '')
    if s['under'] and m and m.group() in LEVEL: return LEVEL[m.group()],'estimate'
    if s['under']: return DEEP.get(p.id,-18),'guess'
    return (8. if lrt else UP.get(p.id,9)),'guess'
def solve(paths,LRT,fact,ground):
    T=[]; off=0
    for p in paths.values():
        for k,t in enumerate(p.tr):
            L=t['s'][-1]; n=int(round(L/KN))+1; q=np.linspace(0,L,n); h=q[1]
            x=np.interp(q,t['s'],t['F'][:,0]); z=np.interp(q,t['s'],t['F'][:,1]); kk=t['k'][np.clip(np.searchsorted(t['s'],q)-1,0,len(t['k'])-1)]
            ly=t['ly'][np.clip(np.searchsorted(t['s'],q)-1,0,len(t['ly'])-1)]
            raw=ground(x,z); md='wrap' if p.loop else 'nearest'; g=nd.gaussian_filter1d(raw,5,mode=md); gs=nd.gaussian_filter1d(raw,22,mode=md)      # gs: the lie of the land over some 300 m, which is what a viaduct follows
            T.append(dict(p=p,k=k,t=t,q=q,h=h,x=x,z=z,kk=kk,ly=ly,g=g,o=off,n=n,gs=gs)); off+=n
    N=off; lrt=lambda t:t['p'].id in LRT
    w=np.zeros(N); y0=np.zeros(N); rows=[]; lo=[]; hi=[]; soft=[]      # each row: list of (col,val); soft weight 0 = hard
    def row(c,a,b,s=0.): rows.append(c); lo.append(a); hi.append(b); soft.append(s)
    BIG=1e4
    for t in T:
        o,n,p,L=t['o'],t['n'],t['p'],t['q'][-1]; h=t['h']; kk=t['kk']; lr=lrt(t)
        e=lambda m: np.where(m)[0]
        def dist(m):          # metres to the nearest knot where m holds
            i=e(m); return np.full(n,1e9) if len(i)==0 else np.abs(np.arange(n)[:,None]-i[None,:]).min(1)*h
        d_open=dist(kk!=0); d_not2=dist(kk!=2)
        w[o:o+n]=np.where(kk==0,.002,np.where(kk==2,.012,.4)); up=8. if lr else 9.
        y0[o:o+n]=t['g']+np.where(kk==2,up*np.minimum(1,d_not2/260+.15),np.where(kk==1,.6,0)); dc=np.full(n,1e9)
        for v,s in zip(t['t']['S'],p.sta):
            if not s['under'] and depth_of(p,s,fact,lr,t['k'])[0]<-2: dc=np.minimum(dc,np.abs(t['q']-v))      # a station in an open cutting: let the cutting run down to it
        w[o:o+n]=np.where((kk==1)&(dc<420),.01,w[o:o+n])
        # tunnels: along the straight between station levels
        P=t['t']['S']; lev=[]
        for i,s in enumerate(p.sta):
            dd,src=depth_of(p,s,fact,lr,t['k']); j=int(round(P[i]/h)); v=s['street']+dd
            if s['kind']=='stacked':
                key=(p.id,s['slug'])
                if key not in STACK: NOTES.append(f'{key} is stacked but has no entry in STACK: OSM layers decide which track is on top'); v+=0. if (s['ly'][t['k']]<=s['ly'][1-t['k']]) else 7.2
                s['top']=(0 if STACK[key][0]>STACK[key][1] else 1) if key in STACK else (0 if s['ly'][0]>s['ly'][1] else 1)
            s['src_y']=src; s.setdefault('lev',{})[t['k']]=v; lev.append(v)
            half=p.plen/2+15; m=e(np.abs(t['q']-P[i])<=half)
            if p.loop: m=e(np.minimum(np.abs(t['q']-P[i]),L-np.abs(t['q']-P[i]))<=half)
            if len(m)<2: m=np.array([max(0,min(n-2,j)),max(1,min(n-1,j+1))])
            w[o+m]=6. if (p.id,s['slug']) in FIRM else {'published':6.,'estimate':.8,'guess':.3}[src]; y0[o+m]=v
            for a,b in zip(m,m[1:]):
                if b==a+1: row([(o+a,1.),(o+b,-1.)],0,0)
            t.setdefault('st',np.zeros(n,bool))[m]=True; hts=t.setdefault('hts',[]); hts.append((P[i],dd))
        u=e((kk==0)&(~t['st'])); 
        if len(u): y0[o+u]=np.interp(t['q'][u],P,lev) if not p.loop else np.interp(t['q'][u],np.r_[P[-1]-L,P,P[0]+L],[lev[-1]]+lev+[lev[0]])
        # viaducts hold the height their stations have, in between
        el=[q for q in t['hts'] if q[1]>4]
        if el: v=e((kk==2)&(~t['st'])); hh=np.interp(t['q'][v],[q[0] for q in el],[q[1] for q in el]); y0[o+v]=np.where(d_not2[v]<260,t['g'][v],t['gs'][v])+hh*np.minimum(1,d_not2[v]/260+.15)
        gr=(.055 if lr else .0315)*h; cv=h*h/(700. if lr else 2500.)
        gv=np.full(n,gr); cw=np.full(n,cv)
        for (pid,f,g_),(sg,sr) in STEEP.items():
            if pid==p.id: m=(t['q']>P[p.st.index(f)])&(t['q']<P[p.st.index(g_)]); gv[m]=sg*h; cw[m]=h*h/sr
        for i in range(n-1): row([(o+i,-1.),(o+i+1,1.)],-gv[i],gv[i])
        for i in range(1,n-1): row([(o+i-1,1.),(o+i,-2.),(o+i+1,1.)],-cw[i],cw[i],3e3)
        if p.loop: row([(o,1.),(o+n-1,-1.)],0,0); row([(o+n-2,1.),(o,-2.),(o+1,1.)],-cv,cv,3e3)
        for i in e(kk==0):
            c=6.5*min(1,d_open[i]/220)-.0; row([(o+i,1.)],-BIG,t['g'][i]-c+ (0 if c>0 else .5),200.)
        for i in e(kk==2):
            c=5.8*min(1,d_not2[i]/220); row([(o+i,1.)],t['g'][i]+c,t['g'][i]+(24 if not lr else 22),60.)
        for i in e(kk==1): row([(o+i,1.)],t['g'][i]-(7.5 if dc[i]<420 else 4.5),t['g'][i]+4,20.)
    # the two tracks of a path run level with each other unless stacked near by
    for a in T:
        if a['k']: continue
        b=[t for t in T if t['p'] is a['p'] and t['k']==1][0]; tr=cKDTree(np.c_[b['x'],b['z']]); dd,j=tr.query(np.c_[a['x'],a['z']])
        stk=np.zeros(a['n'],bool)
        for i,s in enumerate(a['p'].sta):
            if s['kind']=='stacked':
                P=a['t']['S']; l=P[i-1]+150 if i else 0; r=P[i+1]-150 if i+1<len(P) else 1e9; stk|=(a['q']>max(l,P[i]-900))&(a['q']<min(r,P[i]+900))
        for i in np.where((dd<30)&~stk)[0]: row([(a['o']+i,1.),(b['o']+j[i],-1.)],0,0,.3)
    # two lines sharing one island on each level: rails level with each other
    for g,a,b in(('city-hall','NS','EW'),('raffles-place','NS','EW'),('bayfront','DT','CC'),('jurong-east','EW','NS'),('tanah-merah','EW','CG')):
        A=[t for t in T if t['p'].id==a]; B=[t for t in T if t['p'].id==b]; ia,ib=A[0]['p'].st.index(g),B[0]['p'].st.index(g); f=lambda ts,i,k:ts[k]['o']+int(round(ts[k]['t']['S'][i]/ts[k]['h']))
        sa,sb=A[0]['p'].sta[ia],B[0]['p'].sta[ib]
        pr=[(sa['top'],sb['top']),(1-sa['top'],1-sb['top'])] if 'top' in sa and 'top' in sb else [(0,0),(1,1),(0,1)]
        for k,m in pr: row([(f(A,ia,k),1.),(f(B,ib,m),-1.)],0,0,3e3)
    for a in T:
        if a['k']: continue
        b=[t for t in T if t['p'] is a['p'] and t['k']==1][0]
        for i,s in enumerate(a['p'].sta):
            if s['kind'] in('island','side','single'): row([(a['o']+int(round(a['t']['S'][i]/a['h'])),1.),(b['o']+int(round(b['t']['S'][i]/b['h'])),-1.)],0,0)
    # crossings and joins
    from shapely.geometry import LineString
    from shapely.strtree import STRtree
    seg=[];own=[]
    for ti,t in enumerate(T):
        for i in range(t['n']-1): seg.append(LineString([(t['x'][i],t['z'][i]),(t['x'][i+1],t['z'][i+1])])); own.append((ti,i))
    tree=STRtree(seg); A,B=tree.query(seg,predicate='intersects'); X=[]
    fam=[{'CC','CE'},{'EW','CG'},{'BP','BPL'},{'SE','SW'},{'PE','PW'}]
    for a,b in zip(A,B):
        if a>=b: continue
        (ta,i),(tb,j)=own[a],own[b]
        if ta==tb: continue
        P=seg[a].intersection(seg[b])
        if P.geom_type!='Point': continue
        X.append((ta,i,seg[a].project(P)/seg[a].length,tb,j,seg[b].project(P)/seg[b].length,(P.x,P.y)))
    joined=[]
    for ta,a in enumerate(T):
        for tb,b in enumerate(T):
            if ta<tb and any(a['p'].id in f and b['p'].id in f and a['p'] is not b['p'] for f in fam) and not ({a['p'].id,b['p'].id}=={'CC','CE'} and a['k']!=b['k']):      # at Promenade the two tracks lie one above the other
                tr=cKDTree(np.c_[b['x'],b['z']]); dd,j=tr.query(np.c_[a['x'],a['z']])
                hit={}
                for i in np.where(dd<9)[0]:
                    # tangent distance: are the two lines on the same rails here?
                    jj=j[i]; u=np.array([b['x'][min(jj+1,b['n']-1)]-b['x'][max(jj-1,0)],b['z'][min(jj+1,b['n']-1)]-b['z'][max(jj-1,0)]]); u/=np.hypot(*u); r=np.array([a['x'][i]-b['x'][jj],a['z'][i]-b['z'][jj]])
                    if abs(r[0]*u[1]-r[1]*u[0])<1.3:
                        al=np.clip(r@u/b['h'],-1,1); j2=int(np.clip(jj+np.sign(al),0,b['n']-1)); hit[i]=[(a['o']+i,1.),(b['o']+jj,-(1-abs(al))),(b['o']+j2,-abs(al))]
                for i in hit:
                    lo_=i; hi_=i
                    while lo_-1 in hit: lo_-=1
                    while hi_+1 in hit: hi_+=1
                    if hi_-lo_>=(6 if a['p'].id not in('BP','BPL') else 2): row(hit[i],0,0,3e3); joined.append((ta,tb,a['x'][i],a['z'][i]))      # 90 m together: shared rails, not a crossing
    J=[(q[0],q[1]) for q in joined]; JP=np.array([(q[2],q[3]) for q in joined]) if joined else np.zeros((0,2))
    XX=[]
    for c in X:
        ta,tb=c[0],c[3]
        if {T[ta]['p'].id,T[tb]['p'].id}<={'BP','BPL'}: continue           # the junction at Bukit Panjang is on one level
        if T[ta]['p'] is T[tb]['p'] and T[ta]['p'].id=='CG': continue                                        # one shared rail at Tanah Merah
        near=[q for q,xy in zip(J,JP) if q==(min(ta,tb),max(ta,tb)) and np.hypot(xy[0]-c[6][0],xy[1]-c[6][1])<60]
        if near: continue
        XX.append(c)
    def fit(extra):
        R=rows+[e[0] for e in extra]; l=np.array(lo+[e[1] for e in extra],float); u=np.array(hi+[e[2] for e in extra],float); s=np.array(soft+[e[3] for e in extra],float)
        ii=[];jj=[];vv=[]
        for k,c in enumerate(R):
            for a,b in c: ii.append(k);jj.append(a);vv.append(b)
        sf=np.where(s>0)[0]; ns=len(sf); ii+=list(sf); jj+=list(N+np.arange(ns)); vv+=[1.]*ns
        A=sp.csc_matrix((vv,(ii,jj)),(len(R),N+ns)); d=[]
        for t in T:
            n=t['n']; a=sp.diags([1.,-3.,3.,-1.],[0,1,2,3],(n-3,n)); 
            b=sp.diags([1.,-2.,1.],[0,1,2],(n-2,n)); d.append(1.6*(b.T@b)+3.*(a.T@a))
        P=sp.block_diag([sp.block_diag(d)+sp.diags(w),sp.diags(s[sf])],format='csc'); q=np.r_[-w*y0,np.zeros(ns)]
        m=osqp.OSQP(); m.setup(sp.triu(P,format='csc')*2,q*2,A,l,u,verbose=False,eps_abs=2e-3,eps_rel=1e-5,max_iter=40000,polishing=False,rho=.1)
        r=m.solve(); print('  heights:',r.info.status,'iterations',r.info.iter,'rows',len(R)); return r.x[:N]
    y=fit([]); 
    names=lambda t:t['p'].id
    def val(c,y): 
        a,b=T[c[0]],T[c[3]]; return y[a['o']+c[1]]*(1-c[2])+y[a['o']+c[1]+1]*c[2], y[b['o']+c[4]]*(1-c[5])+y[b['o']+c[4]+1]*c[5]
    sign={}
    # one decision per crossing place (both tracks of both lines go the same way round), from the unconstrained heights, then OSM layers
    groups=[]
    for n,c in enumerate(XX):
        key=(names(T[c[0]]),names(T[c[3]]))
        for g in groups:
            if g[0]==key and np.hypot(g[1][0]-c[6][0],g[1][1]-c[6][1])<260 and key[0]!=key[1]: g[2].append(n); break
        else: groups.append([key,c[6],[n]])
    ext=[]; cross=[]
    for key,xy,ns in groups:
        df=np.mean([np.subtract(*val(XX[n],y)) for n in ns]); lay=np.mean([T[XX[n][0]]['ly'][XX[n][1]]-T[XX[n][3]]['ly'][XX[n][4]] for n in ns])
        k2=np.mean([(T[XX[n][0]]['kk'][XX[n][1]]>0)*1.-(T[XX[n][3]]['kk'][XX[n][4]]>0) for n in ns])
        up=np.sign(k2) if k2 else np.sign(df) if abs(df)>3.5 or lay==0 else np.sign(lay); why='open/tunnel' if k2 else 'station heights' if abs(df)>3.5 or lay==0 else 'OSM layer'
        for (pr,cx,cz,rad,low) in OVER:
            if pr==frozenset(key) and np.hypot(cx-xy[0],cz-xy[1])<rad: up=-1. if key[0]==low else 1.; why='researched'
        up=up or 1.; ls=[np.sign(T[XX[n][0]]['ly'][XX[n][1]]-T[XX[n][3]]['ly'][XX[n][4]]) for n in ns]; mixed=set(key)=={'NS','EW'} and min(ls)<0<max(ls) and not k2      # one line threads between the other's two levels
        if mixed: why='OSM layer, track by track'
        thread=next((v for (pr,cx,cz,rad),v in BETWEEN.items() if pr==key and np.hypot(cx-xy[0],cz-xy[1])<rad),None)
        if thread: why='researched, track by track'
        for n,l1 in zip(ns,ls):
            c=XX[n]; a,b=T[c[0]],T[c[3]]
            if mixed and l1: up=l1
            if thread: up=thread[a['k']]
            sep=SEP_T if a['kk'][c[1]]==0 and b['kk'][c[4]]==0 else SEP_V
            cc=[(a['o']+c[1],up*(1-c[2])),(a['o']+c[1]+1,up*c[2]),(b['o']+c[4],-up*(1-c[5])),(b['o']+c[4]+1,-up*c[5])]; ext.append((cc,sep+.15,BIG,2e3))
        cross.append(dict(paths=key,x=round(xy[0]),z=round(xy[1]),n=len(ns),top=key[0] if up>0 else key[1],why=why,wanted=round(float(df),1),ns=ns))
    y=fit(ext) if ext else y
    for g in cross: g['got']=round(float(min(abs(np.subtract(*val(XX[n],y))) for n in g.pop('ns'))),2)
    from scipy.interpolate import PchipInterpolator
    for t in T:
        t['t']['y']=PchipInterpolator(t['q'],y[t['o']:t['o']+t['n']])(t['t']['s'])
        if t['p'].loop: t['t']['y'][-1]=t['t']['y'][0]
    here=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','raw'); json.dump(cross,open(f'{here}/crossings.json','w'),indent=0,default=str)
    for m in sorted(set(NOTES)): print('  note:',m)
    return cross
OVER=[(frozenset({'NS','CC'}),3896,8499,220,'NS')]      # (two path ids, x, z, radius, id of the lower path). Marina Bay: Circle Line trains are at B1, North South at B2 (facts); OSM has it the other way

