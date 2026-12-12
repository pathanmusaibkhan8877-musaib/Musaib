import { z } from 'zod';
import { ValidationError } from '../errors/AppError.js';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128)
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  password: z.string().min(1, 'Password is required')
});

export function parseSchema<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const field = firstIssue?.path.join('.');
    const message = field ? `${field}: ${firstIssue.message}` : (firstIssue?.message ?? 'Invalid input');
    throw new ValidationError(message);
  }
  return result.data;
}
