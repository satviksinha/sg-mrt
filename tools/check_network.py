"""Proves data/network.json. Writes docs/notes/network-check.txt. FAIL lines need a reason in that file or a fix."""
import json,os,sys,math,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from net_spec import *
from shapely.geometry import LineString,Point
from shapely.strtree import STRtree
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); n=json.load(open(f'{D}/data/network.json')); out=[]; bad=[]
def say(*a): out.append(' '.join(str(x) for x in a))
def test(ok,*a):
    say('  ok  ' if ok else '  FAIL',*a)
    if not ok: bad.append(' '.join(str(x) for x in a))
# route length in km, terminus to terminus, from operator or encyclopedia pages; loops are one lap. None = nothing published for that piece
KM={'NS':(45,'published 45 km'),'EW':(49,'57.2 km line less the 6.4 km branch, about 50'),'CG':(6.4,'published 6.4'),'NE':(21.6,'20 km + 1.6 km to Punggol Coast'),'CC':(38,'40 km with the Dhoby Ghaut arm'),'CE':(2.2,None),
 'DT':(44,'41.9 km + 2.2 km'),'TE':(43,'43 km full line with TE32 left out'),'BP':(None,None),'BPL':(None,None),'SE':(None,None),'SW':(None,None),'PE':(None,None),'PW':(None,None)}
LRT={'BP','BPL','SE','SW','PE','PW'}
P={}
for lid,L in n['lines'].items():
    for p in L['paths']: P[p['id']]=dict(p,line=lid,T=[np.array(t) for t in p['tracks']])
def cum(t): return np.r_[0,np.cumsum(np.hypot(*np.diff(t[:,:2],axis=0).T))]
say('MRT and LRT network check'); say('stations',len(n['stations']),'exits',sum(len(s['exits']) for s in n['stations'].values()))
for pid,ln,st,loop,rel,plen in PATHS:
    p=P[pid]; want=[slug(x) for _,x in st]; codes=[c for c,_ in st]
    if pid=='BPL': want.append('bukit-panjang'); codes.append('BP6'); loop=False
    say(); say(f'== {pid} ({ln}) {len(p["stations"])} stations')
    test(p['stations']==want and p['codes']==codes,f'{pid} station list and order match the official codes')
    test(p['loop']==loop,pid,'loop flag',p['loop'])
    for k,t in enumerate(p['T']):
        s=cum(t); d=np.diff(s); h=np.unwrap(np.arctan2(*np.diff(t[:,:2],axis=0).T[::-1])); turn=np.abs(np.diff(h)); rad=((d[1:]+d[:-1])/2)/np.maximum(turn,1e-6); i=int(rad.argmin())
        lim=22 if pid in LRT else 140
        test(d.max()<=15.6 and d.min()>.5,f'{pid} track {k}: {len(t)} points, spacing {d.min():.1f} to {d.max():.1f} m')
        test(turn.max()<(.45 if pid in LRT else .09),f'{pid} track {k}: largest turn at one point {math.degrees(turn.max()):.2f} deg')
        test(rad[i]>=lim,f'{pid} track {k}: tightest radius {rad[i]:.0f} m at ({t[i+1][0]:.0f},{t[i+1][1]:.0f})')
        g=np.abs(np.diff(t[:,2])/d); i=int(g.argmax()); test(g.max()<=(.0605 if pid in LRT else .0355),f'{pid} track {k}: steepest grade {100*g.max():.2f} % at ({t[i][0]:.0f},{t[i][1]:.0f})')
        c=np.abs(np.diff(np.diff(t[:,2])/d)); test(c.max()<(.025 if pid in LRT else .02),f'{pid} track {k}: largest change of grade at one point {100*c.max():.2f} %')
        if p['loop']: test(np.hypot(*(t[0,:2]-t[-1,:2]))<.02 and abs(t[0,2]-t[-1,2])<.03,f'{pid} track {k}: loop closes')
        S=np.array(p['stops'][k]); test(len(S)==len(want) and (np.diff(S)>0).all() and S[0]>=0 and S[-1]<=s[-1],f'{pid} track {k}: {len(S)} stops in order, 0 <= d <= length')
        km=(s[-1] if p['loop'] else S[-1]-S[0])/1000; ref,why=KM[pid]
        if why: test(abs(km-ref)/ref<.06,f'{pid} track {k}: {km:.2f} km terminus to terminus, published about {ref} ({why})')
        else: say(f'       track {k}: {km:.2f} km')
        w=0;who='';lev=0
        for q,v in zip(p['stations'],S):
            two=[a for a in n['stations'][q]['platforms'] if a['path']==pid and a.get('stacked')]
            if two and k==0: ys_=sorted({a['y'] for a in two}); test(len(ys_)==2 and ys_[1]-ys_[0]>5,f'{pid} {q}: two levels, rail at {ys_[0]} and {ys_[-1]}')
            x,z,y=[np.interp(v,s,t[:,i]) for i in range(3)]; pl=[a for a in n['stations'][q]['platforms'] if a['path']==pid and k in a['tracks']]
            if not pl: test(False,f'{pid} track {k}: no platform at {q}'); continue
            if pid=='BPL' and q=='bukit-panjang': pl=[min(pl,key=lambda a:abs(abs((x-a['x'])*-math.sin(a['yaw'])+(z-a['z'])*math.cos(a['yaw']))-a['width']/2-a['edge']))]      # the loop leaves from one side and comes back on the other
            for a in pl:
                r=(-math.sin(a['yaw']),math.cos(a['yaw'])); u=(r[1],-r[0]); o=(x-a['x'])*r[0]+(z-a['z'])*r[1]; al=(x-a['x'])*u[0]+(z-a['z'])*u[1]; e=max(abs(abs(o)-a['width']/2-a['edge']),abs(al))
                if e>w: w,who=e,q
                lev=max(lev,abs(y-a['y']))
                m=(s>v-a['length']/2)&(s<v+a['length']/2); 
                if m.any(): lev=max(lev,np.ptp(t[m,2]))
        test(w<.35,f'{pid} track {k}: stop against its platform (edge distance and centre), worst {w:.2f} m at {who or "-"}'); test(lev<.12,f'{pid} track {k}: level through platforms, worst {lev:.2f} m')
say(); say('== crossings in plan between different tracks')
seg=[];own=[]
for pid,p in P.items():
    for k,t in enumerate(p['T']):
        for i in range(len(t)-1): seg.append(LineString(t[i:i+2,:2])); own.append((pid,k,i))
tree=STRtree(seg); A,B=tree.query(seg,predicate='intersects'); worst={}; cnt=0
fam=[{'CC','CE'},{'EW','CG'},{'BP','BPL'},{'SE','SW'},{'PE','PW'}]; skipped=0
from scipy.spatial import cKDTree
KT={(pid,k):cKDTree(t[:,:2]) for pid,p in P.items() for k,t in enumerate(p['T'])}
for a,b in zip(A,B):
    if a>=b or own[a][:2]==own[b][:2]: continue
    q=seg[a].intersection(seg[b])
    if q.geom_type!='Point': continue
    (p1,k1,i),(p2,k2,j)=own[a],own[b]; t1,t2=P[p1]['T'][k1],P[p2]['T'][k2]; f1=seg[a].project(q)/seg[a].length; f2=seg[b].project(q)/seg[b].length
    y1=t1[i,2]*(1-f1)+t1[i+1,2]*f1; y2=t2[j,2]*(1-f2)+t2[j+1,2]*f2; s=abs(y1-y2)
    if ({p1,p2} in fam) and s<.3:                         # the same rails, or a junction, if they run together for 60 m near by; else a missed flyover
        near=LineString(t2[max(0,j-9):j+10,:2]); m=[near.distance(Point(*q_)) for q_ in t1[max(0,i-9):i+10,:2]]
        if sum(d<1.3 for d in m)>=4: skipped+=1; continue
    if p1==p2 and p1 in('BPL','CG') and s<1.5: skipped+=1; continue
    cnt+=1; need=7 if t1[i,3]==0 and t2[j,3]==0 else 6; key=tuple(sorted((p1,p2))); 
    if s<need-.05: test(False,f'{p1}/{k1} over/under {p2}/{k2} at ({q.x:.0f},{q.y:.0f}): {s:.2f} m apart, want {need}')
    if s<worst.get(key,(99,))[0]: worst[key]=(s,q.x,q.y,p1 if y1>y2 else p2)
say(f'  {cnt} crossings, {skipped} junctions between paths of the same line skipped')
for k,v in sorted(worst.items()): say(f'       {k[0]:>3} x {k[1]:<3} least {v[0]:5.2f} m at ({v[1]:.0f},{v[2]:.0f}), upper {v[3]}')
say(); say('== depth and height against the ground'); 
from ground import ground
for pid,p in P.items():
    for k,t in enumerate(p['T'][:2]):
        g=ground(t[:,0],t[:,1]); h=t[:,2]-g; m0,m2=t[:,3]==0,t[:,3]==2; s=cum(t)
        o=np.where(t[:,3]!=0)[0]; tun=[i for i in np.where(m0)[0] if not len(o) or np.abs(s[o]-s[i]).min()>300]; e=np.where(t[:,3]!=2)[0]; via=[i for i in np.where(m2)[0] if not len(e) or np.abs(s[e]-s[i]).min()>400]
        if len(tun): i=tun[int(np.argmax(h[tun]))]; test(h[tun].max()<-4,f'{pid}/{k}: tunnel rail between {h[tun].min():.1f} and {h[tun].max():.1f} m against the street, shallowest at ({t[i][0]:.0f},{t[i][1]:.0f})')
        if len(via): i=via[int(np.argmin(h[via]))]; test(h[via].min()>4. and h[via].max()<25,f'{pid}/{k}: viaduct rail {h[via].min():.1f} to {h[via].max():.1f} m above the street, median {np.median(h[via]):.1f}, lowest at ({t[i][0]:.0f},{t[i][1]:.0f})')
say(); say('== exits')
for g,s in n['stations'].items():
    far=[(e['code'],round(min(math.hypot(e['x']-a['x'],e['z']-a['z']) for a in s['platforms']))) for e in s['exits']]; f=[q for q in far if q[1]>400]
    c=[e['code']+('L' if e.get('lrt') else '') for e in s['exits']]; dup=sorted({x for x in c if c.count(x)>1})
    if not s['exits']: test(False,g,'has no exits')
    elif f: test(False,g,'exits further than 400 m from its platforms',f)
    say('      ',g,len(s['exits']),' '.join(c),('repeated codes '+' '.join(dup)) if dup else '')
say(); say('== platforms that are a guess'); gs=[f"{g}/{a['path']}" for g,s in n['stations'].items() for a in s['platforms'] if a.get('guess')]; say('  ',len(set(gs)),', '.join(sorted(set(gs))))
say(); say(f'{len(bad)} checks failed'); 
for b in bad: say('  -',b)
R=f'{D}/docs/notes/network-check-reasons.txt'
if os.path.exists(R): say(); say(open(R).read().rstrip())
open(f'{D}/docs/notes/network-check.txt','w').write('\n'.join(out)+'\n'); print(f'{len(bad)} failed'); print(*bad,sep='\n')
