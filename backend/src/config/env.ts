import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function requireEnv(key: string, fallback?: string): string {
  const value = process.env[key] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 5000),
  mongoUri: requireEnv('MONGO_URI'),
  mongoDbName: process.env.MONGO_DB_NAME ?? 'event_booking_dev',
  mongoTestDbName: process.env.MONGO_TEST_DB_NAME ?? 'event_booking_test',
  jwtSecret: requireEnv('JWT_SECRET', 'test-jwt-secret-fallback'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  adminInviteCode:
    process.env.ADMIN_INVITE_CODE ??
    (process.env.NODE_ENV === 'test' ? 'test-admin-invite' : ''),
};
