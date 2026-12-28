// Sengkang LRT. Thirteen stations on two loops; twelve share one plan over the middle of a road, Fernvale stands beside it, Sengkang itself is the end of both loops.
import { tools } from './kit.js';
import { loopOptions, loopOverride, loopHall, loopPlatform, sidePlatforms, link, mouth, loopBoards } from './lrt-loops.js';
const STD = ['compassvale', 'rumbia', 'bakau', 'kangkar', 'ranggung', 'cheng-lim', 'farmway', 'kupang', 'thanggam', 'layar', 'tongkang', 'renjong'];
const BLUE = '#4b7694', LOOK = { walls: 'cream plaster', wallHex: '#cfc8b8', accentHex: BLUE, floor: 'beige tiles', floorHex: '#a39888', band: false, stepHex: '#ab9f8a', hall: { ceiling: 'cream plaster', ceilingHex: '#cfc8b8', lights: 'bars' }, plat: { floorHex: '#a69d92' } };
const LINK = { 'cheng-lim': ['B', 'Sengkang General Hospital'], thanggam: ['A', 'Jalan Kayu'], tongkang: ['A', 'Sengkang Depot'] }; // bridges that lead on from the concourse
export const options = {}, overrides = {}, extras = {};
for (const s of STD) { options[s] = loopOptions('SK', LOOK); overrides[s] = plan => mouth(loopOverride('SK')(plan), LINK[s]?.[0]);
  extras[s] = (k, plan, C) => { const T = tools(k, plan, C), { M, mat } = C, grey = mat(M.tile, '#6b665f', { size: [.3, .3] }), H = plan.bodies.find(b => b.id == 'SK').hall;
    T.stripes('SK', H, { step: 3.6, w: .6, mt: grey }); T.stripes('SK', H, { step: 3.6, w: .6, mt: grey, yaw: Math.PI/2, y: .004 });
    if (LINK[s]) link(k, plan, C, LINK[s][0], LINK[s][1], { color: BLUE, roof: '#8f999c' }); loopHall(k, plan, C, 'SK', { frame: BLUE }); loopPlatform(k, plan, C, 'SK', { col: BLUE, arch: true }); }; }

// Fernvale: the ticket hall is at street level, the two platforms stand to the sides under one vault on branching posts
options.fernvale = { hall: { SK: { gates: 4, booth: false } }, exits: { A: { width: 3.6 } }, look: { SK: { ...LOOK, columns: 'round blue', columnHex: BLUE, stepHex: '#8f8676' } } };
overrides.fernvale = plan => { plan.signs = plan.signs.filter(q => !(q.level == 'SK' && q.kind == 'gate') && q.kind != 'trains'); const g = plan.gates.find(q => q.level == 'SK'); plan.columns = plan.columns.filter(c => c.level != 'SK' || c.s > g.s+3); for (const p of plan.platforms) p.view = [-9.2, .2, 1]; return plan; };
extras.fernvale = (k, plan, C) => { const T = tools(k, plan, C), { M, mat } = C, grey = mat(M.tile, '#6b665f', { size: [.3, .3] }), H = plan.bodies.find(b => b.id == 'SK').hall; T.stripes('SK', H, { step: 3.6, w: .6, mt: grey }); T.stripes('SK', H, { step: 3.6, w: .6, mt: grey, yaw: Math.PI/2, y: .004 }); loopHall(k, plan, C, 'SK', { frame: BLUE }); sidePlatforms(k, plan, C, 'SK', { col: BLUE }); };

// Sengkang Town Centre: West (red) at the north end, East (yellow) at the south end.
options.sengkang = { look: { SK: { walls: 'white panels and glass', wallHex: '#e6e9e5', accentHex: '#45685b', floor: 'black polished terrazzo', floorHex: '#303332', ceiling: 'dark grey slats', ceilingHex: '#535957', lights: 'round', hall: { ceilingHex: '#535957' }, plat: { floor: 'black polished terrazzo', floorHex: '#303332' } } } };
overrides.sengkang = plan => {
  const p = plan.platforms.find(q => q.line == 'SK');
  // The two old generic signs stood at the middle of each physical track. Keep the local route boards at their real berths.
  plan.signs = plan.signs.filter(g => !(g.platform == p.id && (g.kind == 'track' || g.kind == 'trains')));
  const c = Math.cos(p.yaw), n = Math.sin(p.yaw), xyz = (x,z) => [p.s+c*x-n*z,p.t+n*x+c*z];
  for (const t of p.tracks) {
    const ti = p.tracks.indexOf(t);
    for (const r of [t, ...p.also.filter(a => a.side == t.side)]) {
      const [s,q] = xyz(r.stop, t.side*(p.width/2-1.7));
      plan.signs.push({kind:'track',level:p.level,zone:'platform-'+p.id,s,t:q,y:p.y+2.8,yaw:p.yaw+Math.PI/2,w:2.4,platform:p.id,track:ti,route:r.path});
    }
  }
  return plan;
};
extras.sengkang = (k, plan, C) => {
  const { M, mat, P, Z, lv } = C, p = plan.platforms.find(q => q.line == 'SK'), white = mat(M.gloss, '#e5e6e3', {rough:.45}), steel = mat(M.gloss, '#d2d5d1', {rough:.5}), yellow = '#e6b92f', red = '#c83338';
  Z(lv(p.level)); k.push(p.s,p.y,p.t,p.yaw);
  const a = p.width/2+4.6, Y=z=>8.0-3.6*(z/a)**2;
  for(let x=-p.length/2+3; x<p.length/2; x+=8) {
    k.box(x,3.95,0,.45,.44,p.width+3,white);
    for(let i=0;i<10;i++){const z0=-a+2*a*i/10,z1=-a+2*a*(i+1)/10,zm=(z0+z1)/2;
      k.tube([[x,Y(z0)-1.05,z0],[x,Y(z1)-1.05,z1]],.07,steel,{n:6});
      k.tube([[x,Y(z0)-1.05,z0],[x,Y(zm)-.25,zm]],.045,steel,{n:5});
      k.tube([[x,Y(zm)-.25,zm],[x,Y(z1)-1.05,z1]],.045,steel,{n:5});
    }
  }
  for(const sd of [-1,1]) k.box(0,3.58,sd*(p.width/2-.6),p.length+4,.42,.45,white);
  // December 2024 photographs: the escalator well is framed in white steel and full-height
  // glazing. Fit to the actual hole rather than to arbitrary station coordinates; leave
  // the top landing completely open, and keep all glass faces against existing well edges.
  const F=lv(p.level), local=([s,t])=>[(s-p.s)*Math.cos(p.yaw)+(t-p.t)*Math.sin(p.yaw),-(s-p.s)*Math.sin(p.yaw)+(t-p.t)*Math.cos(p.yaw)];
  const hole=F.holes.map(r=>r.map(local)).sort((a,b)=>Math.abs(b[1][0]-b[0][0])-Math.abs(a[1][0]-a[0][0]))[0];
  if(hole){
    const x0=Math.min(...hole.map(q=>q[0])),x1=Math.max(...hole.map(q=>q[0])),z0=Math.min(...hole.map(q=>q[1])),z1=Math.max(...hole.map(q=>q[1])), h=3.05;
    for(const z of [z0,z1]){
      const n=Math.ceil((x1-x0)/1.5), panes=Array.from({length:n+1},(_,i)=>x0+(x1-x0)*i/n);
      for(const x of panes)k.box(x,0,z,.09,h,.09,white);
      for(let i=0;i<n;i++)k.glass([panes[i]+.05,1.08,z],[panes[i+1]-.05,1.08,z],[panes[i+1]-.05,h-.06,z],[panes[i]+.05,h-.06,z],{color:'#dce6e1',alpha:.13});
      k.box((x0+x1)/2,h-.12,z,x1-x0+.12,.14,.14,white);
    }
    k.box(x0,h-.12,(z0+z1)/2,.14,.14,z1-z0,white);
    k.box(x1,h-.12,(z0+z1)/2,.18,.16,z1-z0+.12,white);
    k.box((x0+x1)/2,h-.05,(z0+z1)/2,x1-x0,.1,z1-z0,mat(M.panel,'#cbd1cf',{rough:.6}));
  }
  // Steel tactile strip beside each edge: the 2024 upgrade also introduced a new tactile system.
  const tactile=mat(M.tactileBars,'#b4b6b1',{rough:.35,metal:.45});
  for(const sd of [-1,1]){
    const z=sd*(p.width/2-1.45);
    k.rect(-p.length/2+.7,z-.18,p.length/2-.7,z+.18,.008,tactile);
  }
  // The 2024 station has a transverse white truss roof and suspended lights/fans.
  const fan=mat(M.gloss,'#828784',{rough:.45}), lamp=mat(M.lampSoft,'#f1f2e9',{glow:1.6});
  for(const x of [-24,-8,8,24]){
    k.cyl(x,0,4.0,4.6,.035,.035,steel,{n:8});
    k.cyl(x,0,3.88,4.06,.18,.18,fan,{n:12});
    for(let i=0;i<6;i++){const ang=i*Math.PI/3; k.at(x,3.9,0,ang,()=>k.box(.68,0,0,1.22,.035,.17,fan,{bevel:.025}));}
    for(const sd of [-1,1])k.cyl(x,sd*3.7,3.83,3.87,.15,.15,lamp,{n:12});
  }
  for(const t of [...p.tracks,...p.also]) {
    const west=t.path=='SW', col=west?red:yellow, loop=west?'West Loop':'East Loop', letter=p.letters[t.side], zone=west?(t.side>0?'A':'B'):(t.side>0?'D':'C'), next=({compassvale:'Compassvale',ranggung:'Ranggung','cheng-lim':'Cheng Lim',renjong:'Renjong'})[t.next], code=({compassvale:'SE1',ranggung:'SE5','cheng-lim':'SW1',renjong:'SW8'})[t.next], z=t.side*(p.width/2-1.1), yaw=t.side>0?Math.PI:0;
    const ink=west?'#ffffff':'#222629', paint=mat(M.paint,col,{rough:.55,pat:0});
    // Actual red/yellow lines are separate transverse lanes (not a continuous longitudinal line).
    for(const x of P.doorOffsets('SK').map(v=>v+t.stop)) for(const d of [-1,1]) {
      const u=x+d*.88, z0=t.side*(p.width/2-1.75), z1=t.side*1.35;
      k.rect(u-.045,Math.min(z0,z1),u+.045,Math.max(z0,z1),.012,paint);
    }
    // Long overhead strip: identifying colour blocks at the ends around a white route diagram.
    // Recreated using the public route sequence, not copied imagery.
    const east=['Compassvale','Rumbia','Bakau','Kangkar','Ranggung'], westList=['Cheng Lim','Farmway','Kupang','Thanggam','Fernvale','Layar','Tongkang','Renjong'];
    let route=west?westList:east;
    if(route[0]!==next)route=[...route].reverse();
    route=['Sengkang',...route,'Sengkang'];
    const cell=k.text.cell('stc-route-v2-'+t.path+letter,11.6,.82,(g,W,H)=>{
      const a=W*.23, b=W*.77;
      g.fillStyle='#edf0ed';g.fillRect(0,0,W,H);
      g.fillStyle=col;g.fillRect(0,0,a,H);g.fillRect(b,0,W-b,H);
      g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';
      g.font='700 '+H*.31+'px Arial';g.fillText(loop,a/2,H*.34);
      g.font='500 '+H*.24+'px Arial';g.fillText('Platform '+letter,a/2,H*.73);
      g.font='700 '+H*.23+'px Arial';g.fillText(code,b+(W-b)/2,H*.30);
      g.font='500 '+H*.22+'px Arial';g.fillText((t.side>0?'→':'←')+' via '+next,b+(W-b)/2,H*.68);
      const y=H*.72, dx=(b-a)*.89/(route.length-1), start=a+(b-a)*.055;
      g.strokeStyle=west?'#b43238':'#c99916';g.lineWidth=H*.045;g.beginPath();g.moveTo(start,y);g.lineTo(start+dx*(route.length-1),y);g.stroke();
      route.forEach((nm,i)=>{const x=start+dx*i;g.beginPath();g.arc(x,y,H*.063,0,Math.PI*2);g.fillStyle=i===0||i===route.length-1?'#38424b':'#ffffff';g.fill();g.strokeStyle='#353d43';g.lineWidth=H*.018;g.stroke();g.save();g.translate(x,y-H*.12);g.rotate(-Math.PI/3.2);g.fillStyle='#273035';g.textAlign='left';g.font='500 '+Math.min(H*.165,dx*.24)+'px Arial';g.fillText(nm,0,0);g.restore();});
    },{ppm:165});
    k.at(t.stop,3.1,z,yaw,()=>{
      k.box(0,-.43,0,11.65,.86,.12,steel);k.sign(cell,0,0,.066,11.6,.82,{glow:.4});
      for(const v of [-5,5])k.cyl(v,0,.42,1.0,.035,.035,steel,{n:8});
    });
    k.at(t.stop+4,2.82,z-t.side*.85,yaw,()=>P.trainBoard(k,{line:'SK',path:t.path,at:'sengkang',toward:t.next,letter,ceil:.75,two:true}));
  }
  k.pop();
  loopBoards(k,plan,C,'SK',p.width/2-1.7,{code:'STC',top:3.6});
};
