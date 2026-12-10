import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { ConflictError, ForbiddenError, NotFoundError, UnauthorizedError } from '../../errors/AppError';
import { AuthenticatedUser, UserRole } from '../../types/express';
import { LoginInput, RegisterInput } from './auth.validator';
import { toPublicUser, UserModel } from './user.model';

export interface AuthResponse {
  token: string;
  user: AuthenticatedUser;
}

const SALT_ROUNDS = 10;

function signAuthToken(user: AuthenticatedUser): string {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'] }
  );
}

function resolveRegistrationRole(adminInviteCode?: string): UserRole {
  if (!adminInviteCode) {
    return 'user';
  }

  if (!env.adminInviteCode || adminInviteCode !== env.adminInviteCode) {
    throw new ForbiddenError('Invalid admin invite code');
  }

  return 'admin';
}

export async function registerUser(input: RegisterInput): Promise<AuthResponse> {
  const normalizedEmail = input.email.toLowerCase().trim();
  const existingUser = await UserModel.findOne({ email: normalizedEmail });

  if (existingUser) {
    throw new ConflictError('An account with this email already exists');
  }

  const role = resolveRegistrationRole(input.adminInviteCode);
  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  const created = await UserModel.create({
    name: input.name.trim(),
    email: normalizedEmail,
    passwordHash,
    role,
  });

  const user = toPublicUser(created);
  return {
    token: signAuthToken(user),
    user,
  };
}

export async function loginUser(input: LoginInput): Promise<AuthResponse> {
  const normalizedEmail = input.email.toLowerCase().trim();
  const existingUser = await UserModel.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!existingUser) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const passwordMatches = await bcrypt.compare(input.password, existingUser.passwordHash);
  if (!passwordMatches) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const user = toPublicUser(existingUser);
  return {
    token: signAuthToken(user),
    user,
  };
}

export async function getUserProfile(userId: string): Promise<AuthenticatedUser> {
  const user = await UserModel.findById(userId);
  if (!user) {
    throw new NotFoundError('User account not found');
  }
  return toPublicUser(user);
}
