// The fleet as it runs on 26 December 2026: sizes, door positions, colours. No three.js here, so anything can import it.
// Sources and what is measured or guessed: docs/notes/trains.md.
// Lengths are over the couplers. Middle cars are 22.8 m, end cars 23.65 m (the extra .85 m is the nose), so the doors of a
// whole train sit on one even rhythm: car modules every 22.8 m, whatever the car's own length.
const four = [-8.55, -2.85, 2.85, 8.55], five = [-9.12, -4.56, 0, 4.56, 9.12];
const heavy = { width: 3.2, height: 3.7, floorH: 1.1, module: 22.8, carLen: 22.8, endLen: 23.65, doorsPerSide: 4, doorW: 1.45, doorH: 1.9, doorPitch: four, gauge: 1.435, power: 'rail', driverless: false, tyres: 'steel' };
const T = (name, lines, cars, years, sets, o) => ({ name, lines, cars, years, sets, ...heavy, ...o });

export const STOCK = {
  // North South and East West lines, six cars, a driver in front
  C151A: T('Kawasaki & CSR Sifang C151A', ['NS', 'EW'], 6, '2011-', 35),
  C151B: T('Kawasaki & CRRC Sifang C151B', ['NS', 'EW'], 6, '2017-', 45),
  C151C: T('Kawasaki & CRRC Sifang C151C', ['NS', 'EW'], 6, '2018-', 12),
  R151: T('Alstom Movia R151', ['NS', 'EW'], 6, '2023-', 106, { endLen: 23.83 }),
  // North East Line, six cars, overhead wire, no driver
  C751A: T('Alstom Metropolis C751A (refurbished)', ['NE'], 6, '2003-', 25, { power: 'wire', driverless: true }),
  C751C: T('Alstom Metropolis C751C', ['NE'], 6, '2015-', 18, { power: 'wire', driverless: true }),
  C851E_NE: T('Alstom Metropolis C851E (North East Line)', ['NE'], 6, '2023-', 6, { power: 'wire', driverless: true }),
  // Circle Line, three cars
  C830: T('Alstom Metropolis C830', ['CC'], 3, '2009-', 40, { driverless: true }),
  C830C: T('Alstom Metropolis C830C', ['CC'], 3, '2015-', 24, { driverless: true }),
  C851E: T('Alstom Metropolis C851E (Circle Line)', ['CC'], 3, '2026-', 23, { driverless: true }),
  // Downtown Line, three cars
  C951: T('Bombardier Movia C951 / C951A', ['DT'], 3, '2013-', 92, { driverless: true }),
  // Thomson-East Coast Line, four cars, five doors a side
  T251: T('Kawasaki & CRRC Sifang T251', ['TE'], 4, '2020-', 91, { doorsPerSide: 5, doorPitch: five, driverless: true }),
};
// light rail: rubber tyres on a concrete guideway, the floor is about the same height above the running surface
const lrt = { gauge: 0, power: 'side', driverless: true, tyres: 'rubber', doorsPerSide: 2, doorH: 1.95, floorH: 1.1, lrt: true };
const apm = { ...lrt, width: 2.8, height: 3.4, carLen: 12.8, endLen: 12.8, module: 12.8, doorW: 2.0, doorPitch: [-2.65, 2.65] };
const mhi = { ...lrt, width: 2.69, height: 3.615, carLen: 11.84, endLen: 11.84, module: 11.84, doorW: 1.6, doorPitch: [-2, 2] };
const L = (name, lines, cars, years, sets, o) => ({ name, lines, cars, years, sets, ...o });
Object.assign(STOCK, {
  C801A: L('Bombardier Innovia APM 100 C801A', ['BP'], 1, '2014-', 13, apm),
  C801B: L('Alstom Innovia APM 300R C801B', ['BP'], 2, '2024-', 9, apm),
  C810: L('Mitsubishi Crystal Mover C810', ['SK', 'PG'], 1, '2003-', 34, mhi),
  C810A: L('Mitsubishi Crystal Mover C810A', ['SK', 'PG'], 2, '2016-', 8, mhi),
  C810D: L('Mitsubishi Crystal Mover C810D', ['SK', 'PG'], 2, '2025-', 17, { ...mhi, carLen: 11.775, endLen: 11.775, module: 11.775 }),
});

// what a passenger meets on each line, most common first
export const LINE_STOCK = {
  NS: ['R151', 'C151B', 'C151A', 'C151C'], EW: ['R151', 'C151B', 'C151A', 'C151C'], CG: ['R151', 'C151B', 'C151A', 'C151C'],
  NE: ['C751A', 'C751C', 'C851E_NE'], CC: ['C830', 'C830C', 'C851E'], CE: ['C830', 'C830C', 'C851E'], DT: ['C951'], TE: ['T251'],
  BP: ['C801B', 'C801A'], SK: ['C810', 'C810D', 'C810A'], PG: ['C810', 'C810D', 'C810A'],
};
LINE_STOCK.LRT = LINE_STOCK.BP;
const typeOf = q => STOCK[q] || STOCK[(LINE_STOCK[q] || LINE_STOCK.NS)[0]];

// cars from the back (0) to the front. offset = centre of the car's doors and bogies from the train's centre; a car object has its
// origin there. x0, x1 = how far the car reaches back and forward from that point (end cars reach .85 m further, the nose)
export function carLayout(q, n) { const t = typeOf(q), c = n || t.cars, h = t.carLen/2, e = t.endLen-t.carLen; return Array.from({ length: c }, (_, i) => { const b = i == 0, f = i == c-1; return { index: i, offset: (i-(c-1)/2)*t.module, x0: -h-(b ? e : 0), x1: h+(f ? e : 0), length: t.carLen+(b ? e : 0)+(f ? e : 0), end: b && f ? 'both' : b ? 'back' : f ? 'front' : null }; }); }
// metres from the train's centre of every door on one side, back to front. Takes a line ('NS') or a type ('T251').
// For a line this is the longest train that runs there: LRT platforms have openings for two cars even when one car comes.
export const mostCars = q => STOCK[q] ? STOCK[q].cars : Math.max(...(LINE_STOCK[q] || LINE_STOCK.NS).map(k => STOCK[k].cars));
// A shorter train stops with its front car where the front car of the longest one stops (one-car trains at Bakau, Kangkar and
// Teck Whye in the photographs). Metres from the middle of the platform to the middle of the train, forwards.
export const stopAhead = (line, type) => (mostCars(line)-STOCK[type].cars)/2*typeOf(line).module;
export function doorOffsets(q, n = mostCars(q)) { const t = typeOf(q); return carLayout(q, n).flatMap(c => t.doorPitch.map(d => c.offset+d)); }
export function trainLength(q, n) { const t = typeOf(q), c = n || t.cars; return c*t.carLen+(t.endLen-t.carLen)*2; }
