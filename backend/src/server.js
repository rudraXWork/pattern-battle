import { createApp } from './app.js';
import { initialize, pool, query } from './db.js';
import { rateFinishedBattles } from './battles.js';

await initialize();
const port = Number(process.env.PORT ?? 3001);
// Remove expired sessions and verification data hourly.
const purge = setInterval(() => void query('DELETE FROM sessions WHERE expires_at<now(); DELETE FROM email_codes WHERE expires_at<now(); DELETE FROM sign_in_flows WHERE expires_at<now()').catch((err) => console.error('Session purge:', err.message)), 3600000);
purge.unref();
const server = createApp().listen(port, process.env.HOST ?? '127.0.0.1', () => console.log(`API ready at http://127.0.0.1:${port}`));
// Ranked rooms that finish while nobody is watching still get rated.
const sweep = setInterval(() => void rateFinishedBattles().catch((err) => console.error('Rating sweep:', err.message)), 15000);
sweep.unref();
async function stop() {
  clearInterval(sweep);
  server.close(async () => { await pool.end(); process.exit(0); });
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
