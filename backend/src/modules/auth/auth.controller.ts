import { Request, Response } from 'express';
import { getUserProfile, loginUser, registerUser } from './auth.service';
import { loginSchema, registerSchema } from './auth.validator';

export async function handleRegister(req: Request, res: Response): Promise<void> {
  const parsed = registerSchema.parse(req.body);
  const result = await registerUser(parsed);
  res.status(201).json(result);
}

export async function handleLogin(req: Request, res: Response): Promise<void> {
  const parsed = loginSchema.parse(req.body);
  const result = await loginUser(parsed);
  res.status(200).json(result);
}

export async function handleGetMe(req: Request, res: Response): Promise<void> {
  const user = await getUserProfile(req.user!.id);
  res.status(200).json({ user });
}
