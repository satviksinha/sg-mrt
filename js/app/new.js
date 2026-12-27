// Stations that opened recently carry a "New" mark on the map, in the search and in their panel, for half a year after their first day.
const OPENED = { 'bedok-south': '2026-12-26', 'sungei-bedok': '2026-12-26', xilin: '2026-12-26' };
const DAYS = 183;
export const opened = slug => OPENED[slug] ? new Date(OPENED[slug]+'T00:00:00+08:00') : null;
export const isNew = (slug, now = Date.now()) => { const d = opened(slug); return !!d && now-d < DAYS*864e5; };
export const openedText = slug => { const d = opened(slug); return d ? 'Opened '+d.toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Singapore' }) : ''; };
