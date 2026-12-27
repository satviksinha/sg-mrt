// Escalators in their three looks, a stair, a lift and a travelator, between two floors 5 m apart.
import { M, mat } from '../core/kit.js'; import { escalator, stair, lift, travelator, escRun, stairRun } from './moves.js';
export const inside = true, view = [-5, 1.65, 5, -1.1, .05, 65];
export function build(k, q) {
  const R = 5, run = escRun(R); k.zone('hall', { y: 0, h: 8.4, warm: '#fffaf0', floor: '#8a857c' });
  k.rect(-12, -12, 34, 12, 0, M.granite); k.rect(-12, -12, 34, 12, 8.4, M.ceiling, { down: true }); k.wall(-12, -12, 34, -12, 0, 8.4, mat(M.enamel, '#d8dfe0')); k.wall(34, 12, -12, 12, 0, 8.4, mat(M.enamel, '#e6e2d6')); k.wall(34, -12, 34, 12, 0, 8.4, M.tile); k.wall(-12, 12, -12, -12, 0, 8.4, M.tile);
  for (let x = -9; x < 34; x += 6) for (const z of [-8, -3, 3, 8]) k.light(x, 8.39, z, 4, .3);
  // the upper floor, open over the stairs
  k.prism([[run, -12], [34, -12], [34, 12], [run, 12]], [[[20.95, 5.95], [23.05, 5.95], [23.05, 8.05], [20.95, 8.05]]], R-.4, R, mat(M.panel, '#dedfdc'), { top: M.granite });
  k.at(0, 0, -7, 0, () => escalator(k, { rise: R, dir: 'up', line: 'NS' })); k.at(0, 0, -5.3, 0, () => escalator(k, { rise: R, dir: 'down', line: 'TE' })); k.at(0, 0, 1.2, 0, () => escalator(k, { rise: R, dir: 'up', line: 'DT' }));
  k.at(0, 0, -2, 0, () => stair(k, { rise: R, width: 4, run })); k.at(22, 0, 7, 0, () => lift(k, { levels: [0, R], names: ['B2', 'B1'] })); k.at(-6, 0, 10, 0, () => travelator(k, { length: 24 }));
  k.at(3, 0, 5, 0, () => stair(k, { rise: 1.65, width: 2.2, sides: 'wall' }));
}
