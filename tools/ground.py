"""Bare ground height over Singapore, from the Copernicus 30 m surface model.
The radar saw roofs and treetops, so: cells under buildings are dropped and filled from their neighbours, wooded cells
come down by the canopy, the lower quartile of each neighbourhood is kept, then it is smoothed. Sea is 0, land at least 2.5 m.
ground(x,z) -> metres above sea level in the model's axes."""
import numpy as np,os,pickle,math,tifffile
import scipy.ndimage as nd
from PIL import Image,ImageDraw
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,'..','data','raw')
import sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from geo import MX,MY,LO,LA
def X(p): return ((p[0]-LO)*MX,-(p[1]-LA)*MY)
C=30.; X0,Z0,X1,Z1=-30000.,-19000.,33000.,24500.
NX,NZ=int((X1-X0)/C)+1,int((Z1-Z0)/C)+1
CACHE=f'{R}/terrain/ground.npz'; CANOPY=9.
# places the radar pass caught as building sites or soil heaps: (x,z,radius,street level) fixed from the station's own records
PATCH=[(10100.,-6950.,650.,6.)]   # Punggol Coast: soil heaps during the radar pass; 6 m is a guess from the shore and streets around it
def raster(polys,s=3):
    im=Image.new('L',(NX*s,NZ*s)); d=ImageDraw.Draw(im); f=lambda c:[((p[0]-X0)/C*s+s/2,(p[1]-Z0)/C*s+s/2) for p in c]
    for o,hs in polys:
        if len(o)>2:
            d.polygon(f(o),fill=1)
            for h in hs:
                if len(h)>2: d.polygon(f(h),fill=0)
    return np.asarray(im,float).reshape(NZ,s,NX,s).mean((1,3))
def coast_polys():
    """Land as shapely polygons in model axes, stitched from the coastline ways (land on the left)."""
    from shapely.geometry import Polygon,LineString,box,Point
    from shapely.ops import polygonize,unary_union
    w=pickle.load(open(f'{R}/osm/world.pkl','rb'))['coast']
    B=box(X0-3000,Z0-3000,X1+3000,Z1+3000)
    ls=[LineString([X(p) for p in c]) for _,_,c in w if len(c)>1]; ls=[l for l in ls if l.intersects(B)]
    u=unary_union([l.intersection(B) for l in ls]+[B.exterior]); land=[]
    # a face is land when most coast edges on its rim have it on their left; in model axes (z down) left is the right-hand side
    from shapely.strtree import STRtree
    faces=list(polygonize(u)); t=STRtree(faces); sc=np.zeros(len(faces))
    for l in ls:
        c=list(l.coords)
        for a,b in zip(c,c[1:]):
            dx,dz=b[0]-a[0],b[1]-a[1]; n=math.hypot(dx,dz)
            if n<.5: continue
            m=((a[0]+b[0])/2,(a[1]+b[1])/2); e=.4
            for s,q in((1,Point(m[0]+dz/n*e,m[1]-dx/n*e)),(-1,Point(m[0]-dz/n*e,m[1]+dx/n*e))):
                for i in t.query(q,predicate='within'): sc[i]+=s*n
    return [f for f,s in zip(faces,sc) if s>0]
def build():
    A=np.concatenate([tifffile.imread(f'{R}/terrain/cop_{e}.tif') for e in('E103','E104')],1)
    gx,gz=np.meshgrid(X0+np.arange(NX)*C,Z0+np.arange(NZ)*C)
    h=nd.map_coordinates(A,[(2-(LA-gz/MY))*3600-.5,(LO+gx/MX-103)*3600-.5],order=1,mode='nearest')
    w=pickle.load(open(f'{R}/osm/world.pkl','rb'))
    b=raster([([X(p) for p in o],[[X(p) for p in q] for q in hs]) for _,_,r in w['bld'] for o,hs in r])
    f=raster([([X(p) for p in o],[[X(p) for p in q] for q in hs]) for _,t,r in w['areas'] if t.get('natural')=='wood' or t.get('landuse')=='forest' for o,hs in r])
    land=raster([(list(p.exterior.coords),[list(i.coords) for i in p.interiors]) for p in coast_polys()])
    L=land>.5; h=h-CANOPY*nd.gaussian_filter(f,.7)*np.clip((h-3)/CANOPY,0,1)
    ok=(b<.12)&L
    def fill(v,m,s):  # weighted mean of the good cells around
        a=nd.gaussian_filter(np.where(m,v,0.),s); c=nd.gaussian_filter(m.astype(float),s); return a,c
    v=np.where(ok,h,0.); out=h.copy(); a1,c1=fill(h,ok,2); a2,c2=fill(h,ok,6)
    out=np.where(ok,h,np.where(c1>.05,a1/np.maximum(c1,1e-6),a2/np.maximum(c2,1e-6)))
    out=np.where(L,np.where(ok,out,np.minimum(out,h)),np.nan)
    q=np.where(L,out,1e3); q=nd.percentile_filter(q,25,size=5); q=np.where(q>900,np.where(L,out,0),q)
    a,c=fill(q,L,1.4); q=np.where(L,np.maximum(a/np.maximum(c,1e-6),2.5),0)
    for x,z,r,y in PATCH:
        k=np.clip(1.5-np.hypot(gx-x,gz-z)/r,0,1); k=k*k*(3-2*k); q=np.where(L,q*(1-k)+y*k,q)
    np.savez_compressed(CACHE,h=q.astype('f4'),land=L,build=b.astype('f4'))
    return q
_h=None
def load():
    global _h
    if _h is None: _h=np.load(CACHE)['h'].astype(float) if os.path.exists(CACHE) else build()
    return _h
def ground(x,z):
    h=load(); return nd.map_coordinates(h,[(np.ravel(z)-Z0)/C,(np.ravel(x)-X0)/C],order=1,mode='nearest').reshape(np.shape(x))
if __name__=='__main__':
    build(); 
    for n,lo,la in [('Bukit Timah peak 163',103.7764,1.3547),('Raffles Pl',103.8515,1.2840),('Tuas Link',103.6369,1.3404),('Changi Apt',103.9884,1.3574),('Tampines',103.945,1.3535),('AMK',103.8495,1.3699),('Bukit Batok',103.7496,1.3490),('Bukit Panjang',103.7615,1.3786),('Punggol Coast',103.9105,1.4150),('Woodlands N',103.7850,1.4482),('Marina South Pier',103.8632,1.2711),('MacRitchie water',103.83,1.343),('Fort Canning',103.8465,1.2945),('Buona Vista',103.79,1.3072),('JB Senai side',103.75,1.49)]:
        x,z=X((lo,la)); print(n,round(float(ground(np.array([x]),np.array([z]))[0]),1))
    h=load(); h=h/np.max(h)*255; Image.fromarray(h.astype('u1')).save(f'{R}/terrain/ground.png')
