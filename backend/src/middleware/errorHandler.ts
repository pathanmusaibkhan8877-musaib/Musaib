import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError.js';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code
    });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      error: 'Invalid JSON request body',
      code: 'INVALID_JSON'
    });
    return;
  }

  // Handle SQLite unique constraint errors defensively
  if (err instanceof Error && err.message.includes('UNIQUE constraint failed')) {
    res.status(409).json({
      error: 'A record with this unique value already exists',
      code: 'UNIQUE_CONSTRAINT'
    });
    return;
  }

  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    code: 'INTERNAL_ERROR'
  });
}
