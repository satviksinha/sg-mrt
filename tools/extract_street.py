"""One more pass over the OpenStreetMap extract, for tools/build_street.py: everything a person sees on foot near a station exit.
  data/raw/osm/street.pkl   ways (id, tags, node ids, coords), nodes (id, lon, lat, tags), areas (tags, rings)"""
import osmium,pickle,os,json,math
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data'); import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from geo import LA, LO, MX, MY; C=125
net=json.load(open(f'{R}/network.json')); near=set()
for s in net['stations'].values():
    for e in s['exits']:
        i,j=int(e['x']//C),int(e['z']//C)
        for a in range(-4,5):
            for b in range(-4,5): near.add((i+a,j+b))
cell=lambda lon,lat:(int(((lon-LO)*MX)//C),int((-(lat-LA)*MY)//C))
HW={'motorway','trunk','primary','secondary','tertiary','motorway_link','trunk_link','primary_link','secondary_link','tertiary_link','residential','unclassified','living_street','service','busway','footway','path','steps','cycleway','pedestrian'}
class H(osmium.SimpleHandler):
    def __init__(s): super().__init__(); s.w=[];s.n=[];s.a=[]
    def node(s,n):
        t=n.tags
        if len(t) and ('highway' in t or 'natural' in t or 'amenity' in t or 'shop' in t or 'barrier' in t or 'crossing' in t) and cell(n.location.lon,n.location.lat) in near: s.n.append((n.id,n.location.lon,n.location.lat,dict(t)))
    def way(s,w):
        t=w.tags; h=t.get('highway'); b=t.get('barrier')
        if not(h in HW or b or t.get('natural')=='tree_row' or t.get('amenity')=='bicycle_parking' or t.get('covered')=='yes'): return
        c=[(n.lon,n.lat) for n in w.nodes if n.location.valid()]
        if len(c)==len(w.nodes) and any(cell(*q) in near for q in c): s.w.append((w.id,dict(t),[n.ref for n in w.nodes],c))
    def area(s,a):
        t=a.tags; k=t.get('highway') in('pedestrian','footway') or t.get('place')=='square' or t.get('amenity') in('parking','bicycle_parking','shelter','bus_station','marketplace') or t.get('landuse') in('grass','commercial','retail','industrial','construction','village_green','plaza') or t.get('leisure') in('playground','garden','pitch','fitness_station','track') or t.get('area:highway') or t.get('natural') in('grassland','scrub') or t.get('man_made')=='bridge' or 'building' in t
        if not k: return
        o=[([(n.lon,n.lat) for n in r],[[(n.lon,n.lat) for n in i] for i in a.inner_rings(r)]) for r in a.outer_rings()]
        if any(cell(*q) in near for r,_ in o for q in r): s.a.append((dict(t),o))
h=H(); h.apply_file(f'{R}/raw/osm/msb.osm.pbf',locations=True,idx='flex_mem'); pickle.dump(dict(ways=h.w,nodes=h.n,areas=h.a),open(f'{R}/raw/osm/street.pkl','wb')); print(len(h.w),len(h.n),len(h.a))
