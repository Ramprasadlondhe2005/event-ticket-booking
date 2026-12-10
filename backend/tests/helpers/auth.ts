import { Express } from 'express';
import request from 'supertest';
import { env } from '../../src/config/env';

export interface TestActor {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: 'user' | 'admin';
  };
}

export async function createAuthenticatedActor(
  app: Express,
  options: { name?: string; email: string; role?: 'user' | 'admin' }
): Promise<TestActor> {
  const res = await request(app)
    .post('/api/auth/register')
    .send({
      name: options.name ?? 'Test User',
      email: options.email,
      password: 'Password123!',
      ...(options.role === 'admin' ? { adminInviteCode: env.adminInviteCode } : {}),
    });

  return {
    token: res.body.token,
    user: res.body.user,
  };
}

export function futureDateIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

export function pastDateIso(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}
