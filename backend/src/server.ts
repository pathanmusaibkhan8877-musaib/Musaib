import { createApp } from './app.js';
import { loadConfig } from './config/env.js';
import { createDatabase } from './db/database.js';
import { seedDatabaseIfEmpty } from './db/seed.js';

async function bootstrap(): Promise<void> {
  const config = loadConfig();
  const db = createDatabase(config.dbPath);
  await seedDatabaseIfEmpty(db);

  const app = createApp(db, {
    jwtSecret: config.jwtSecret,
    jwtExpiresIn: config.jwtExpiresIn,
    corsOrigin: config.corsOrigin
  });

  app.listen(config.port, () => {
    console.log(`StagePass API running at http://localhost:${config.port}`);
    console.log(`SQLite database: ${config.dbPath}`);
  });
}

bootstrap().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
