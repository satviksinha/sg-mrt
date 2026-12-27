// Both families of gate, the service centre, kiosks and barriers.
import { M, mat } from '../core/kit.js'; import { gateLine, serviceCentre, ticketMachines, barrier, openGate } from './gates.js';
export const inside = true, view = [-4.5, 1.65, 1, -1.57, -.12, 62];
export function build(k, q) {
  k.zone('hall', { y: 0, h: 3.4, warm: '#fffaf2', floor: '#a39c90' }); k.rect(-10, -14, 14, 14, 0, mat(M.granite, '#bdb6a8', { size: [.9, .9] })); k.rect(-10, -14, 14, 14, 3.4, mat(M.ceilingFlat), { down: true }); const e = mat(M.enamel, '#e9e6dd'); k.wall(-10, -14, 14, -14, 0, 3.4, e); k.wall(14, 14, -10, 14, 0, 3.4, e); k.wall(14, -14, 14, 14, 0, 3.4, mat(M.enamel, '#9fb7b6')); k.wall(-10, 14, -10, -14, 0, 3.4, e); for (let x = -8; x < 14; x += 3) for (const z of [-11, -5.5, 0, 5.5, 11]) k.light(x, 3.39, z, .25, 3);
  const A = k.at(0, 0, 3.2, 0, () => window.A = gateLine(k, { line: q.get('line') || 'EW', count: 6 })), W = window.A.total; k.at(0, 0, -3.2, 0, () => window.B = gateLine(k, { line: 'NE', count: 5 })); k.at(0, 0, 9.0, 0, () => window.C = gateLine(k, { line: 'DT', count: 3, wide: [0] })); k.at(0, 0, -9.3, 0, () => serviceCentre(k, { line: 'EW' })); k.at(7, 0, -9, 0, () => serviceCentre(k, { line: 'TE', w: 5 }));
  k.at(0, 0, -6.2, Math.PI/2, () => barrier(k, 1.3)); k.at(0, 0, 12.4, Math.PI/2, () => barrier(k, 3, { gate: 1.2 })); k.at(4, 0, -13.98, 0, () => ticketMachines(k, { n: 4 })); window.open3 = () => { window.A.open(4, { hold: 99 }); window.B.open(3, { hold: 99 }); window.A.open(1, { hold: 99 }); };
}
