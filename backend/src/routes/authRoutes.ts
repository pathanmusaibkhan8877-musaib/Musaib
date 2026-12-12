import { Router, type NextFunction, type Request, type Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import type { AuthService } from '../services/authService.js';
import { loginSchema, parseSchema, registerSchema } from '../validators/schemas.js';

export function createAuthRouter(
  authService: AuthService,
  authenticate: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void
): Router {
  const router = Router();

  router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = parseSchema(registerSchema, req.body);
      const result = await authService.register(input);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = parseSchema(loginSchema, req.body);
      const result = await authService.login(input);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get('/me', authenticate, (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const user = authService.getProfile(req.user!.sub);
      res.status(200).json({ user });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
