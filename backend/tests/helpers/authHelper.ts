import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { DatabaseSync } from 'node:sqlite';
import { UserRepository, type PublicUser, type UserRole } from '../../src/repositories/userRepository.js';

export const TEST_JWT_SECRET = 'test-secret';

export async function createTestUserWithToken(
  db: DatabaseSync,
  overrides: {
    name?: string;
    email?: string;
    password?: string;
    role?: UserRole;
  } = {}
): Promise<{ user: PublicUser; token: string }> {
  const repo = new UserRepository(db);
  const passwordHash = await bcrypt.hash(overrides.password ?? 'Password123!', 4);
  const user = repo.create({
    name: overrides.name ?? 'Test User',
    email: overrides.email ?? `user-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`,
    passwordHash,
    role: overrides.role ?? 'user'
  });

  const token = jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    },
    TEST_JWT_SECRET,
    { expiresIn: '1h' }
  );

  return { user, token };
}

export function futureIsoDate(daysFromNow: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysFromNow);
  return d.toISOString();
}

export function pastIsoDate(daysAgo: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d.toISOString();
}
