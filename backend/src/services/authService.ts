import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { ConflictError, UnauthorizedError } from '../errors/AppError.js';
import type { PublicUser, UserRepository, UserRole } from '../repositories/userRepository.js';

export interface AuthTokenPayload {
  sub: number;
  email: string;
  name: string;
  role: UserRole;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly jwtSecret: string,
    private readonly jwtExpiresIn: string = '24h'
  ) {}

  async register(input: { name: string; email: string; password: string }): Promise<AuthResult> {
    const existing = this.users.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('An account with this email already exists', 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    // Public registration always creates a standard 'user' account to prevent privilege escalation.
    const user = this.users.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'user'
    });

    const token = this.signToken(user);
    return { user, token };
  }

  async login(input: { email: string; password: string }): Promise<AuthResult> {
    const userRecord = this.users.findByEmail(input.email);
    if (!userRecord) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const passwordMatches = await bcrypt.compare(input.password, userRecord.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const user: PublicUser = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      role: userRecord.role,
      createdAt: userRecord.createdAt
    };

    const token = this.signToken(user);
    return { user, token };
  }

  getProfile(userId: number): PublicUser {
    const user = this.users.findById(userId);
    if (!user) {
      throw new UnauthorizedError('User session is no longer valid', 'INVALID_SESSION');
    }
    return user;
  }

  verifyToken(token: string): AuthTokenPayload {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as unknown as AuthTokenPayload;
      return {
        sub: Number(decoded.sub),
        email: decoded.email,
        name: decoded.name,
        role: decoded.role
      };
    } catch {
      throw new UnauthorizedError('Invalid or expired authentication token', 'INVALID_TOKEN');
    }
  }

  private signToken(user: PublicUser): string {
    const payload: AuthTokenPayload = {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    };
    return jwt.sign(payload, this.jwtSecret, {
      expiresIn: this.jwtExpiresIn as SignOptions['expiresIn']
    });
  }
}
