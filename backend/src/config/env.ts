import path from 'node:path';

export interface AppConfig {
  port: number;
  jwtSecret: string;
  jwtExpiresIn: string;
  dbPath: string;
  corsOrigin: string;
}

export function loadConfig(): AppConfig {
  return {
    port: Number(process.env.PORT ?? 4000),
    jwtSecret: process.env.JWT_SECRET ?? 'dev-stagepass-jwt-secret-change-in-prod',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '24h',
    dbPath:
      process.env.DB_PATH ??
      path.resolve(process.cwd(), 'data', 'event_booking.db'),
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173'
  };
}
