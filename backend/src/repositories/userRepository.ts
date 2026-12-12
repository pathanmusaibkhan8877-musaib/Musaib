import type { DatabaseSync } from 'node:sqlite';

export type UserRole = 'user' | 'admin';

export interface UserRecord {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
}

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

interface RawUserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

export class UserRepository {
  constructor(private readonly db: DatabaseSync) {}

  findByEmail(email: string): UserRecord | null {
    const row = this.db
      .prepare(
        `SELECT id, name, email, password_hash, role, created_at
         FROM users WHERE email = ?`
      )
      .get(email.trim().toLowerCase()) as RawUserRow | undefined;

    return row ? this.mapRow(row) : null;
  }

  findById(id: number): PublicUser | null {
    const row = this.db
      .prepare(
        `SELECT id, name, email, role, created_at
         FROM users WHERE id = ?`
      )
      .get(id) as Omit<RawUserRow, 'password_hash'> | undefined;

    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      createdAt: row.created_at
    };
  }

  create(input: {
    name: string;
    email: string;
    passwordHash: string;
    role?: UserRole;
  }): PublicUser {
    const createdAt = new Date().toISOString();
    const role: UserRole = input.role === 'admin' ? 'admin' : 'user';
    const normalizedEmail = input.email.trim().toLowerCase();

    const result = this.db
      .prepare(
        `INSERT INTO users (name, email, password_hash, role, created_at)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(input.name.trim(), normalizedEmail, input.passwordHash, role, createdAt);

    return {
      id: Number(result.lastInsertRowid),
      name: input.name.trim(),
      email: normalizedEmail,
      role,
      createdAt
    };
  }

  private mapRow(row: RawUserRow): UserRecord {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      passwordHash: row.password_hash,
      role: row.role,
      createdAt: row.created_at
    };
  }
}
