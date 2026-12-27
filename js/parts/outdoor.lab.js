// Open-air check: sun, shadows, glass, grass, lights at night.
import { M, mat } from '../core/kit.js';
export const view = [-16, 5, 20, -.6, -.12, 55];
export function build(k) {
  k.rect(-400, -400, 400, 400, 0, M.grass); k.rect(-60, -4, 60, 4, .02, M.asphalt); k.rect(-20, -12, 20, -4, .15, M.paver);
  k.box(0, .15, -9, 14, 3.4, 5, mat(M.panel, '#e6e4dc')); k.sweep([[-4,0],[-2,.8],[0,1.05],[2,.8],[4,0]], [[-9,3.6,-9],[9,3.6,-9]], mat(M.seam, '#7d2a22'), { smooth: true, two: true });
  for (let x = -7; x <= 7; x += 3.5) { k.cyl(x, -5, .15, 3.6, .18, .18, M.gloss); } k.glass([-7,.2,-5], [7,.2,-5], [7,3,-5], [-7,3,-5]); for (let i = 0; i < 8; i++) k.box(-60+i*18, 0, -40, 12, 20+i*5, 10, mat(M.concrete, '#cfc6b4'));
  k.quad([-3,2.6,-6.4], [3,2.6,-6.4], [3,3.1,-6.4], [-3,3.1,-6.4], M.lamp);
}
