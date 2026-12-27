"""Fetch the open data once into data/raw (delete a file to refresh it).
  python tools/fetch.py            everything build_network.py and build_island.py need
Sources and licences: docs/notes/credits.md. Generic user agent, no personal details."""
import json,os,urllib.request as u,time
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','raw')
UA={'User-Agent':'sg-model/0.1'}
OSM='https://download.geofabrik.de/asia/malaysia-singapore-brunei/malaysia-singapore-brunei-261223.osm.pbf'
GOV={'exits.geojson':'d_b39d3a0871985372d7e1637193335da5',      # LTA MRT Station Exit (GEOJSON)
     'hdb.csv':'d_17f5382f26140b1fdae0ba2ef6239d2f'}            # HDB Property Information: storeys of every public housing block
def get(url,path,tries=4):
    if os.path.exists(path): return
    os.makedirs(os.path.dirname(path),exist_ok=True)
    for i in range(tries):
        try:
            with u.urlopen(u.Request(url,headers=UA),timeout=120) as r: b=r.read()
            open(path,'wb').write(b); return
        except Exception as e:
            if i==tries-1: raise
            time.sleep(3*(i+1))
def gov(name,i):
    p=f'{R}/gov/{name}'
    if os.path.exists(p): return
    j=json.load(u.urlopen(u.Request(f'https://api-open.data.gov.sg/v1/public/api/datasets/{i}/poll-download',headers=UA),timeout=60))
    get(j['data']['url'],p)
# terrain: Copernicus DEM GLO-30, two one-degree tiles (30 m; radar surface of 2011 to 2015, so it holds the newer reclaimed land)
DEM='https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N01_00_%s_00_DEM/Copernicus_DSM_COG_10_N01_00_%s_00_DEM.tif'
if __name__=='__main__':
    get(OSM,f'{R}/osm/msb.osm.pbf')
    for k,v in GOV.items(): gov(k,v)
    for e in('E103','E104'): get(DEM%(e,e),f'{R}/terrain/cop_{e}.tif')
    print('raw data ready')
