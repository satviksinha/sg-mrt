"""HDB's register of its blocks (data/raw/gov/hdb.csv, data.gov.sg) against the map: which mapped blocks are not there yet.
OpenStreetMap often draws a new estate as finished flats while it is still a building site. A lettered block that is tagged HDB, is not in the
register and is not explained by a mistyped street is left out, like everything the map itself marks as under construction. The other way round, a block
the map still calls a construction site is built when the register has it.
  .venv/bin/python tools/hdb.py        lists what is left out and what is added"""
import os,sys,csv,re,math,pickle,collections as C
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from ground import X
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','raw')
AB=dict(AVENUE='AVE',STREET='ST',ROAD='RD',BUKIT='BT',NORTH='NTH',SOUTH='STH',CENTRAL='CTRL',CRESCENT='CRES',DRIVE='DR',LORONG='LOR',JALAN='JLN',UPPER='UPP',CLOSE='CL',TANJONG='TG',PLACE='PL',TERRACE='TER',GARDENS='GDNS',GARDEN='GDN',SQUARE='SQ',SAINT='ST',KAMPONG='KG',PARK='PK',COMMONWEALTH="C'WEALTH",MARKET='MKT',HEIGHTS='HTS')
ab=lambda s:' '.join(AB.get(q,q) for q in (s or '').upper().replace('.','').split())
HDB={(r['blk_no'].upper(),r['street'].upper().replace('.','')):r for r in csv.DictReader(open(f'{D}/gov/hdb.csv'))}
def block(t): return HDB.get(((t.get('addr:housenumber') or '').upper().replace(' ',''),ab(t.get('addr:street'))))
def area(o):
    p=[X(c) for c in o]; return abs(sum(p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1] for i in range(len(p))))/2
def check(bld):
    """-> (ids of mapped blocks that are not built yet, their rows, ids of 'construction' that the register has as finished)"""
    byn=C.defaultdict(list); [byn[n].append(s) for n,s in HDB]; pos=C.defaultdict(list); seen=set(); L=[]
    for i,t,r in bld:
        s=ab(t.get('addr:street')); x,z=X(r[0][0][0]); n=(t.get('addr:housenumber') or '').upper().replace(' ','')
        if s: pos[s].append((x,z))
        for q in re.split('[;,/]',n):
            if (q,s) in HDB: seen.add((q,s))
        L.append((i,t,r,n,s,x,z))
    near=lambda s,x,z,m: any(math.hypot(a-x,b-z)<m for a,b in pos.get(s,()))
    out={}; rest=[]; done={i for i,t,r,*_ in L if t.get('building')=='construction' and block(t)}
    for i,t,r,n,s,x,z in L:
        if (t.get('residential') or '').lower()!='hdb' or t.get('building') in('construction','no') or (n,s) in HDB or not re.match(r'\d+[A-Z]?$',n): continue
        lv=int((re.match(r'\d+',t.get('building:levels') or '0') or [0])[0]); m=re.search(r'\d+[A-Z]?',t.get('name') or '')
        A=[q for q in byn[n] if (n,q) not in seen]
        if m and (m.group(),s) in HDB or any(near(q,x,z,900) for q in A): continue
        if any(q not in pos for q in A): rest.append((i,n,s,x,z)); continue # that street is nowhere on the map: only its neighbours can tell
        if n[-1].isalpha() and not 0<lv<4 and area(r[0][0])>=250: out[i]=(s,n,lv,round(x),round(z))
        else: rest.append((i,n,s,x,z))
    for i,n,s,x,z in rest:  # the car park and shelters of the same site, and blocks beside the ones above
        if any(q[0]==s and re.match(r'\d+',q[1]).group()==re.match(r'\d+',n).group() and math.hypot(q[3]-x,q[4]-z)<250 for q in list(out.values())): out[i]=(s,n,0,round(x),round(z))
    return set(out),sorted(out.values()),done
if __name__=='__main__':
    a,rows,b=check(pickle.load(open(f'{D}/osm/world.pkl','rb'))['bld']); g=C.defaultdict(list); [g[q[0]].append(q[1]) for q in rows]
    print(len(a),'mapped blocks not built yet'); [print(' ',s,' '.join(v)) for s,v in sorted(g.items())]; print(len(b),'sites the register has as finished blocks')
