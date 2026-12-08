import { env, validateEnv } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

try {
  validateEnv();
  await connectDB();
  createApp().listen(env.port, () => console.log(`[server] API listening on http://localhost:${env.port} (${env.nodeEnv})`));
} catch (err) {
  console.error(`\n[startup error] ${err.message}\n`);
  process.exit(1);
}
