import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { BadRequestError } from '../errors/AppError';

export function validateObjectId(paramName = 'id') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const value = req.params[paramName];
    if (!value || !mongoose.Types.ObjectId.isValid(value)) {
      throw new BadRequestError(`Invalid ${paramName} format`);
    }
    next();
  };
}
