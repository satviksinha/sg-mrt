"""One pass over the OpenStreetMap extract: keeps what the two builders need in data/raw/osm/*.pkl
  rail.pkl   every railway way + rail nodes + route relations + station/platform areas
  world.pkl  coast, water, parks, roads, buildings inside the box"""
import osmium,pickle,os,sys
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','raw','osm')
W,S,E,N=103.55,1.13,104.12,1.52
SRC=f'{R}/msb.osm.pbf'
def inside(ns): return any(W<=n[0]<=E and S<=n[1]<=N for n in ns)
ROADS={'residential','unclassified','living_street','tertiary_link','motorway','trunk','primary','secondary','tertiary','motorway_link','trunk_link','primary_link','secondary_link'}
class H(osmium.SimpleHandler):
    def __init__(s): super().__init__(); s.rail=[];s.nodes=[];s.rel=[];s.coast=[];s.roads=[];s.areas=[];s.bld=[];s.plat=[]
    def node(s,n):
        t=n.tags
        if ('railway' in t or 'public_transport' in t) and W<=n.location.lon<=E and S<=n.location.lat<=N: s.nodes.append((n.id,n.location.lon,n.location.lat,dict(t)))
    def way(s,w):
        t=w.tags
        try: g=lambda:[(n.lon,n.lat) for n in w.nodes]
        except Exception: return
        if 'railway' in t or 'disused:railway' in t or 'construction:railway' in t:
            c=g()
            if inside(c): s.rail.append((w.id,dict(t),[n.ref for n in w.nodes],c))
        if t.get('natural')=='coastline':
            c=g(); s.coast.append((w.id,[n.ref for n in w.nodes],c))
        if t.get('highway') in ROADS:
            c=g()
            if inside(c): s.roads.append((w.id,dict(t),c))
    def relation(s,r):
        t=r.tags
        if t.get('type') in('route','route_master') and t.get('route',t.get('route_master')) in('subway','light_rail','train','monorail'):
            s.rel.append((r.id,dict(t),[(m.type,m.ref,m.role) for m in r.members]))
        if t.get('public_transport') in('stop_area','stop_area_group'): s.rel.append((r.id,dict(t),[(m.type,m.ref,m.role) for m in r.members]))
    def area(s,a):
        t=a.tags
        def rings():
            o=[]
            for r in a.outer_rings():
                p=[(n.lon,n.lat) for n in r]; o.append((p,[[(n.lon,n.lat) for n in i] for i in a.inner_rings(r)]))
            return o
        def ok():
            for r in a.outer_rings():
                for n in r: return W<=n.lon<=E and S<=n.lat<=N
        if t.get('railway') in('platform','station') or t.get('public_transport') in('platform','station') or t.get('station') or t.get('building')=='train_station':
            if ok(): s.plat.append((a.orig_id(),a.from_way(),dict(t),rings()))
        if ('building' in t or 'building:part' in t):
            if ok(): s.bld.append((a.orig_id(),dict((k,t[k]) for k in('building','building:part','height','building:levels','name','min_height','building:min_level','location','layer','addr:housenumber','addr:street','roof:shape','roof:height','building:colour','amenity','residential','roof:levels') if k in t),rings()))
        elif t.get('natural') in('water','wood','wetland','beach','scrub','heath','grassland') or t.get('landuse') in('forest','reservoir','grass','recreation_ground','golf_course','cemetery','military') or t.get('leisure') in('park','nature_reserve','golf_course') or t.get('waterway')=='riverbank' or t.get('aeroway') in('aerodrome','runway','apron') or t.get('place') in('island','islet'):
            if ok(): s.areas.append((a.orig_id(),dict((k,t[k]) for k in('natural','landuse','leisure','waterway','aeroway','place','name','water','layer','intermittent') if k in t),rings()))
h=H(); h.apply_file(SRC,locations=True,idx='flex_mem')
pickle.dump(dict(rail=h.rail,nodes=h.nodes,rel=h.rel,plat=h.plat),open(f'{R}/rail.pkl','wb'))
pickle.dump(dict(coast=h.coast,roads=h.roads,areas=h.areas,bld=h.bld),open(f'{R}/world.pkl','wb'))
print({k:len(getattr(h,k)) for k in('rail','nodes','rel','plat','coast','roads','areas','bld')})
