// The page's one surface shader with a few additions for trains. The spare fourth byte of a vertex colour says what a vertex
// belongs to, so doors, lamps, seat colours and pictures cost no extra draws and cars can share their meshes.
import { builtMaterial, glassMaterial } from '../core/shader.js';
export const C = { fixed: 255, doorRF: 1, doorRB: 2, doorLF: 3, doorLB: 4 /* +4 = with a picture */, head: 10, tail: 11, ledR: 12, ledL: 13, tex: 20, nose: 21, hole: 23, pane: 24, cabHole: 25, cab: 26 /* the driver's cab: dark when it is dark outside */, dyn: 30, dynR: 31, dynL: 32, seat: 40, seat2: 41, strap: 42, night: 50 };
export function code(k, c, fn) { const B = []; for (const z of k.zones.values()) B.push(z.b.a, z.b.g); const n = B.map(b => b.n); fn(k); B.forEach((b, i) => { for (let j = n[i]; j < b.n; j++) { const q = b.col[j*4+3]; if (q == 255) b.col[j*4+3] = c; else if (q == C.tex && c < 5) b.col[j*4+3] = c+4; } }); }
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('train-shader.js: the core shader changed, cannot find: '+a.slice(0, 60)); return s.replace(a, () => b); };
const VOUT = 'uniform vec2 uDoor; uniform float uLeaf; flat out int vK; ', VMOVE = `int K=int(aCol.a*255.+.5); vK=K; vec3 P0=position; { int D=K>4&&K<9?K-4:K; if(D==1) P0.x+=uDoor.x*uLeaf; else if(D==2) P0.x-=uDoor.x*uLeaf; else if(D==3) P0.x+=uDoor.y*uLeaf; else if(D==4) P0.x-=uDoor.y*uLeaf; } vec4 l=I*vec4(P0,1.);`;
const vert = s => swap(swap(s, 'void main(){ mat4 I=mat4(1.);', VOUT+'void main(){ mat4 I=mat4(1.);'), 'vec4 l=I*vec4(position,1.);', VMOVE);
const FTEX = `if((vK>4&&vK<9)||vK==20){ vec4 t=texture(uTex,vU); if(t.a<.4) discard; c*=t.rgb/t.a; }
  else if(vK==21){ vec4 t=texture(uTex,vU); if(t.a<.5) discard; c=t.rgb/t.a; }
  else if(vK==23||vK==25){ if(texture(uTex,vU).a<.5) discard; }
  else if(vK==10||vK==11){ float q=vK==10?uLamp.x:uLamp.y; c=mix(vec3(.30),c,q); em*=q; }
  else if(vK==12||vK==13){ em*=vK==12?uFlash.x:uFlash.y; c*=mix(.35,1.,sat(em)); }
  else if(vK>=30&&vK<=32){ vec2 q=vU; if(uFlip>.5&&vK>30) q.y+=(vK==31?1.:-1.)*172./512.; c=texture(uDyn,q).rgb; }
  else if(vK==40) c*=uSeatA; else if(vK==41) c*=uSeatB; else if(vK==42) c*=uStrap;
  else if(vK==50){ em=uNight*1.1; c=mix(c,vec3(1.,.93,.80)*(.55+.45*h21(floor(vU*1.7))),uNight); }
  if(vK==25||vK==26) c*=mix(.10,1.,min(uCab,1.-uNight));
  `;
const FDECL = 'flat in int vK; uniform sampler2D uTex,uDyn; uniform vec2 uLamp,uFlash; uniform vec3 uSeatA,uSeatB,uStrap; uniform float uFlip,uCab; ';
export function skinMat(u, o) { const m = builtMaterial(u, o); m.vertexShader = vert(m.vertexShader); m.fragmentShader = swap(swap(m.fragmentShader, 'float aastep(', FDECL+'float aastep('), 'vec4 n1=ns(p*.13)', FTEX+'vec4 n1=ns(p*.13)'); return m; }
export function paneMat(u) { // one sheet of glass: its outer face mirrors the world, its inner face the lit car
  const m = glassMaterial(u); m.vertexShader = vert(m.vertexShader); let f = swap(m.fragmentShader, 'void main(){', 'flat in int vK; uniform sampler2D uTex; uniform float uInLv; void main(){ if(vK==24&&texture(uTex,vU).a>.5) discard; float IN=gl_FrontFacing?uIn:1.,LV=gl_FrontFacing?uLevel:uInLv;'); const i = f.indexOf('float IN='), j = f.indexOf(';', i)+1; f = f.slice(0, j)+f.slice(j).replaceAll('uIn>', 'IN>').replaceAll('uIn<', 'IN<').replaceAll('uLevel', 'LV').replace('if(uProbeOn>.5&&uPass<1.5)', 'if(!gl_FrontFacing&&uProbeOn>.5&&uPass<1.5)'); m.fragmentShader = swap(f, 'float a=vM.y;', 'float a=gl_FrontFacing?1.-pow(1.-vM.y,2.4):vM.y*.8;'); return m; }
