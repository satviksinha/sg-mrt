// node tools/exit_list.mjs    every exit the model builds, one slug:exit a line, for tools/journey.mjs (network.json also has closed and doubled ones)
import fs from 'node:fs'; const R = new URL('../', import.meta.url), read = p => fs.readFileSync(new URL(p, R)); globalThis.fetch = async u => new Response(fs.readFileSync(new URL(u)));
const { planStation, useLines } = await import(new URL('js/station/plan.js', R)); useLines((await import(new URL('js/lines/index.js', R))).LINES);
const net = JSON.parse(read('data/network.json')), facts = {}; for (const l of ['NS', 'EW', 'NE', 'CC', 'DT', 'TE', 'LRT']) facts[l] = JSON.parse(read(`data/facts/${l}.json`));
for (const slug of Object.keys(net.stations)) for (const e of planStation(slug, net, facts).exits) if (!e.lost) console.log(slug+':'+e.id+(process.argv.includes('--look') ? ' '+JSON.stringify({ code: e.code, style: e.style, shut: e.shut, same: e.same }) : ''));
