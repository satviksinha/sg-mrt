// The surface of everything along the line: concrete, ballast with its sleepers, rails, tunnel rings, fences. Outdoors it is lit
// like the rest of the world; in a tunnel by its own row of lamps, worked out from how far along the track a point is.
import * as THREE from '../../lib/three.module.min.js';
import { U, COMMON, LIGHT } from '../core/shader.js';
import { LAMPU, LAMPD, LAMPS } from './streetlight.js';
export const TY = { concrete: 0, ballast: 1, rail: 2, cover: 3, steel: 4, lining: 5, lamp: 6, cable: 7, slab: 8, barrier: 9, mesh: 10, grass: 11, groove: 12, run: 13, signal: 14, black: 15, wall: 16, plinth: 17 };
const STREET = LAMPU, SL = LAMPD+LAMPS; // the street lamps shine on piers and the undersides of decks
export const TU = { uHead: { value: 0 }, uFlagTex: { value: null }, uFlagN: { value: 1 } }; // uHead: how strongly the train you are on lights the tunnel

const VERT = COMMON+`in vec4 aCol; in vec4 aT; in vec3 aL; in vec4 aN; out vec3 vW,vN,vC,vL; out vec2 vU; out vec3 vNL; flat out vec4 vT;
void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normal; vC=lin(aCol.rgb); vL=aL; vU=uv; vNL=aN.xyz; vT=vec4(aT.x,aT.y/255.,aT.z/255.,aT.w/255.); gl_Position=projectionMatrix*(viewMatrix*w); }`;
const FRAG = COMMON+LIGHT+SL+`in vec3 vW,vN,vC,vL; in vec2 vU; in vec3 vNL; flat in vec4 vT; out vec4 o; uniform float uHead;
float bar(float x,float s,float w){ float f=max(fwidth(x),1e-5),d=abs(fract(x/s+.5)-.5)*s; float k=sat((w*.5-d)/f+.5)*min(1.,w/f*1.2); return mix(k,w/s,sat(f/s*1.6-.4)); }
vec3 bump(vec3 N,float h,float k){ vec3 px=dFdx(vW),py=dFdy(vW),r1=cross(py,N),r2=cross(N,px); float det=dot(px,r1); return normalize(abs(det)*N-k*sign(det)*(dFdx(h)*r1+dFdy(h)*r2)); }
void main(){ int k=int(vT.x+.5); 
  if(k==10){ vec2 q=abs(fract(vU/vec2(.075,.075))-.5); float f=fwidth(vU.x)/.075; float open=step(max(q.x,q.y),.34); if(f<.8&&open>.5) discard; if(f>=.8&&ign(gl_FragCoord.xy)>.55) discard; }
  if(uPass>.5&&uPass<1.5){ o=vec4(1.); return; }
  vec3 N=normalize(vN+vec3(0.,1e-5,0.)); if(!gl_FrontFacing) N=-N; vec3 G=N,V=normalize(uEye-vW); float dist=length(uEye-vW); vec3 c=vC; vec2 p=vU; float fw=max(fwidth(p.x),fwidth(p.y)),fine=sat(1.-fw*28.),near=sat(1.-fw*140.); float ro=.85,me=0.,em=0.,ao=1.; vec4 n1=ns(p*.11),n2=ns(p*.83+.37);
  if(k==0||k==16){ c*=.80+.24*n1.x+.12*n2.y; float st=ns(vec2(p.x*.9,p.y*.10)).z; c*=1.-.30*smoothstep(.50,.80,st)*(1.-abs(N.y)); if(k==16) c*=1.-.35*max(bar(p.x,2.,.02),bar(p.y,1.2,.014)); else c*=1.-.30*bar(p.x,3.,.016)*step(abs(N.y),.9); }
  else if(k==1){ float a=ns(p*3.1).x,b=ns(p*7.7+.4).y,gr=ns(p*.21).z; c*=(.45+1.15*a*b*1.6)*(.80+.4*gr); float w=abs(vL.y); 
    float sl=bar(p.x,.70,.25); float on=sl*sat((1.27-w)/max(fwidth(vL.y),1e-4)+.5); vec3 sc=vec3(.235,.215,.19)*(.72+.5*h21(vec2(floor(p.x/.7+.5),3.)))*(.8+.35*ns(p*vec2(1.7,.4)).y); c=mix(c,sc,on*.92); float rs=smoothstep(.34,.0,abs(w-.72)); c=mix(c,vec3(.105,.058,.034),rs*.55*(1.-on*.4)); if(near>0.) N=bump(N,on*.05+(1.-on)*a*.035,near); ao*=1.-.25*rs; }
  else if(k==2){ float top=step(.9,N.y); me=top; ro=mix(.9,.26,top); c=mix(vec3(.13,.070,.042)*(.7+.6*n2.x),vec3(.60,.60,.59)*(.88+.14*ns(vec2(p.x*.3,p.y*30.)).x),top); }
  else if(k==3){ c*=.80+.22*n2.x; c*=1.-.45*bar(p.x,5.2,.03); c*=1.-.25*smoothstep(.5,.75,ns(vec2(p.x*.3,p.y*2.)).y); ro=.5; }
  else if(k==4){ ro=.45; me=.55; c*=.85+.2*n1.x; }
  else if(k==5){ float rg=floor(p.x/1.4),rot=mod(rg,2.)*.16+.05; float j=bar(p.x,1.4,.022),jl=0.; { float s=vT.y*16.; float seg=s/6.; float y=p.y+rot*seg*6.; jl=bar(y,seg,.022); vec2 bp=vec2(abs(fract(p.x/1.4)-.5)*1.4,abs(fract(y/seg*2.)-.5)*seg*.5); float bo=smoothstep(.055,.035,length(max(abs(bp-vec2(.56,.10))-vec2(.035,.02),0.)))*fine; c*=1.-.30*bo; vec2 bs=vec2((fract(p.x/1.4)-.5)*1.4,(fract(y/seg+.5)-.5)*seg); float gh=smoothstep(.075,.055,length(bs))*fine; c*=1.-.35*gh; }
     c*=.78+.22*n1.x+.16*n2.x; c*=.93+.12*h21(vec2(rg,floor((p.y+rot*vT.y*16.)/(vT.y*16./6.)))); c*=1.-.42*max(j,jl); float st=ns(vec2(p.x*.55,p.y*.05)).z; c*=1.-.34*smoothstep(.55,.80,st); if(near>0.) N=bump(N,(1.-max(j,jl))*.008,near); }
  else if(k==6){ em=1.; }
  else if(k==7){ c*=.7+.4*n2.x; ro=.55; }
  else if(k==8){ c*=.62+.34*n1.x+.2*n2.y; float w=abs(vL.y); float pl=bar(p.x,.70,.30)*sat((.24-abs(w-.7175))/max(fwidth(vL.y),1e-4)+.5); c=mix(c,vec3(.30,.29,.27)*(.8+.3*n2.x),pl); c*=1.-.45*smoothstep(.22,.0,w)*.8; c=mix(c,vec3(.07,.045,.03),.35*smoothstep(.36,.05,abs(w-.72))); if(near>0.) N=bump(N,pl*.05,near); }
  else if(k==9){ float lv=abs(fract(p.y/.125)-.5)*2.; float f=sat(fwidth(p.y)/.125*1.5); c*=mix(.70+.38*smoothstep(.1,.8,lv),.90,f); c*=1.-.5*bar(p.x,2.5,.07); c*=.92+.1*n1.x; ro=.5; me=.25; }
  else if(k==11){ c*=.60+.5*ns(p*.07).x+.45*ns(p*1.7).y*mix(.5,1.,fine); }
  else if(k==12){ float g=bar(p.y,.21,.055); c*=.80+.22*n1.x+.10*n2.y; c*=1.-.42*g; float st=ns(vec2(p.x*.8,p.y*.12)).z; c*=1.-.32*smoothstep(.48,.80,st); c*=1.-.30*bar(p.x,2.6,.02); }
  else if(k==13){ c*=.82+.2*n1.x+.12*n2.x; c*=1.-.14*sat(1.-abs(p.y-.25)/.22); c*=1.-.4*bar(p.x,13.,.03); }
  else if(k==14){ em=1.; }
  else if(k==17){ c*=.8+.25*n2.x; }
  vec3 col=vec3(0.); float lm=vT.z; // 0 = open air, 1 = tunnel
  if(k==6||k==14){ col=vC*(k==6?mix(1.1,3.4,lm):3.); o=vec4(col,1.); return; }
  if(lm<.995){ float sh=shadowAt(vW,G),nl=sat(dot(N,uSunDir)),up=N.y*.5+.5; vec3 amb=mix(uGndCol*.62,mix(uHorCol,uSkyCol,up),up*up*.8+.12*up)+uSunCol*uSunDir.y*.075*(1.-up); float wet=uWet*sat(N.y); float r2=mix(ro,ro*.6,wet); vec3 b=c*(1.-.25*wet); vec3 F0=mix(vec3(.04),b,me),R=reflect(-V,N),F=F0+(max(vec3(1.-r2),F0)-F0)*pow(1.-sat(dot(N,V)),5.); col=b*(1.-me)*(amb*ao*.92+uSunCol*sh*nl*.92); vec3 H=normalize(V+uSunDir); float a2=max(r2*r2,.012); a2*=a2; float nh=sat(dot(N,H)),d=nh*nh*(a2-1.)+1.; col+=uSunCol*sh*nl*F*min(a2/(3.14*d*d),12.)*.35; col+=mix(skyRefl(R),mix(uHorCol,uSkyCol,.4)*.8,r2)*F*ao*mix(1.,.5,r2)*mix(1.,.25,lm)+c*ao*lampAt(vW,N); }
  if(lm>.005){ // lamps every 10 m on one wall, 2.7 m above the rail
    float sd=vT.w>.5?1.:-1.,S=10.,s0=floor(vL.x/S+.5)*S; vec2 lp=vec2(sd*2.30,2.75); float E=0.,Sp=0.; vec2 nn=vNL.xy; float nl2=max(length(nn),1e-3); nn/=nl2; for(int i=-1;i<2;i++){ vec3 L=vec3(s0+float(i)*S-vL.x,lp-vL.yz); float d2=dot(L,L)+.10; vec3 l=L/sqrt(d2); float nd=dot(nn,l.yz); E+=(max(nd,0.)*.92+.10)/(d2+.35); }
    vec3 lampC=vec3(1.0,.93,.80); vec3 e=lampC*E*1.35+vec3(.030,.030,.032); float dn=max(dot(N,V),0.); e+=vec3(1.,.95,.86)*uHead*(dn*.8+.2)*1.0/(1.+dist*dist*.010); e+=vec3(1.,.97,.92)*max(vNL.z,0.)*.62; 
    vec3 F0=mix(vec3(.04),c,me); float glint=me*(E*.5+uHead*.25*exp(-dist*.05)+.05); col=mix(col,c*(1.-me)*e*ao+F0*glint*lampC,lm); }
  if(lm<.995) col=mix(fogIt(col,vW),col,lm); o=vec4(col,1.); }`;
export const trackMaterial = () => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...U, ...TU, ...STREET }, vertexShader: VERT, fragmentShader: FRAG, side: THREE.FrontSide });

// far away: a plain lit strip. Pieces whose chunk is built in full are folded away in the vertex shader.
export const farMaterial = () => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...U, ...TU }, vertexShader: COMMON+`in vec4 aCol; in float aId; uniform sampler2D uFlagTex; uniform float uFlagN; out vec3 vW,vN,vC; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normal; vC=lin(aCol.rgb); ivec2 q=ivec2(int(mod(aId,64.)),int(aId/64.)); float f=texelFetch(uFlagTex,q,0).r; gl_Position=f>.5?vec4(2.,2.,2.,1.):projectionMatrix*(viewMatrix*w); }`,
  fragmentShader: COMMON+LIGHT+`in vec3 vW,vN,vC; out vec4 o; void main(){ if(uPass>.5&&uPass<1.5){ o=vec4(1.); return; } vec3 N=normalize(vN+vec3(0.,1e-5,0.)); float sh=shadowAt(vW,N),nl=sat(dot(N,uSunDir)),up=N.y*.5+.5; vec3 amb=mix(uGndCol*.62,mix(uHorCol,uSkyCol,up),up*up*.8+.12*up)+uSunCol*uSunDir.y*.075*(1.-up); vec3 c=vC*(amb*.92+uSunCol*sh*nl*.92); o=vec4(fogIt(c,vW),1.); }` });
