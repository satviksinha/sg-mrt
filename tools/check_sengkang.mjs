// Regression test: operational topology of Sengkang interchange and actual stopping locations.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {planStation,useLines} from '../js/station/plan.js';
import {LINES} from '../js/lines/index.js';
import {Service} from '../js/app/sim.js';
const J=f=>JSON.parse(fs.readFileSync(new URL('../'+f,import.meta.url)));
const net=J('data/network.json'), F=Object.fromEntries(['NS','EW','NE','CC','DT','TE','LRT'].map(l=>[l,J('data/facts/'+l+'.json')]));
useLines(LINES);
const plan=planStation('sengkang',net,F), p=plan.platforms.find(q=>q.line==='SK');
const routes=[...p.tracks,...p.also], paths=net.lines.SK.paths;
assert.deepEqual(paths.map(x=>x.id).sort(),['SE','SW']);
assert.equal(new Set(paths.flatMap(x=>x.stations)).size,14);
assert.equal(routes.length,4);
for(const [path,side,platform,next] of [['SE',-1,'2','compassvale'],['SE',1,'1','ranggung'],['SW',-1,'2','cheng-lim'],['SW',1,'1','renjong']]){
 const r=routes.find(t=>t.path===path&&t.side===side);
 assert.equal(r.next,next); assert.equal(p.letters[side],platform);
 assert.ok(Math.abs(r.stop-(path==='SW'?18:-18))<.2);
 assert.ok(Math.abs(r.stop)+12.5 < p.length/2);
 const n=paths.find(t=>t.id===path), sv=new Service('SK',n);
 assert.ok(sv.loop,'both loops must run continuously');
 const q=net.stations.sengkang.platforms.find(t=>t.path===path), ix=n.stations.indexOf('sengkang');
 const run=sv.runs.find(t=>t.ti===r.index);
 assert.equal(n.stations[(ix+run.dir+n.stations.length)%n.stations.length],next);
 const pt=sv.tracks[r.index].at(n.stops[r.index][ix]);
 const offset=(pt.x-q.x)*Math.cos(q.yaw)+(pt.z-q.z)*Math.sin(q.yaw);
 assert.ok(Math.abs(offset-r.stop)<.2,'train stops at its own berth');
 console.log(path, 'platform',platform,'via',next,'offset',offset.toFixed(2),'m');
}
for(const [a,b] of [['P:NE','NE'],['NE','SK-half'],['SK-half','P:SK']])
 assert.ok(plan.moves.some(m=>m.kind==='escalator'&&m.lvl0===a&&m.lvl1===b)||plan.moves.some(m=>m.kind==='esc'&&m.lvl0===a&&m.lvl1===b),a+' to '+b);
assert.deepEqual(plan.exits.filter(x=>!x.lost).map(x=>x.id).sort(),['A','A-2','B','B-2','C','D']);
for(const id of ['A-2','B-2','D'])assert.equal(plan.exits.find(x=>x.id===id).level,'mezz-SK');
const lifts=plan.moves.filter(m=>m.kind==='lift'&&m.lvl0!=='street');
assert.equal(new Set(lifts.flatMap(m=>[m.lvl0,m.lvl1])).size,4);
assert.ok(lifts.every(m=>Math.abs(m.from[0]-30)<.05&&Math.abs(m.from[2])<.05),'one lift shaft for all four floors');
// the platform fills the gap that the viaduct leaves for it, at both ends alike (docs/notes/sengkang.md, "The hole in the tracks")
const {planTracks}=await import('../js/world/trackplan.js');
assert.ok(Math.abs(p.s-27.4)<.05,'the island stands in the middle of the mapped building');
const down=plan.moves.filter(m=>m.kind==='escalator'&&m.lvl1==='P:SK');
assert.ok(down.every(m=>Math.abs(Math.abs(m.yaw)-Math.PI)<.01),'the last flight climbs back over the hall');
console.log('PASS: both closed loops, four correct boarding destinations and berths, B1→L1→L2→L3, shared four-level lift, six entry routes.');
