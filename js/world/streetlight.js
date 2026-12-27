// Street light after dark, for any shader: the uniforms and lampAt(place, normal). Imports nothing but sizes, so the kit in js/core may use it.
import * as THREE from '../../lib/three.module.min.js';
import { CELL, NL } from './const.js';
const f1 = v => { const s = String(v); return /[.e]/.test(s) ? s : s+'.'; };
export const LAMPU = { uStL: { value: null }, uSIdx: { value: null }, uOrgM: { value: new THREE.Vector2() }, uOrgT: { value: new THREE.Vector2() } };
// the declarations that go with LAMPS, for a shader that does not have them yet
export const LAMPD = `precision highp sampler2DArray; uniform sampler2D uSIdx; uniform vec2 uOrgM,uOrgT; `;
// Street light after dark near an exit: from a small picture for each street cell (street.js), r = light on the ground, g = height of the ground.
// P is the place in the scene, N its normal. Needs the uniforms of LU and COMMON; costs nothing by day.
export const LAMPS = `uniform sampler2DArray uStL;
vec3 lampAt(vec3 P,vec3 N){ if(uNight<.05) return vec3(0.); vec2 t=P.xz+uOrgM,cl=floor(t/${f1(CELL)}); ivec2 a=ivec2(cl)+ivec2(floor(uOrgT+.5))*8; vec4 d=texelFetch(uSIdx,a&31,0); if(d.g<=0.||int(d.b)!=a.x||int(d.a)!=a.y) return vec3(0.); vec4 q=textureLod(uStL,vec3(((t-cl*${f1(CELL)})/${f1(CELL)}*${f1(NL-1)}+.5)/${f1(NL)},d.r),0.);
 float h=P.y-q.g*127.5; if(h<-3.||h>16.) return vec3(0.); float k=N.y>0.?mix(.62*smoothstep(12.,4.,h),smoothstep(7.,5.,h),N.y):mix(.62*smoothstep(12.,4.,h),.42*smoothstep(16.,7.,h),-N.y); return vec3(1.,.83,.62)*q.r*1.275*k*d.g*uNight*.56; }
`;
