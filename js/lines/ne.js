// North East Line. Every station opened in 2003 is a deep box with a tall opening over the platform; what differs is in ne-south.js and ne-north.js.
import * as south from './ne-south.js';
import * as north from './ne-north.js';
export const options = { ...south.options, ...north.options };
export const overrides = { ...south.overrides, ...north.overrides };
export const extras = { ...south.extras, ...north.extras };
