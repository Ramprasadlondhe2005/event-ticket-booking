import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../../src/config/database';

export async function connectTestDb(): Promise<void> {
  process.env.NODE_ENV = 'test';
  await connectDatabase();
}

export async function clearTestDb(): Promise<void> {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

export async function disconnectTestDb(): Promise<void> {
  await disconnectDatabase();
}
