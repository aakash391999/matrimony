import { NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodTypeAny } from 'zod';
import { AppError } from './errorHandler.js';

export interface ValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

export function validate(schemas: ValidationSchemas): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        next(
          new AppError(
            400,
            'VALIDATION_ERROR',
            'Invalid request body',
            result.error.flatten()
          )
        );
        return;
      }
      req.body = result.data;
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        next(
          new AppError(
            400,
            'VALIDATION_ERROR',
            'Invalid query parameters',
            result.error.flatten()
          )
        );
        return;
      }
    }

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        next(
          new AppError(
            400,
            'VALIDATION_ERROR',
            'Invalid route parameters',
            result.error.flatten()
          )
        );
        return;
      }
      req.params = result.data as Request['params'];
    }

    next();
  };
}
