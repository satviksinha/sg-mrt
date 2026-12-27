// Drawn panels: signs, maps, adverts, artwork. Each is drawn once on a canvas page and reused.
import * as THREE from '../../lib/three.module.min.js';
const SZ = 2048;
export class Text {
  constructor(o = {}) { this.pages = []; this.cells = new Map(); this.ppm = o.ppm || 200; }
  // cell('exit-A', 1.2, .4, (g, W, H) => draw in pixels, { ppm }) -> pass the result to kit.sign
  cell(key, w, h, draw, o = {}) {
    if (this.cells.has(key)) return this.cells.get(key); let k = o.ppm || this.ppm; k = Math.min(k, (SZ-8)/w, (SZ-8)/h); const W = Math.max(4, Math.round(w*k)), H = Math.max(4, Math.round(h*k)); let P = null, at = null;
    for (const p of this.pages) if (at = this.fit(p, W+4, H+4)) { P = p; break; } if (!P) { const c = document.createElement('canvas'); c.width = c.height = SZ; P = { c, g: c.getContext('2d'), rows: [], y: 0, tex: new THREE.CanvasTexture(c) }; P.tex.colorSpace = THREE.SRGBColorSpace; P.tex.anisotropy = 8; P.tex.generateMipmaps = true; P.tex.minFilter = THREE.LinearMipmapLinearFilter; P.tex.flipY = false; P.tex.premultiplyAlpha = true; this.pages.push(P); at = this.fit(P, W+4, H+4); }
    const [x, y] = [at[0]+2, at[1]+2], g = P.g; g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.translate(x, y); g.textBaseline = 'alphabetic'; draw(g, W, H, k); g.restore(); P.dirty = true; const cell = { page: P, uv: [x/SZ, y/SZ, (x+W)/SZ, (y+H)/SZ], w, h }; this.cells.set(key, cell); return cell; }
  fit(p, w, h) { // smallest free gap that takes this panel; what is left over is split in two. Pages with y set to SZ are private
    if (p.y >= SZ) return null; const F = p.free ||= [[0, 0, SZ, SZ]]; let b = -1, q = 1e9; F.forEach(([, , W, H], i) => { if (W >= w && H >= h) { const s = Math.min(W-w, H-h); if (s < q) { q = s; b = i; } } }); if (b < 0) return null; const [x, y, W, H] = F.splice(b, 1)[0], r = W-w, d = H-h; if (r < d) F.push([x+w, y, r, h], [x, y+h, W, d]); else F.push([x+w, y, r, H], [x, y+h, w, d]); return [x, y]; }
  upload() { for (const p of this.pages) if (p.dirty) { p.tex.needsUpdate = true; p.dirty = false; } }
  dispose() { for (const p of this.pages) p.tex.dispose(); this.pages = []; this.cells.clear(); }
}
