# copy only what a visitor needs into site/: python3 tools/publish.py https://the-address
# left out on purpose: ref/ (other people's photos), film/, docs/, tools/, data/raw, data/audit, the lab pages, and the source links and research notes in data/facts
import os,shutil,sys,json,glob
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); O=os.path.join(R,'site'); url=sys.argv[1].rstrip('/')
for n in('js','lib','data','audio'): shutil.rmtree(os.path.join(O,n),ignore_errors=True)
os.makedirs(os.path.join(O,'data','facts'),exist_ok=True)
skip=shutil.ignore_patterns('.*','*.lab.js','*.mjs','*.py','*.md','__pycache__')
for n in('js','lib','audio','data/island','data/street','data/locality'): shutil.copytree(os.path.join(R,n),os.path.join(O,n),ignore=skip)
def small(src,dst,cut=lambda d:d): json.dump(cut(json.load(open(src))),open(dst,'w'),ensure_ascii=False,separators=(',',':'))
def facts(d):
    for s in d.values():
        if not isinstance(s,dict): continue
        s.pop('sources',None); (s.get('platform') or {}).pop('note',None)
        if isinstance(s.get('art'),dict): s['art'].pop('what',None); s['art'].pop('where',None)
    return d
for f in glob.glob(os.path.join(R,'data/facts/*.json')): small(f,os.path.join(O,'data/facts',os.path.basename(f)),facts)
small(os.path.join(R,'data/network.json'),os.path.join(O,'data/network.json'))
for n in('style.css','preview.jpg'): shutil.copy(os.path.join(R,n),os.path.join(O,n))
open(os.path.join(O,'index.html'),'w').write(open(os.path.join(R,'index.html')).read().replace('SITE/',url+'/'))
H=lambda *p:[{'key':k,'value':v} for k,v in p]
json.dump({'$schema':'https://openapi.vercel.sh/vercel.json','headers':[{'source':'/(.*)','headers':H(('X-Content-Type-Options','nosniff'),('Referrer-Policy','strict-origin-when-cross-origin'))},{'source':'/(data|audio)/(.*)','headers':H(('Cache-Control','public, max-age=3600, stale-while-revalidate=86400'))}]},open(os.path.join(O,'vercel.json'),'w'),indent=1)
# the same rules for Cloudflare, and what must never be uploaded from this folder (.vercel, .env.local and the like)
open(os.path.join(O,'_headers'),'w').write('/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n'+''.join(f'/{d}/*\n  ! Cache-Control\n  Cache-Control: public, max-age=3600, stale-while-revalidate=86400\n' for d in('data','audio')))
open(os.path.join(O,'.assetsignore'),'w').write('.*\nvercel.json\n')
