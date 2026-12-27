// Everything built uses one shader. A surface is a colour plus a pattern id, roughness, metal and glow; the shader draws
// the joints, speckle, slats and grooves itself, so nothing needs an image file.
import * as THREE from '../../lib/three.module.min.js';
import { rng, clamp } from './math.js'; import { LAMPU, LAMPD, LAMPS } from '../world/streetlight.js';

function noiseTex() { // tileable value noise, four channels
  const n = 256, r = rng(7), d = new Uint8Array(n*n*4), g = [16,32,64,128].map(k => Array.from({ length: 4 }, () => Float32Array.from({ length: k*k }, r)));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) {
    let v = 0, a = .5, k = 16;
    for (let o = 0; o < 4; o++, k *= 2, a *= .5) { const fx = x/n*k, fy = y/n*k, x0 = fx|0, y0 = fy|0, x1 = (x0+1)%k, y1 = (y0+1)%k; let u = fx-x0, w = fy-y0; u = u*u*(3-2*u); w = w*w*(3-2*w); const G = g[o][c]; v += a*((G[y0*k+x0]*(1-u)+G[y0*k+x1]*u)*(1-w)+(G[y1*k+x0]*(1-u)+G[y1*k+x1]*u)*w); }
    d[(y*n+x)*4+c] = clamp((v/.9375-.5)*1.5+.5, 0, 1)*255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export const white = (() => { const t = new THREE.DataTexture(new Uint8Array([255,255,255,255]), 1, 1); t.needsUpdate = true; return t; })();

// shared by every material on the page
export const U = {
  uTime: { value: 0 }, uPass: { value: 0 }, // 0 picture, 1 shadow depth, 2 reflection capture
  uSunDir: { value: new THREE.Vector3(.4,.75,-.3).normalize() }, uSunCol: { value: new THREE.Color(3,2.8,2.4) }, uSkyCol: { value: new THREE.Color(.45,.56,.76) }, uHorCol: { value: new THREE.Color(.92,.94,.96) }, uGndCol: { value: new THREE.Color(.3,.29,.25) },
  uFogCol: { value: new THREE.Color(.7,.77,.86) }, uFogD: { value: .00003 }, uNight: { value: 0 }, uCloud: { value: .3 }, uRain: { value: 0 }, uWet: { value: .1 }, uWind: { value: .4 },
  uEye: { value: new THREE.Vector3() }, uNoise: { value: noiseTex() },
  uSh0: { value: white }, uSh1: { value: white }, uShM0: { value: new THREE.Matrix4() }, uShM1: { value: new THREE.Matrix4() }, uShOn: { value: 0 }, uShPx: { value: new THREE.Vector2(.06, .7) }, uRev: { value: 0 },
};

export const COMMON = /* glsl */`
precision highp float; precision highp sampler2D; precision highp samplerCube;
uniform float uTime,uPass,uFogD,uNight,uCloud,uRain,uWet,uWind,uShOn,uRev; uniform vec2 uShPx;
uniform vec3 uSunDir,uSunCol,uSkyCol,uHorCol,uGndCol,uFogCol,uEye; uniform sampler2D uNoise,uSh0,uSh1; uniform mat4 uShM0,uShM1;
#define sat(x) clamp(x,0.,1.)
vec4 ns(vec2 p){ return texture(uNoise,p); }
float h21(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec3 lin(vec3 c){ return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); }
`;
export const PADS = /* glsl */`
uniform int uPadN; uniform vec4 uPadA[14],uPadB[14];
vec3 padLight(vec3 P,vec3 n){ float s=0.; for(int i=0;i<uPadN;i++){ vec4 a=uPadA[i],b=uPadB[i]; vec2 d=P.xz-a.xy,q=abs(vec2(d.x*b.x+d.y*b.y,-d.x*b.y+d.y*b.x)); float e=length(max(q-a.zw,0.)),h=P.y-b.z; if(h<-2.5||h>9.) continue;
  float up=sat(n.y),dn=sat(-n.y),sd=1.-abs(n.y),k=up*step(h,3.1)+sd*mix(.72,.5,sat(h/6.))+dn*.55; s=max(s,b.w*k*exp(-e*e*.09)*(h<-.2?.35:1.)); } return mix(vec3(.98,1.,1.02)*1.25,vec3(1.,.96,.88),uNight)*s; } // by day this is the light that bounces around under the roof
`;
export const LIGHT = /* glsl */`
float shTap(sampler2D m,mat4 M,vec3 P,float bias,float r){ vec4 q=M*vec4(P,1.); vec3 c=vec3(q.xy*.5+.5,uRev>.5?1.-q.z:q.z*.5+.5); vec2 e=abs(c.xy-.5)*2.; if(max(e.x,e.y)>.985||c.z>1.) return -1.;
  float a=ign(gl_FragCoord.xy)*6.283,s=0.; mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a)); for(int i=0;i<6;i++){ float f=(float(i)+.5)/6.,t=float(i)*2.399; float z=texture(m,c.xy+R*vec2(cos(t),sin(t))*sqrt(f)*r).r; s+=step(c.z-bias,uRev>.5?1.-z:z); } return s/6.; }
float shadowAt(vec3 P,vec3 N){ if(uShOn<.5) return 1.; float s=shTap(uSh0,uShM0,P+N*uShPx.x*1.5,.00025,.0011); if(s<0.) s=shTap(uSh1,uShM1,P+N*uShPx.y*1.5,.0004,.0009); return s<0.?1.:s; }
vec3 skyRefl(vec3 R){ float t=sat(R.y); return mix(mix(uGndCol,uHorCol,smoothstep(-.12,.05,R.y)),uSkyCol,sqrt(t)); }
vec3 fogIt(vec3 c,vec3 P){ vec3 v=P-uEye; float d=length(v),f=1.-exp(-pow(d*uFogD,1.2)); return mix(c,uFogCol+uSunCol*pow(sat(dot(v/d,uSunDir)),6.)*.06,f); }
`;

// pattern ids used by the palette in kit.js
export const PAT = { paint:0, concrete:1, granite:2, terrazzo:3, tile:4, mosaic:5, steel:6, panel:7, perf:8, slats:9, light:10, dots:11, bars:12, tread:13, brick:14, asphalt:15, grass:16, ballast:17, wood:18, seam:19, paver:20, screen:21, mesh:22, rubber:23, water:24, flow:25 };

const VERT = COMMON+/* glsl */`
uniform mat4 uToLocal; in vec4 aCol; in vec4 aM; in vec2 aS; out vec3 vW,vL,vN,vC; out vec2 vU; flat out vec4 vM; flat out vec2 vS;
void main(){ mat4 I=mat4(1.);
#ifdef USE_INSTANCING
  I=instanceMatrix;
#endif
  vec4 l=I*vec4(position,1.); vec4 w=modelMatrix*l; vW=w.xyz; vL=(uToLocal*w).xyz; vN=mat3(modelMatrix)*(mat3(I)*normal); vC=lin(aCol.rgb);
#ifdef USE_INSTANCING_COLOR
  vC*=instanceColor;
#endif
  vU=uv; vM=vec4(aM.x,aM.y/255.,aM.z/255.,aM.w/16.); vS=aS*.01; gl_Position=projectionMatrix*(modelViewMatrix*l); }`;

const FRAG = COMMON+LIGHT+PADS+LAMPD+LAMPS+/* glsl */`
in vec3 vW,vL,vN,vC; in vec2 vU; flat in vec4 vM; flat in vec2 vS; out vec4 o;
uniform float uIn,uLevel,uBright,uFade; uniform vec3 uWarm,uFloorC; uniform sampler2D uLit; uniform vec4 uLitBox; uniform vec2 uLitY; uniform samplerCube uProbe; uniform vec3 uProbeP,uProbeA,uProbeB; uniform float uProbeOn; uniform mat4 uToLocal;
float aastep(float e,float x){ float w=max(fwidth(x),1e-5); return sat((x-e)/w+.5); }
// how much of this pixel is joint, for joints of width w every s metres; fades to the average far away
float joint1(float x,float s,float w){ float f=max(fwidth(x),1e-5),d=abs(fract(x/s+.5)-.5)*s; float k=sat((w*.5-d)/f+.5)*min(1.,w/f*1.2); return mix(k,w/s,sat(f/s*1.6-.4)); }
vec3 bump(vec3 N,float h,float k){ vec3 px=dFdx(vW),py=dFdy(vW),r1=cross(py,N),r2=cross(N,px); float det=dot(px,r1); return normalize(abs(det)*N-k*sign(det)*(dFdx(h)*r1+dFdy(h)*r2)); }
void main(){
  if(uFade<1.&&ign(gl_FragCoord.xy)>uFade) discard;
  int k=int(vM.x+.5); if(k==22){ vec2 q=fract(vU/max(vS,vec2(.01)))-.5; if(max(abs(q.x),abs(q.y))<.40&&fwidth(vU.x)<vS.x*.5) discard; }
  if(uPass>.5&&uPass<1.5){ o=vec4(1.); return; }
  vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; vec3 G=N; vec3 V=normalize(uEye-vW); float dist=length(uEye-vW);
  vec3 c=vC; float ro=vM.y,me=vM.z,em=vM.w,ao=1.; vec2 p=vU,S=max(vS,vec2(.001)); vec2 id=floor(p/S+.0001); float fw=max(fwidth(p.x),fwidth(p.y)),fine=sat(1.-fw*40.),near=sat(1.-fw*160.);
  vec4 n1=ns(p*.13),n2=ns(p*.9+.37);
  if(k==0){ c*=.97+.06*n1.x; }
  else if(k==1){ float f=ns(p*2.3).y; c*=.84+.20*n1.x+.14*n2.y; c*=1.-.10*smoothstep(.62,.78,ns(p*vec2(.35,.06)).z); c*=1.-.35*fine*step(.86,f)*step(.6,n2.x); float j=vS.x>.01?max(joint1(p.x,S.x,.012),joint1(p.y,S.y,.012)):0.; c*=1.-.45*j; ro+=.1*n2.x; }
  else if(k==2||k==3||k==4||k==5||k==20){ float r=h21(id+.5); float w=k==5?.0025:k==20?.006:k==2?.0025:.004; float j=max(joint1(p.x,S.x,w),joint1(p.y,S.y,w)); vec3 b=c;
    if(k==2){ float a=ns(p*7.1).x,bb=ns(p*13.7+.3).y,d=ns(p*21.3).z; vec3 q=c*(.80+.42*a); q=mix(q,c*.34,smoothstep(.60,.74,bb)*.8); q=mix(q,min(c*1.65+.05,vec3(.9)),smoothstep(.64,.78,d)*.7); b=mix(c,q,sat(1.-fw*90.)*.85); b*=.93+.13*r; ro=ro+.05*a; }
    if(k==3){ vec2 g=p*46.; vec2 gi=floor(g),gf=fract(g)-.5; float q=h21(gi),z=length(gf+vec2(h21(gi+3.)-.5,h21(gi+7.)-.5)*.5); vec3 chip=mix(c*.45,min(c*1.6+.08,vec3(.92)),q); b=mix(c,chip,(1.-smoothstep(.22,.34,z))*sat(1.-fw*120.)*.8); b*=.96+.07*n1.x; }
    if(k==4){ b*=.95+.08*r; } if(k==5){ b*=.80+.38*r; } if(k==20){ b*=.80+.25*r+.12*n2.x; }
    vec3 jc=k==20?c*.35:mix(c*.42,vec3(.20),.25); c=mix(b,jc,j*(k==2?.6:.85)); ro=mix(ro,.8,j*.8); if(near>0.) N=bump(N,(1.-j)*.0012,near); if((k==2||k==4)&&near>0.) N=normalize(N+(vec3(h21(id+11.),h21(id+17.),h21(id+23.))-.5)*.006); }
  else if(k==6){ float g=ns(vec2(p.x*.6,p.y*46.)).x,g2=ns(vec2(p.x*.11,p.y*9.)).y; c*=.86+.18*g*fine+.08*g2; ro=ro+.12*(g-.5)*fine; float j=vS.x>.01?max(joint1(p.x,S.x,.004),joint1(p.y,S.y,.004)):0.; c*=1.-.7*j; }
  else if(k==7){ float r=h21(id+.5),j=max(joint1(p.x,S.x,.010),joint1(p.y,S.y,.010)); c*=.965+.05*r+.03*n1.x; c*=1.-.72*j; if(near>0.) N=normalize(bump(N,(1.-j)*.003,near)+(vec3(h21(id+1.),h21(id+2.),h21(id+3.))-.5)*.012); }
  else if(k==8){ vec2 g=p*62.; vec2 gf=fract(g)-.5; float h=1.-smoothstep(.20,.30,length(gf)); h=mix(.17,h,sat(1.-fw*110.)); float j=max(joint1(p.x,S.x,.008),joint1(p.y,S.y,.008)); c*=1.-.62*h; c*=1.-.65*j; }
  else if(k==9){ float q=abs(fract(p.x/S.x)-.5)*2.; float f=sat(fwidth(p.x)/S.x*1.5); float gap=smoothstep(.50,.62,q); gap=mix(gap,.42,f); c*=mix(1.,.10,gap); ao*=mix(1.,.6,gap); }
  else if(k==11){ vec2 g=fract(p/.05)-.5; float d=length(g),h=1.-smoothstep(.24,.36,d); c*=mix(.90,.82+.34*h,sat(1.-fw*35.)); if(near>0.) N=bump(N,h*.005,near); float j=max(joint1(p.x,.3,.004),joint1(p.y,.3,.004)); c*=1.-.35*j; }
  else if(k==12){ float g=abs(fract(p.y/.075)-.5)*2.,h=1.-smoothstep(.42,.58,g); c*=mix(.9,.82+.30*h,sat(1.-fw*25.)); if(near>0.) N=bump(N,h*.005,near); float j=max(joint1(p.x,.3,.012),joint1(p.y,.3,.004)); c*=1.-.35*j; }
  else if(k==13){ float g=abs(fract(p.y/.009)-.5)*2.; float h=smoothstep(.35,.65,g); c*=mix(.62,.35+.65*h,sat(1.-fw*180.)); }
  else if(k==14){ float row=floor(p.y/.075); vec2 q=vec2(p.x+mod(row,2.)*.1125,p.y); vec2 b=vec2(floor(q.x/.225),row); float j=max(joint1(q.x,.225,.010),joint1(q.y,.075,.010)); c*=.78+.40*h21(b); c=mix(c,vec3(.42,.40,.37),j*.8); if(near>0.) N=bump(N,(1.-j)*.003,near); }
  else if(k==15){ float a=ns(p*3.7).x,b=ns(p*11.).y; c*=.80+.22*n1.x+.22*a*fine+.22*b*near; ro=.85-.5*uWet*smoothstep(.45,.6,n1.y); }
  else if(k==16){ float a=ns(p*.043).x,b=ns(p*1.9).y,d=ns(p*7.3).z; c*=vec3(.72+.55*a,.76+.44*a,.7+.4*a); c*=.70+.35*b*fine+.35*d*near+.12; }
  else if(k==17){ float a=ns(p*5.3).x,b=ns(p*9.7+.4).y; c*=.45+.75*a*b*1.7; ro=.95; if(near>0.) N=bump(N,a*.02,near); }
  else if(k==18){ float r=h21(vec2(id.y,3.)); vec4 g=ns(vec2(p.x*.35+r*7.,p.y*5.)); c*=.78+.34*g.x+.12*r; float j=max(joint1(p.y,S.y,.004),joint1(p.x+r*S.x,S.x,.004)); c*=1.-.6*j; }
  else if(k==19){ float q=abs(fract(p.x/S.x)-.5)*2.; float s=smoothstep(.90,.97,q); s=mix(s,.06,sat(fwidth(p.x)/S.x*2.)); c*=.94+.08*n1.x; c*=1.-.35*s; if(fine>0.) N=bump(N,s*.03,fine); }
  else if(k==21){ em*=.94+.06*sin(p.y*900.); }
  else if(k==23){ vec2 g=fract(p/.028)-.5; float h=1.-smoothstep(.26,.36,length(g)); c*=mix(.95,.88+.3*h,near); }
  else if(k==24){ N=normalize(N+vec3(ns(p*.021+uTime*.004).x-.5,0.,ns(p*.023-uTime*.003).y-.5)*.14*sat(1.-dist*.0003)); ro=.08; }
  else if(k==25){ float q=fract(p.x/S.x-uTime*S.y); em*=smoothstep(0.,.5,q)*smoothstep(1.,.75,q); }
  vec3 emi=c*em; if(k==10||k==21||k==25){ float j=vS.x>.01&&k==10?max(joint1(p.x,S.x,.012),joint1(p.y,S.y,.012)):0.; o=vec4(emi*(1.-.5*j)*mix(1.,.35+.65*uNight,(1.-uIn)*step(9.5,float(k))*step(float(k),10.5)),1.); if(uIn<.5) o.rgb=fogIt(o.rgb,vW); return; }
  float nv=sat(dot(N,V)); vec3 F0=mix(vec3(.04),c,me),F=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.); vec3 R=reflect(-V,N); vec3 col;
  if(uIn>.5){ // indoors: light from the fittings, held in a small map of the floor plan
    vec2 q=(vL.xz-uLitBox.xy)/uLitBox.zw; float L=texture(uLit,q).r; vec3 ln=mat3(uToLocal)*N; float hy=sat((vL.y-uLitY.x)/max(uLitY.y,.1));
    float up=sat(ln.y),dn=sat(-ln.y),sd=1.-abs(ln.y); float Lm=mix(L,1.,.35+.4*hy); vec3 E=uWarm*(up*L*1.02+sd*mix(.62,.80,hy)*Lm*(.94+.06*dot(ln.xz,vec2(.6,.8))))+(uWarm*uFloorC*(sd*.24*(1.-hy)+up*.05)+uWarm*mix(vec3(dot(uFloorC,vec3(.33))),uFloorC,.5)*dn*2.1*mix(L,1.,.5)); E*=uLevel;
    col=c*(1.-me)*E*ao;
    if(uPass<1.5){ vec3 lr=mat3(uToLocal)*R; vec3 env; if(uProbeOn>.5){ vec3 a=(uProbeB-vL)/lr,b=(uProbeA-vL)/lr,mx=max(a,b); float t=min(min(mx.x,mx.y),mx.z); vec3 d=vL+lr*max(t,0.)-uProbeP; env=textureLod(uProbe,d,ro*6.5+.3).rgb; } else env=uWarm*mix(uFloorC*.3,vec3(.75),smoothstep(-.3,.5,lr.y))*uLevel; col+=env*F*ao*mix(1.,.55,ro); }
    else col+=c*me*.5*uWarm*uLevel;
    col+=emi;
  } else {
    float sh=shadowAt(vW,G),nl=sat(dot(N,uSunDir)),up=N.y*.5+.5; vec3 amb=mix(uGndCol*.62,mix(uHorCol,uSkyCol,up),up*up*.8+.12*up);
    float wet=uWet*sat(N.y); ro=mix(ro,ro*.55,wet); c*=1.-.25*wet; col=c*(1.-me)*(amb*ao*.92+uSunCol*sh*nl*.92); vec3 H=normalize(V+uSunDir); float a2=max(ro*ro,.012); a2*=a2; float nh=sat(dot(N,H)),d=nh*nh*(a2-1.)+1.; col+=uSunCol*sh*nl*F*min(a2/(3.14*d*d),12.)*.35;
    col+=mix(skyRefl(R),mix(uHorCol,uSkyCol,.4)*.8,ro)*F*ao*mix(1.,.5,ro)*(R.y<-.02?.6:1.); col+=emi*mix(.5,.7,uNight); col+=c*(1.-me*.6)*ao*lampAt(vW,N); if(uPadN>0) col+=c*(1.-me*.6)*ao*padLight(vL,mat3(uToLocal)*N)*.40; col=fogIt(col,vW);
  }
  o=vec4(col*uBright,1.); }`;

const GLASS = COMMON+LIGHT+/* glsl */`
in vec3 vW,vL,vN,vC; in vec2 vU; flat in vec4 vM; flat in vec2 vS; out vec4 o; uniform float uIn,uLevel,uFade; uniform vec3 uWarm; uniform samplerCube uProbe; uniform float uProbeOn; uniform mat4 uToLocal; uniform vec3 uProbeP,uProbeA,uProbeB;
void main(){ if(uPass>.5&&uPass<1.5) discard; vec3 N=normalize(vN),V=normalize(uEye-vW); if(dot(N,V)<0.) N=-N; float f=.045+.955*pow(1.-sat(dot(N,V)),5.); vec3 R=reflect(-V,N),env; if(uIn>.5){ vec3 lr=mat3(uToLocal)*R; if(uProbeOn>.5&&uPass<1.5){ vec3 mx=max((uProbeB-vL)/lr,(uProbeA-vL)/lr); env=textureLod(uProbe,vL+lr*max(min(min(mx.x,mx.y),mx.z),0.)-uProbeP,.6).rgb; } else env=uWarm*.6*uLevel; } else env=skyRefl(R)+uSunCol*pow(sat(dot(R,uSunDir)),500.)*2.;
  float a=vM.y; vec3 c=vC*(uIn>.5?uWarm*uLevel*.7:mix(uHorCol,uSkyCol,.5)*.8); o=vec4(c*a+env*f,a+f*(1.-a)); o*=uFade; if(uIn<.5) o.rgb=mix(o.rgb,fogIt(o.rgb/max(o.a,.01),vW)*o.a,.999); }`;

// per-zone values: a zone is one indoor space (a concourse, a platform hall) or the open air
export const zoneUniforms = () => ({ uIn: { value: 0 }, uLevel: { value: 1 }, uBright: { value: 1 }, uFade: { value: 1 }, uWarm: { value: new THREE.Color(1, .985, .95) }, uFloorC: { value: new THREE.Color(.4,.39,.37) }, uLit: { value: white }, uLitBox: { value: new THREE.Vector4(0,0,1,1) }, uLitY: { value: new THREE.Vector2(0, 4) }, uProbe: { value: null }, uProbeOn: { value: 0 }, uProbeP: { value: new THREE.Vector3() }, uProbeA: { value: new THREE.Vector3() }, uProbeB: { value: new THREE.Vector3() }, uToLocal: { value: new THREE.Matrix4() }, uPadN: { value: 0 }, uPadA: { value: Array.from({ length: 14 }, () => new THREE.Vector4()) }, uPadB: { value: Array.from({ length: 14 }, () => new THREE.Vector4()) } });
// open platforms, bridges and covered walks have lamps too: each is a strip with a floor height, lit by lamps after dark and by bounced daylight before. strips: [[s, t, yaw, half length, half width, y, power], ...]
export function setPads(u, strips) { const n = Math.min(14, strips.length); u.uPadN.value = n; for (let i = 0; i < n; i++) { const [s, t, yaw, l, w, y, p = 1] = strips[i]; u.uPadA.value[i].set(s, t, l, w); u.uPadB.value[i].set(Math.cos(yaw), Math.sin(yaw), y, p); } }
export function builtMaterial(zu, o = {}) { return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...U, ...LAMPU, ...zu }, vertexShader: VERT, fragmentShader: FRAG, side: o.side ?? THREE.FrontSide, ...o.extra }); }
export function glassMaterial(zu) { return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...U, ...zu }, vertexShader: VERT, fragmentShader: GLASS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }); }
// depth runs backwards (near is large), so the pull towards the eye is a positive offset there
// drawn signs: the picture is the colour; vM.w is how strongly it glows (0 = lit like paint)
export function signMaterial(zu, tex) { return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...U, ...zu, uTex: { value: tex } }, transparent: true, depthWrite: true, polygonOffset: true, polygonOffsetFactor: U.uRev.value ? 2 : -2, polygonOffsetUnits: U.uRev.value ? 2 : -2, vertexShader: VERT, fragmentShader: COMMON+LIGHT+PADS+`in vec3 vW,vL,vN,vC; in vec2 vU; flat in vec4 vM; flat in vec2 vS; out vec4 o; uniform sampler2D uTex,uLit; uniform vec4 uLitBox; uniform float uIn,uLevel,uFade; uniform vec3 uWarm; uniform mat4 uToLocal;
void main(){ vec4 t=texture(uTex,vU); if(t.a<.04||(uPass>.5&&uPass<1.5&&t.a<.5)) discard; vec3 c=t.rgb/max(t.a,.01); vec3 N=normalize(vN); vec3 E; if(uIn>.5) E=uWarm*uLevel*mix(texture(uLit,(vL.xz-uLitBox.xy)/uLitBox.zw).r,1.,.5)*.86; else { float up=N.y*.5+.5; E=mix(uGndCol*.6,mix(uHorCol,uSkyCol,up),up)+uSunCol*shadowAt(vW,N)*sat(dot(N,uSunDir)); if(uPadN>0) E+=padLight(vL,mat3(uToLocal)*N)*.40; } vec3 col=c*vC*(E*(1.-sat(vM.w))+vM.w*mix(1.,mix(1.35,.55,uNight),1.-uIn)); if(uIn<.5) col=fogIt(col,vW); o=vec4(col*uFade*t.a,t.a*uFade); }`, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); }
