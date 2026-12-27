// Sizes the page and its worker agree on.
export const RECT = { x0: -30000, z0: -19000, x1: 32700, z1: 17000 }; // the painted map of the whole island
export const N = 512, PAD = 8, SPAN = 1000+PAD*2;                      // one square's own map, with a margin
export const HG = { cell: 15, nx: 3601, nz: 2001, x0: -25500, z0: -14400 }; // height grid
// Around the halls that stand on the street the ground has a finer grid of its own: patches of whole 15 m cells cut into 1 m squares.
// A patch is { i0, j0, ni, nj, w, h }: first cell, size in cells, points in a row, heights. Its edge lies exactly on the coarse ground.
export const SUB = 15, FC = HG.cell/SUB;
export function usePatches(A, L) { const w = (HG.nx>>4)+1, B = new Uint8Array(w*((HG.nz>>4)+1)), G = []; for (const p of L) for (let b = p.j0>>4; b <= p.j0+p.nj-1>>4; b++) for (let a = p.i0>>4; a <= p.i0+p.ni-1>>4; a++) { const k = b*w+a; if (!B[k]) { G.push([]); B[k] = G.length; } G[B[k]-1].push(p); } A.P = { w, B, G, L }; return A; }
// the drawn ground height: each cell is two flat triangles split from its north-west to its south-east corner
const tri = (A, w, q, s, t) => { const a = A[q], d = A[q+w+1]; return s > t ? a+(A[q+1]-a)*s+(d-A[q+1])*t : a+(A[q+w]-a)*t+(d-A[q+w])*s; };
export function heightOf(A, x, z) { const u = (x-HG.x0)/HG.cell, v = (z-HG.z0)/HG.cell; if (!(u >= 0 && v >= 0 && u < HG.nx-1 && v < HG.nz-1)) return 0; const i = u|0, j = v|0, P = A.P; if (P) { const b = P.B[(j>>4)*P.w+(i>>4)]; if (b) for (const p of P.G[b-1]) if (i >= p.i0 && j >= p.j0 && i < p.i0+p.ni && j < p.j0+p.nj) { const e = (u-p.i0)*SUB, f = (v-p.j0)*SUB, m = e|0, n = f|0; return tri(p.h, p.w, n*p.w+m, e-m, f-n); } } return tri(A, HG.nx, j*HG.nx+i, u-i, v-j); }
export const inPatch = (A, x, z) => { const P = A.P; if (!P) return false; const i = (x-HG.x0)/HG.cell|0, j = (z-HG.z0)/HG.cell|0, b = P.B[(j>>4)*P.w+(i>>4)]; return !!b && P.G[b-1].some(p => i >= p.i0 && j >= p.j0 && i < p.i0+p.ni && j < p.j0+p.nj); };
export const CELL = 125, SP = 1024, SPAD = .5, NL = 64;                             // street level: size of a cell, its picture in pixels, margin
