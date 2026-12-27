"""Doors on the street that stand somewhere else, or look another way, than the LTA points and the planner say. Read by hand from OpenStreetMap (entrance house, mapped stairs, paths) and photos.
Run: .venv/bin/python -I tools/places.py && node tools/apply_places.mjs     (data/raw/places.json -> js/station/places.js)
The rule: the mapped entrance house, stairs and paths must agree with each other; an LTA point alone does not outweigh them; one source alone moves nothing over 60 m.
A row: station, exit, x, z, way out in degrees (0 east, 90 south), kind, why.
  kind w: the opening is in the wall of the mapped house nearest to x, z, and looks straight out of that wall    e: the opening is at x, z, looking that way    t: the top of the stairs is at x, z
  extra S: stairs only, no escalators
Not in the table because the planner finds no room: orchard-boulevard 2 and tanjong-katong 1, whose mapped houses stand right over the ticket hall of the model"""
import json, math, pickle, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ROWS = [
 # wrong place in the audit
 ('toa-payoh','A',3084.2,2185.8,1,'t','entrance node and mapped escalators from the landing below the bus interchange'),
 ('toa-payoh','B',3033.4,2185,181,'t','entrance node and mapped escalators from the same landing, the other way'),
 ('cashew','A',-6164.9,-1971,148,'w','covered walk along the south-west wall; photo shows the canopy on the road side'),
 ('beauty-world','C',-4932.5,1344.5,180,'w','house; faces Jalan Jurong Kechil (audit)'),
 ('stevens','2',671.3,3688.1,176,'w','house, path along its west wall'),
 ('rochor','A',3658.1,5359.1,-51,'w','house, path along its north-east end'),
 ('geylang-bahru','A',5744.9,3398.5,146,'w','house, path at its south-west corner; photo'),
 ('kaki-bukit','A',9985.7,1841,-27,'w','house; photo shows the steps at the end of the hall'),
 ('kaki-bukit','B',9928.6,1899,-12,'w','house, path 10 m to the east'),
 ('bedok-north','B',11056.8,1976.1,-157.3,'t','two mapped outlines: the house over the flights (24 by 17 m) and a covered hall west of it with corridors to both long sides; the map on the wall shows a door in both long sides at the west end'),
 ('bedok-north','C',10878.7,1934,-160,'w','house, path at its north-west end'),
 ('upper-changi','C',15798.7,1106,107,'w','house, path at its south end'),
 ('sungei-bedok','3',15404.2,3426,60,'w','house north of the road'),
 ('woodlands-south','2',-2997.4,-8373.1,-158,'w','house, path at its west end'),
 ('springleaf','3',-219.7,-5028.1,-21,'w','house west of Upper Thomson Road, looks to the road'),
 ('mayflower','6',1852.1,-2043.5,79,'w','second entrance node and path at the south end'),
 ('bright-hill','1',1561.7,-1299.5,70,'w','house, path along its south wall'),
 ('upper-thomson','1',1336.5,-300,-10,'w','house, mapped steps at this wall'),
 ('great-world','2',1455.6,6563.1,31,'w','house, path to Kim Seng Promenade; photo'),
 ('tanjong-rhu','1',5968.7,6095.1,-90,'w','house; the side is a guess, the nearest path is here'),
 ('tanjong-rhu','2',5965.7,5979.1,-171,'w','house, path to Tanjong Rhu Place'),
 ('tanjong-katong','2',8651.2,5830.1,81,'wS','house across Amber Road, stub of the path at this wall; stairs and lift only'),
 ('marine-parade','2',9470,5459,147,'t','mapped stairs, node and path through the house'),
 ('marine-parade','6',9784.4,5297.1,-124,'w','house, path along its north-west wall'),
 ('marine-terrace','1',10595.9,5035.6,-104,'w','house, path along its north wall'),
 ('marine-terrace','6',10798.1,5006.6,77,'w','mapped stairs come up at the south end'),
 ('siglap','2',12116.6,4689.1,163,'e','west end of the house'),
 ('siglap','3',12422.4,4590.6,163,'e','west end of the house, paths at its corner'),
 ('siglap','4',12403.4,4643.1,-17,'w','east end of the house'),
 ('bayshore','4',13663.8,4270.1,-17,'w','east end of the house'),
 # wrong way in the audit
 ('hillview','B',-5870.1,-1106.5,106,'w','south end of the house, path at its corner; photo'),
 ('stevens','4',675.3,3391,-72,'w','north end of the house, covered walk on Whitley Road'),
 ('stevens','5',721.8,3445,16,'w','east end of the house'),
 ('downtown','C',3720.2,8027.1,33,'w','mapped stairs come up to the south-east; photo'),
 ('downtown','E',3633.6,8030.1,-147,'w','mapped stairs come up to the north-west'),
 ('fort-canning','A',2713.9,6594.4,-60,'w','north end of the house, covered walk'),
 ('jalan-besar','B',3939.1,5159.1,122,'w','south end of the house, on Upper Weld Road'),
 ('bendemeer','A',4805.9,4226.1,36,'t','side towards Kallang Bahru; photo'),
 ('mattar','B',7132,2836.5,25,'w','path to Mattar Road at the south-east corner; photo'),
 ('bedok-north','A',10942.2,1860,-13,'w','stub of the path from Bedok North Road; photo'),
 ('bedok-reservoir','B',12650.1,1730,180,'w','mapped steps in front of the west wall'),
 ('tampines-east','C',15126.4,-368,92,'w','mapped escalators come up at the south end, where the path from the road arrives'),
 ('tampines-east','D',15130.4,-552,-88,'w','mapped escalators come up at the north end, where the path from the road arrives'),
 ('upper-changi','A-2',15747.6,1128,23,'w','stub of the covered walk at this wall'),
 ('woodlands-north','2',-3845.3,-10688.1,152,'w','path to the west wall'),
 ('woodlands-south','1',-2986.3,-8331.1,-61,'w','path and node on the north wall; photo'),
 ('woodlands-south','3',-2803.1,-8322.1,81,'w','south wall, path to Woodlands Avenue 1'),
 ('woodlands-south','4',-2828.7,-8246.1,180,'w','path along the west wall'),
 ('lentor','2',1778,-3730.1,122,'w','node on the south-west wall'),
 ('lentor','3',1975.7,-3598.5,-5,'e','path through the house to its east end'),
 ('lentor','4',1955.2,-3491,-88,'e','path along the north wall; the stairs lay across it'),
 ('mayflower','2',1928.2,-2397,106,'e','south end of the house'),
 ('mayflower','3',1965.2,-2366,108,'w','south end of the house, path'),
 ('mayflower','5',1890.1,-2044,88,'e','second entrance node and path at the south end'),
 ('bright-hill','2',1511.7,-1233.5,-107,'w','path from the crossing on Sin Ming Avenue ends here'),
 ('upper-thomson','5',1432.3,-257.5,28,'w','east end of the house'),
 ('havelock','4',1576.8,6861.1,108,'w','side towards Havelock Road'),
 ('maxwell','2',2774.1,7857.1,-148,'w','stub of the path on South Bridge Road'),
 ('gardens-by-the-bay','1',5442.6,7932.1,121,'e','second entrance node at the south tip; photo'),
 ('katong-park','2',7274.1,5946.1,2,'w','side towards Fort Road; photo'),
 ('marine-terrace','3',10372,5043.5,76,'w','path along the south wall'),
 ('bayshore','2',13439,4392.6,-110,'w','path at the north end; the stairs lay on the road'),
 ('bayshore','3',13461.1,4262.1,82,'w','south end of the house'),
 # called minor or right, but the door or its stairs lay on a road or across a path, or stairs, house, node and path all agree on another place
 ('upper-changi','B',15778.6,1237,80,'w','south end of the house'),
 ('upper-changi','D',15707.6,1253,108,'w','house west of the road; the door was on the carriageway'),
 ('siglap','1',12130.6,4783.1,79,'w','south end of the house; the door was on Siglap Link'),
 ('bayshore','1',13516.1,4458.1,73,'w','south end of the house, path'),
 ('katong-park','1',7489.4,6033.1,4,'w','house; the door was on the service road'),
 ('tanjong-katong','3',8661.7,5734.6,-99,'w','north end of the house, path'),
 ('marine-terrace','4',10571.8,5001.6,167,'w','west end of the house, path'),
 ('marine-terrace','5',10820.8,4937.1,-13,'w','mapped stairs come up at the east end'),
 ('tampines-west','A',13176.7,704.5,-91,'w','north end of the house, path; the door was on Tampines Avenue 4'),
 ('tampines-east','B',15062.3,-383,180,'w','path ends at this wall; the stairs lay on Tampines Avenue 2'),
 ('tampines','F',13673.3,-214,90,'w','node and path at the south end'),
 ('woodlands','5',-3432,-9277,-167,'w','stub of the path; the stairs lay under Woodlands Avenue 2'),
 ('raffles-place','E',3516.9,7645.6,-85,'w','house over the mapped passage; the stairs cut a building'),
 ('marina-bay','1',3863.3,8298.6,-97,'w','house, path to its north wall'),
 ('marina-bay','3',3934.4,8495.1,-148,'w','house; it looked the same way'),
 ('little-india','B',3284.7,5024.1,128,'w','path from Bukit Timah Road to this wall; the door was on the carriageway'),
 ('little-india','D',3260.1,5001.6,-145,'w','house; the stairs lay on Tekka Lane'),
 ('woodleigh','B',5633.3,1496.5,95,'w','house; the photos show the covered walk on the right hand; the door was on the carriageway'),
 ('serangoon','A',6015.7,296,131,'w','house; photos: faces away from the crossing'),
 ('serangoon','B',5971,243,-70,'t','the point is in the middle of Upper Serangoon Road; photos show the door in front of nex. Exact place and side are a guess'),
 ('serangoon','D',6066.5,221,-45,'w','house; photo'),
 ('paya-lebar','D',8049,3963.1,88,'w','house, mapped passage; the stairs lay under Paya Lebar Road'),
 ('farrer-road','A',-1292.7,3807.5,-45,'w','house; photo: the road is on the right hand of somebody who looks at the door'),
 ('esplanade','E',3973.9,6532.1,-58,'w','house, node'),
 ('dakota','B',7606.5,4873.5,171,'w','house, node and path; photo: wide steps to the zebra crossing'),
 ('botanic-gardens','A',-534.6,3279.5,-51,'w','mapped stairs come up here; photo'),
 ('stevens','3',582.7,3603.5,178,'w','west wall of the house'),
 ('stevens','1',663.7,3538,-95,'e','path meets the north end of the house'),
 ('beauty-world','B',-4940.2,1138,-101,'w','path from Chun Tin Road to the north wall'),
 ('bright-hill','3',1390.6,-1106,168,'w','path from Sin Ming Avenue ends here'),
 ('bright-hill','4',1365.1,-1221,125,'w','path along the south-west wall'),
 ('jalan-besar','A',3951.2,5211.1,-135,'w','stub of the path from Jalan Besar'),
 ('bugis','A',4022.5,5626.1,-49,'w','path past the north-east end; the stairs lay across the pavement'),
 ('bugis','B',4068.9,5672.9,-49,'w','path to the north corner'),
 ('tai-seng','B',7615,1940,66,'w','south end of the house; the stairs lay on the walk beside it'),
 ('labrador-park','A',-1931.2,8829.6,-85,'w','stub of the path to the north wall; photo'),
 ('potong-pasir','C',5449.1,2318,104,'w','mapped stairs come up to the south'),
 ('tanjong-pagar','A',2788.1,8362.1,173,'w','house, 8 m from the point; same way'),
 ('tanjong-pagar','F',3046.4,8281.6,30,'w','house, passage and paths; the door was in the crossing'),
 ('outram-park','7',2104,7868.5,50,'t','mapped stairs and node'),
 ('maxwell','1',2723,7846.6,-61,'w','north-east wall; the stairs lay across the path'),
 ('clarke-quay','E',3056.4,6961.1,38,'w','mapped steps out of Clarke Quay Central to Eu Tong Sen Street'),
 ('dhoby-ghaut','E',2811.1,5813.1,120,'t','mapped escalators, node and path; photo'),
 ('cantonment','2',1801.5,8621.1,-90,'w','house and node; photos: steps at the end next to the bend of the road, car park behind'),
 ('macpherson','B',7930.9,2894,-12,'w','mapped stairs, node and path at the east end'),
 ('macpherson','C',7844.8,2951,79,'w','mapped stairs, node and path at the south end; the stairs lay on Paya Lebar Road'),
 ('macpherson','D',7649.6,3006,77,'w','mapped stairs, node and path at the south end'),
 ('macpherson','E',7645.6,2839,-111,'w','mapped stairs come up at the north end'),
 ('buangkok','B',8185.2,-3385,93,'t','under the dome at the south end of the tent; photo'),
 ('boon-keng','B',4699.3,3636,40,'w','house, lane side: the photo has the railing in front along the brick lane and the steps at the sides, hence the U-turn to the bus stop'),
 # second round: every mapped stair and escalator, and every long narrow house, against the stairs of the model (tools/doors_mapped.py)
 ('city-hall','B',3584.1,6526.4,-149,'t','mapped escalators and stairs come up to the north-west'),
 ('holland-village','A',-2634.2,4535.3,99,'t','mapped escalators and stairs come up to the south, node'),
 ('kent-ridge','B',-3894.6,6596.3,139,'t','mapped escalator comes up to the south-west'),
 ('haw-par-villa','A',-4212.9,7627.1,-145,'t','mapped escalators and stairs come up to the north-west'),
 ('sixth-avenue','A',-2564.1,2343.7,-162,'t','mapped escalator and lift; that its west end is the upper one is a guess'),
 ('outram-park','4',2292.1,7943.8,-46,'t','mapped escalators and stairs, node at the top'),
 ('promenade','A',4550,6687.3,137,'t','mapped stairs, node at the top; photo'),
 ('promenade','B',4479.4,6436.7,-156,'t','mapped stairs, node at the top'),
 ('promenade','C',4504.4,6413.1,-148,'t','mapped stairs, node at the top; photo'),
 ('tiong-bahru','A',800.1,7335.7,151,'t','mapped stairs, node at the top'),
 ('marina-bay','5',3823.4,8574.3,123,'w','far end of the long house'),
 ('farrer-park','D',3688,4381,-102,'w','mapped passage runs up through the house to this end; photo'),
 ('farrer-park','E',3650.6,4449.9,166,'w','mapped passage runs up through the house to this end; photo'),
 ('farrer-park','F',3718.1,4502.7,76,'w','mapped passage runs up through the house to this end; photo'),
 ('farrer-park','G',3974.6,4404.3,-54,'w','mapped passage runs up through the house to this end; photo'),
 ('farrer-park','H',4026.8,4448.6,-1,'w','mapped passage reaches the west end of the house; photo'),
 ('expo','C',15860,1772,-55,'w','mapped passage runs along the house to this end'),
 ('bras-basah','D',3368.5,6027.4,-141,'w','the long narrow house and the passage under it'),
 ('tanjong-pagar','G',3033.3,8209.9,-61,'w','long house, away from the passage'),
 ('orchard','7',1372.3,5414.9,41,'w','long house, away from the hall'),
 ('caldecott','1',2184.4,1658,85,'t','along the long side of the house, where it was; the end is a guess'),
 ('hillview','A',-5799.4,-1147.1,-74,'t','along the long side of the house, where it was; the end is a guess'),
 ('marine-parade','4',9774.2,5256.1,-34,'t','along the long side of the house, where it was; the end is a guess'),
 ('chinatown','E',2740.8,7414.7,-50,'t','along the long side of the house, where it was; the end is a guess'),
 ('serangoon','C',6004.5,166.4,-139,'t','along the long side of the house, where it was; the end is a guess'),
]
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from geo import LA, LO, MX, MY; d = pickle.load(open(R+'/data/raw/osm/street.pkl', 'rb')); near = {}
for r in ROWS: near.setdefault((r[2]//200, r[3]//200), []).append(r)
polys = []
for t, po in d['areas']:
    if not (t.get('building') or t.get('building:part')): continue
    for o, _ in po:
        p = [((c[0]-LO)*MX, -(c[1]-LA)*MY) for c in o]; c = (p[0][0]//200, p[0][1]//200)
        if any((c[0]+a, c[1]+b) in near for a in (-1, 0, 1) for b in (-1, 0, 1)): polys.append(p[:-1] if p[0] == p[-1] else p)
wrap = lambda a: (a+540) % 360-180
out = []
for s, i, x, z, yaw, k, why in ROWS:
    m = None
    if k[0] == 'w':
        for p in polys:
            A = sum(p[j-1][0]*p[j][1]-p[j][0]*p[j-1][1] for j in range(len(p)))
            for j in range(len(p)):
                a, b = p[j-1], p[j]; dx, dz = b[0]-a[0], b[1]-a[1]; L = math.hypot(dx, dz)
                if L < 2: continue
                n = math.degrees(math.atan2(-dx, dz) if A > 0 else math.atan2(dx, -dz))
                if abs(wrap(n-yaw)) > 32: continue
                w = min(2.9, L/2)/L; f = max(w, min(1-w, ((x-a[0])*dx+(z-a[1])*dz)/L/L)); q = (a[0]+dx*f, a[1]+dz*f); D = math.hypot(q[0]-x, q[1]-z)
                if D < 9 and (m is None or D+abs(wrap(n-yaw))*.05 < m[0]): m = (D+abs(wrap(n-yaw))*.05, q, n)
        if m is None: print('no wall', s, i); continue
        if m[0] > 3.5: print('far wall', s, i, round(m[0], 1), [round(v, 1) for v in m[1]], round(m[2]))
        x, z = m[1]; yaw = wrap(m[2])
    back = 0 if k[0] == 't' else 3.8; y = math.radians(yaw)
    out.append({'slug': s, 'id': i, 'top': [round(x-math.cos(y)*back, 1), round(z-math.sin(y)*back, 1)], 'yaw': round(yaw, 1), 'why': why, **({'set': ['S']} if 'S' in k else {})})
# Sengkang and Punggol light rail: the stairs of every bridge as mapped, one on each side of the track. top: where the stairs leave the bridge; yaw: the way down
net = json.load(open(R+'/data/network.json'))['stations']; pd = lambda p, q: math.hypot(p[0]-q[0], p[1]-q[1]); xz = lambda c: ((c[0]-LO)*MX, -(c[1]-LA)*MY); steps, bridges = [], []
def seg(p, P):
    m = 99
    for a, b in zip(P, P[1:]): dx, dz = b[0]-a[0], b[1]-a[1]; f = max(0, min(1, ((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz or 1))); m = min(m, math.hypot(a[0]+dx*f-p[0], a[1]+dz*f-p[1]))
    return m
for w in d['ways']:
    t = w[1]; h = t.get('highway'); p = [xz(c) for c in w[3]]
    if h == 'steps': steps.append(p)
    elif h in ('footway', 'corridor', 'path', 'cycleway', 'pedestrian') and (t.get('bridge') not in (None, 'no') or str(t.get('layer', '0')) in ('1', '2') or str(t.get('level', '0'))[0] in '12'): bridges.append(p)
for f in ('SK', 'PG'):
    for s, v in json.load(open(R+f'/data/audit/{f}.json'))['stations'].items():
        S = net[s]; P = S['platforms'][0] if S['platforms'] else None
        if not P or len(S['exits']) != 2: continue
        side = lambda q: -math.sin(P['yaw'])*(q[0]-S['x'])+math.cos(P['yaw'])*(q[1]-S['z']); used = []
        for e in S['exits']:
            q = (e['x'], e['z']); L = []
            for p in steps:
                if min(pd(q, p[0]), pd(q, p[-1])) > 65: continue
                up = [min([seg(z, b) for b in bridges] or [99]) for z in (p[0], p[-1])]
                if min(up) > 1.5 or max(up) < 3: continue
                hi, lo = (p[0], p[-1]) if up[0] <= up[1] else (p[-1], p[0])
                if side(lo)*side(q) > 0: L.append((min(pd(q, lo), pd(q, hi)), hi, lo))
            if not L: print('no mapped stairs', s, e['code']); continue
            _, hi, lo = min(L); out.append({'slug': s, 'id': e['code'], 'bridge': True, 'top': [round(v, 1) for v in hi], 'foot': [round(v, 1) for v in lo], 'yaw': round(math.degrees(math.atan2(lo[1]-hi[1], lo[0]-hi[0])), 1), 'why': 'mapped stairs of the bridge'})
# Stations on a viaduct whose mapped footbridge goes over the road: the stairs at its ends, by the way number on OpenStreetMap. The LTA points of these exits lie on the bridge, over the lanes.
# Which end is up: the one that touches the bridge. Which letter belongs to which end: the side of the station its LTA point is on
OVER = {'clementi': {'A': 1328351138, 'B': 1319011494, 'C': 1322777815, 'D': 1322777813}, 'queenstown': {'A': 480890251, 'B': 201928524, 'C': 480891608, 'D': 480891606}, 'commonwealth': {'A': 167037215, 'B': 167037207, 'C': 367232945, 'D': 886586888},
  'dover': {'A': 1339435353, 'B': 933824830}, 'gul-circle': {'A': 812631310, 'B': 660546871}, 'tuas-west-road': {'A': 543592343, 'B': 812640150}, 'tuas-link': {'A': 902870801}, 'pioneer': {'A': 1552978380, 'B': 1552978375}, 'joo-koon': {'A': 660546879, 'B': 660546881}}
W = {w[0]: [xz(c) for c in w[3]] for w in d['ways'] if w[1].get('highway') == 'steps'}
for s, L in OVER.items():
    for i, w in L.items():
        p = W[w]; near = lambda z: min(seg(z, b) for b in bridges); hi, lo = (p[0], p[-1]) if near(p[0]) <= near(p[-1]) else (p[-1], p[0])
        out.append({'slug': s, 'id': i, 'bridge': True, 'top': [round(v, 1) for v in hi], 'foot': [round(v, 1) for v in lo], 'yaw': round(math.degrees(math.atan2(lo[1]-hi[1], lo[0]-hi[0])), 1), 'why': f'mapped stairs of the footbridge, way {w}'})
json.dump(out, open(R+'/data/raw/places.json', 'w'), indent=0); print(len(out), 'doors')
