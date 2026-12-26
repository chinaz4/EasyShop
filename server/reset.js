// npm run reset: throw away your test sales and start again with fresh data.
import { writeFileSync } from 'node:fs';
import { createSeed } from './seed.js';

writeFileSync(new URL('./db.json', import.meta.url), JSON.stringify(createSeed(), null, 2));
console.log('Shop data reset. If the server is running, stop it and run "npm start" again.');
