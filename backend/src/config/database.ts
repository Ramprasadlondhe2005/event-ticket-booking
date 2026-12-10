import mongoose from 'mongoose';
import { env } from './env';

/**
 * Establishes a MongoDB connection via Mongoose, isolating test runs into
 * a dedicated database so development data is never overwritten.
 */
export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  const dbName = env.nodeEnv === 'test' ? env.mongoTestDbName : env.mongoDbName;

  await mongoose.connect(env.mongoUri, {
    dbName,
    serverSelectionTimeoutMS: 10000,
  });
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDatabaseStateLabel(): string {
  const states: Record<number, string> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] ?? 'unknown';
}
