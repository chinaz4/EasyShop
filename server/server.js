import { existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import jsonServer from 'json-server';
import { createSeed } from './seed.js';
import { loginRoute } from './routes/login.js';
import { salesRoute } from './routes/sales.js';
import { addStockRoute } from './routes/stock.js';

const here = path.dirname(fileURLToPath(import.meta.url));

export function createApp(dbFile, { logger = true } = {}) {
  const app = jsonServer.create();
  const router = jsonServer.router(dbFile);

  // Never send PINs to the browser.
  router.render = (req, res) => {
    const hidePin = (row) => {
      if (!row || typeof row !== 'object') return row;
      const { pin, ...rest } = row;
      return rest;
    };
    const data = res.locals.data;
    res.jsonp(Array.isArray(data) ? data.map(hidePin) : hidePin(data));
  };

  app.use(jsonServer.defaults({ static: path.join(here, '../public'), logger }));
  app.use(jsonServer.bodyParser);

  // Our own routes go here, above the json-server router.
  app.post('/api/login', loginRoute(router.db));
  app.post('/api/sales', salesRoute(router.db));
  app.post('/api/products/:id/add-stock', addStockRoute(router.db));

  // Everything else (GET/POST/PATCH/DELETE) is handled by json-server.
  app.use('/api', router);
  return app;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dbFile = path.join(here, 'db.json');
  if (!existsSync(dbFile)) {
    writeFileSync(dbFile, JSON.stringify(createSeed(), null, 2));
  }
  const port = process.env.PORT || 3000;
  createApp(dbFile)
    .listen(port, () => console.log(`EasyShop is open at http://localhost:${port}`))
    .on('error', (error) => {
      if (error.code !== 'EADDRINUSE') throw error;
      console.error(`Port ${port} is already in use. Is EasyShop running in another terminal?`);
      process.exit(1);
    });
}
