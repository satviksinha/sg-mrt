// Reads data/island/*.bin (made by tools/build_island.py). Format: docs/notes/island-format.md
// Plain data only, no three.js. World axes: x east, z south, metres; heights above mean sea level.
const DIR = new URL('../../data/island/', import.meta.url);
const TYPES = { i16: Int16Array, u16: Uint16Array, u8: Uint8Array, i8: Int8Array, i32: Int32Array };

async function unpack(name) {
  const r = await fetch(new URL(name, DIR));
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  return decode(await r.arrayBuffer());
}
/** One file -> { head, a: { arrayName: TypedArray } }. */
export async function decode(buf) {
  let b = new Uint8Array(buf);
  if (b[0] === 0x1f && b[1] === 0x8b) // still gzipped (a server may already have undone it)
    b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  if (String.fromCharCode(...b.subarray(0, 4)) !== 'SGI1') throw new Error('not an SGI1 file');
  const n = new DataView(b.buffer).getUint32(4, true), head = JSON.parse(new TextDecoder().decode(b.subarray(8, 8 + n))), a = {};
  for (const [name, type, off, len] of head.arrays) a[name] = len ? new TYPES[type](b.buffer, 8 + n + off, len) : new TYPES[type](0);
  return { head, a };
}
// polygons: ring 0 is the outline, the rest are holes; each ring is a flat Float32Array x,z,x,z... without the closing point
function polygons(count, rings, lens, pts, k, ox, oz, make) {
  const out = []; let r = 0, p = 0;
  for (let i = 0; i < count; i++) {
    const rs = [];
    for (let j = 0; j < rings[i]; j++, r++) {
      const f = new Float32Array(lens[r] * 2);
      for (let q = 0; q < lens[r]; q++) { f[2 * q] = pts[p++] * k + ox; f[2 * q + 1] = pts[p++] * k + oz; }
      rs.push(f);
    }
    out.push(make(i, rs));
  }
  return out;
}
const AREA = ['water', 'forest', 'park', 'golf', 'grass', 'beach', 'paved'];
const ROAD = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'local'];
const KIND = ['other', 'house', 'hdb', 'condo', 'commercial', 'industrial', 'public', 'worship', 'canopy', 'station', 'carpark'];
const SRC = ['height tag', 'storeys', 'HDB table', 'estimate'];
const areas = (a, k, ox, oz) => polygons(a.aKind.length, a.aRings, a.aLen, a.aPts, k, ox, oz, (i, rings) => ({ kind: AREA[a.aKind[i]], rings }));
function roads(a, k, ox, oz) {
  const out = []; let p = 0;
  for (let i = 0; i < a.rLen.length; i++) {
    const f = new Float32Array(a.rLen[i] * 2), t = 4 * i;
    for (let q = 0; q < a.rLen[i]; q++) { f[2 * q] = a.rPts[p++] * k + ox; f[2 * q + 1] = a.rPts[p++] * k + oz; }
    out.push({ kind: ROAD[a.rAttr[t]], width: a.rAttr[t + 1] / 4, layer: a.rAttr[t + 2] - 8, link: !!(a.rAttr[t + 3] & 1), oneway: !!(a.rAttr[t + 3] & 2), pts: f });
  }
  return out;
}
/** Everything the whole-island view needs. */
export async function loadBase() {
  const { head, a } = await unpack('base.bin'), T = head.terrain, h = new Float32Array(T.nx * T.nz);
  for (let j = 0, i = 0; j < T.nz; j++) for (let k = 0, v = 0; k < T.nx; k++, i++) h[i] = (v += a.terrain[i]) / 10; // each row is stored as steps from its left neighbour
  const heightAt = (x, z) => {
    const u = Math.min(Math.max((x - T.x0) / T.cell, 0), T.nx - 1.001), v = Math.min(Math.max((z - T.z0) / T.cell, 0), T.nz - 1.001), i = u | 0, j = v | 0, s = u - i, t = v - j, q = j * T.nx + i;
    return (h[q] * (1 - s) + h[q + 1] * s) * (1 - t) + (h[q + T.nx] * (1 - s) + h[q + T.nx + 1] * s) * t;
  };
  const boxes = [];
  for (let i = 0; i < a.box.length; i += 8) boxes.push({ x: a.box[i], z: a.box[i + 1], w: a.box[i + 2] / 10, d: a.box[i + 3] / 10, angle: a.box[i + 4] / 10000 * Math.PI, h: a.box[i + 5] / 10, ground: a.box[i + 6] / 10, kind: KIND[a.box[i + 7]] });
  return {
    terrain: { ...T, h }, heightAt, boxes, areas: areas(a, 1, 0, 0), roads: roads(a, 1, 0, 0), landmarks: head.landmarks.map(([name, x, z, h]) => ({ name, x, z, h })),
    land: polygons(a.landKind.length, a.landRings, a.landLen, a.landPts, 1, 0, 0, (i, rings) => ({ country: a.landKind[i] ? 'MY' : 'SG', rings })),
    tiles: new Map(head.tiles.map(([i, j, buildings, bytes]) => [`${i}_${j}`, { i, j, buildings, bytes }])),
  };
}
/** The 1 km tile that holds world point x,z is i = floor(x/1000), j = floor(z/1000); ask only for tiles listed in base.tiles. */
export async function loadTile(i, j) {
  const { head, a } = await unpack(`t_${i}_${j}.bin`), [ox, oz] = head.origin;
  return {
    i, j, areas: areas(a, .1, ox, oz), roads: roads(a, .1, ox, oz),
    buildings: polygons(a.bG.length, a.bRings, a.bLen, a.bPts, .1, ox, oz, (n, rings) => ({ rings, h: a.bH[2 * n] / 10, base: a.bH[2 * n + 1] / 10, ground: a.bG[n] / 10, kind: KIND[a.bAttr[2 * n]], heightFrom: SRC[a.bAttr[2 * n + 1]], main: n < head.main })),
  };
}
