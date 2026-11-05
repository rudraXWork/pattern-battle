import { createApp } from './app.js';
import { initialize, pool } from './db.js';

await initialize();
const port = Number(process.env.PORT ?? 3001);
const server = createApp().listen(port, process.env.HOST ?? '127.0.0.1', () => console.log(`API ready at http://127.0.0.1:${port}`));
async function stop() {
  server.close(async () => { await pool.end(); process.exit(0); });
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
