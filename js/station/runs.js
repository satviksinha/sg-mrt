// How long a flight is on plan. These match js/parts/moves.js (tools/check_plans.mjs compares them); kept apart so that planning needs no three.js.
export const TAN30 = Math.tan(Math.PI/6), FLAT = .9, RAD = 1.6;
export const escRun = r => 2*FLAT+RAD+(r-2*RAD*(1-Math.cos(Math.PI/6)))/TAN30;
export const stairRun = r => { const n = Math.max(3, Math.round(r/.165)), f = Math.ceil(n/18); return (n-f)*(r/n)/TAN30+(f-1)*1.5; };
export const runOf = (kind, rise) => kind == 'E' ? escRun(rise) : stairRun(rise);
