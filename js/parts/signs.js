// Every sign, board and map. Await ready() once, and prepare(slug) before each station, then call the parts. Boards are centred on 0,0,0 and read from +z.
import { ready, station, data, useData, eraOf, setEra } from './sign-core.js';
import { loadLocality } from './sign-maps.js';
export { ready, station, data, useData, eraOf, setEra, loadLocality };
export const prepare = async slug => { await ready(); await loadLocality(station(slug).slug); };
export { board, tealBoard, exitSign, exitRows, platformSign, transferSign, wayOutSign, facilitySign, exitList, exitPillar, gateSign, aisleLight, TERM } from './sign-boards.js';
export { namePanel, lineStrip, fascia, trainBoard, departures, clockFace, setArrivals, whereTo, direction, ahead } from './sign-platform.js';
export { networkMap, localityMap, exitDirectory, directoryParts, infoPoint, mapFaults } from './sign-maps.js';
export { entranceBoard, exitInfoPost, nextTrain, exitBadge, stationTotem, wavePost, fingerPost, trainTimesPanel, trainTimes, queueMarks, floorArrow, floorArrows, escalatorFloor, noSigns, noEntry, emergencyExit, safetySign, escalatorNotice, doorSticker, stickers, priorityPanel, adPanel, artPanel } from './sign-street.js';
