// A sample hall that uses the kit once in every way: copy from here.
import { M, mat } from '../core/kit.js';
export const inside = true, view = [-14, 1.65, 3.2, -1.35, -.06, 65];
export function build(k) {
  k.zone('hall', { y: 0, h: 3.6, warm: '#fffaf0', floor: '#8a857c' });
  k.rect(-20, -7, 20, 7, 0, M.granite); k.rect(-20, -7, 20, 7, 3.6, mat(M.ceiling, null, { size: [1.2, .6] }), { down: true });
  k.wall(-20, -7, 20, -7, 0, 3.6, mat(M.enamel, '#d8dfe0')); k.wall(20, 7, -20, 7, 0, 3.6, mat(M.enamel, '#c43b2e')); k.wall(20, -7, 20, 7, 0, 3.6, M.tile); k.wall(-20, 7, -20, -7, 0, 3.6, M.brick);
  for (let x = -16; x <= 16; x += 8) { k.cyl(x, 0, 0, 3.6, .42, .42, M.steel, { n: 40 }); k.solid(x, 0, .84, .84, 0, 3.6); for (const z of [-3.5, 3.5]) k.light(x, 3.59, z, 6, .3); }
  k.rect(-20, 5.8, 20, 6.1, .004, M.tactileDots); k.rect(-20, 4.9, 20, 5.2, .004, M.tactileBars);
  k.instance('bench', 4, 0, -2, 0, q => { q.box(0, .38, 0, 1.8, .07, .45, mat(M.wood), { bevel: .02 }); for (const x of [-.7, .7]) q.box(x, 0, 0, .08, .38, .4, M.steel, { bevel: .01 }); q.solid(0, 0, 1.8, .45, 0, .45); }); k.instance('bench', 8, 0, -2, .4, () => {});
  k.tube([[-6,0,3],[-6,1,3],[-5.8,1.1,3],[-2,1.1,3],[-1.8,1,3],[-1.8,0,3]], .025, M.chrome); k.glass([-6,.1,3], [-1.8,.1,3], [-1.8,.95,3], [-6,.95,3]);
  k.box(0, 0, -4, 1.2, 1.1, .6, M.steelPanel, { bevel: .04 }); k.sweep([[-.1,0],[-.1,.3],[.1,.3],[.1,0]], [[10,.5,-5],[14,.5,-5],[16,1.5,-4]], M.gloss, { closed: true });
  const c = k.text.cell('demo', 2.4, .45, (g, W, H) => { g.fillStyle = '#111'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffcd00'; g.fillRect(0, 0, H, H); g.fillStyle = '#111'; g.font = `700 ${H*.8}px sans-serif`; g.textAlign = 'center'; g.fillText('A', H/2, H*.79); g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `600 ${H*.42}px sans-serif`; g.fillText('Bishan Road', H*1.25, H*.65); }); k.sign(c, -4, 2.7, 0, 2.4, .45, { yaw: -Math.PI/2, glow: .9, two: true });
  const door = k.moving(q => q.box(0, 0, 0, .9, 1.1, .03, mat(M.gloss, '#d2452f')), 2, 0, 2); k.tick((dt, t) => { door.position.x = .5+.5*Math.sin(t); });
}
