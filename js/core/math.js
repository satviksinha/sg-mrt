// Small shared helpers. World axes: x east, y up, z south, metres.
export const LON0 = 103.8198, LAT0 = 1.3521, KX = 111288.5, KZ = 110575.5;
export const toXZ = (lon, lat) => [(lon-LON0)*KX, -(lat-LAT0)*KZ];
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a+(b-a)*t;
export const smooth = (a, b, x) => { const t = clamp((x-a)/(b-a), 0, 1); return t*t*(3-2*t); };
export const mod = (a, n) => ((a%n)+n)%n;
// seeded random numbers, so a station looks the same on every visit
export function rng(seed) { let a = seed >>> 0; return () => { a = a+0x6D2B79F5 | 0; let t = Math.imul(a^a >>> 15, 1|a); t = t+Math.imul(t^t >>> 7, 61|t)^t; return ((t^t >>> 14) >>> 0)/4294967296; }; }
export const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
// local (s along, t across) to world offsets and back, for a frame at x,z turned by yaw
export const place = (f, s, t) => [f.x+Math.cos(f.yaw)*s-Math.sin(f.yaw)*t, f.z+Math.sin(f.yaw)*s+Math.cos(f.yaw)*t];
export const unplace = (f, x, z) => { const dx = x-f.x, dz = z-f.z, c = Math.cos(f.yaw), n = Math.sin(f.yaw); return [c*dx+n*dz, -n*dx+c*dz]; };
export const inRing = (r, x, y) => { let c = false; for (let i = 0, j = r.length-1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > y) != (b[1] > y) && x < (b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]) c = !c; } return c; };
