// Contact sheet of stations in the real app: node tools/sheet.mjs out.jpg [--light noon] [--views air,exit,gates,platform] [--jobs 4] slug slug ... (or a line: NS EW NE CC DT TE BP SK PG, or NS:0-9 for part of one)
import { spawn, execFileSync } from 'node:child_process'; import { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--'+k); if (i < 0) return d; const v = a[i+1]; a.splice(i, 2); return v; }, light = opt('light', 'noon'), views = opt('views', 'air,exit,gates,platform').split(','), J = +opt('jobs', 4), out = a.shift(), N = JSON.parse(readFileSync('data/network.json')), T = mkdtempSync(join(tmpdir(), 'sheet-'));
const slugs = [...new Set(a.flatMap(q => { const [l, r] = q.split(':'), L = N.lines[l]; if (!L) return [q]; const s = [...new Set(L.paths.flatMap(p => p.stations))]; if (!r) return s; const [x, y] = r.split('-').map(Number); return s.slice(x, (y ?? x)+1); }))];
// 'street' = outside an exit, stepped back 13 m. 'exit-B@street' picks the exit.
const street = (s, x) => `app.enter('${s}','${x}').then(()=>{const w=app.walker,y=app.look.yaw;w.x+=Math.sin(y)*13+Math.cos(y)*5;w.z+=Math.cos(y)*13-Math.sin(y)*5;w.y=app.ground(w.x,w.z)+.05;w.on=null;app.look.yaw=y+.3;app.look.pitch=.06;return app.island.near('${s}','${x}',12000)}).then(()=>new Promise(r=>setTimeout(()=>r(),900)))`;
const js = (s, v) => "document.head.insertAdjacentHTML('beforeend','<style>body>:not(canvas):not(#view){visibility:hidden!important}</style>');"+(v.endsWith('street') ? street(s, v.includes('@') ? v.split('@')[0] : 'exit') : v == 'air' ? `app.visit('${s}',true);app.places.get('${s}').then(()=>new Promise(r=>setTimeout(()=>r('${s} '+JSON.stringify(app.S.info)),1800)))` : `app.enter('${s}','${v}').then(()=>app.island.near('${s}','${v}',12000)).then(()=>{document.getElementById('hint')?.setAttribute('hidden','');return new Promise(r=>setTimeout(()=>r(),900))})`);
const part = Array.from({ length: J }, () => []); slugs.forEach((s, i) => part[i%J].push(s)); await Promise.all(part.filter(p => p.length).map(p => new Promise(r => { const k = spawn('node', ['tools/shot.mjs', `index.html?keep=1&light=${light}&t=30000`, '--size', '960x540', '--timeout', '40', ...p.flatMap(s => views.flatMap(v => ['--then', `${js(s, v)}|||${join(T, s+'-'+v+'.jpg')}`]))]); let o = ''; k.stdout.on('data', d => o += d); k.on('close', () => { const e = o.split('\n').filter(l => /ERROR|error/.test(l) && !/404/.test(l)); if (e.length) console.log(p.join(' '), '\n  '+e.slice(0, 4).join('\n  ')); for (const l of o.split('\n')) if (l.startsWith('=> ')) { const m = l.match(/=> (\S+) .*"tris":(\d+)/); if (m && +m[2] > 3e6) console.log('heavy', m[1], m[2]); } r(); }); })));
const py = `
import sys,os
from PIL import Image,ImageDraw,ImageFont
T,out,views,slugs=sys.argv[1],sys.argv[2],sys.argv[3].split(','),sys.argv[4].split(',')
rows=min(len(slugs),7) if len(slugs)>7 else len(slugs); W,H=480,270; per=7
F=ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',20)
for n in range(0,len(slugs),per):
    S=slugs[n:n+per]; o=Image.new('RGB',(W*len(views),(H+26)*len(S)),'#111'); d=ImageDraw.Draw(o)
    for i,s in enumerate(S):
        d.text((8,i*(H+26)+2),s,fill='white',font=F)
        for j,v in enumerate(views):
            f=os.path.join(T,f'{s}-{v}.jpg')
            if os.path.exists(f): o.paste(Image.open(f).resize((W,H),Image.LANCZOS),(j*W,i*(H+26)+26))
    f=out if len(slugs)<=per else out.replace('.jpg',f'-{n//per+1}.jpg'); o.save(f,quality=86); print('wrote',f)
`; writeFileSync(join(T, 'm.py'), py); try { console.log(execFileSync(existsSync('.venv/bin/python') ? '.venv/bin/python' : 'python3', [join(T, 'm.py'), T, out, views.join(','), slugs.join(',')]).toString().trim()); } catch (e) { console.log(/No module named 'PIL'/.test(e.stderr) ? 'The sheet needs Pillow. Run: python3 -m venv .venv && .venv/bin/pip install pillow' : e.message); process.exitCode = 1; } rmSync(T, { recursive: true, force: true });
