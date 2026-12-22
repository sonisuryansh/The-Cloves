import type { NextFunction, Request, Response } from 'express'
import mongoose from 'mongoose'
import { ZodError } from 'zod'
import { env } from '../config/env.js'
import { AppError } from '../utils/errors.js'

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const requestId = req.requestId ?? 'unknown'

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        details: err.details ?? [],
        requestId
      }
    })
    return
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        details: err.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message
        })),
        requestId
      }
    })
    return
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({
      error: {
        code: 'INVALID_ID',
        message: `Invalid identifier for field "${err.path}"`,
        details: [],
        requestId
      }
    })
    return
  }

  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: number }).code === 11000
  ) {
    res.status(409).json({
      error: {
        code: 'DUPLICATE_KEY',
        message: 'A record with that unique value already exists',
        details: [],
        requestId
      }
    })
    return
  }

  const message =
    env.NODE_ENV === 'production'
      ? 'An unexpected internal error occurred'
      : err instanceof Error
        ? err.message
        : 'Internal server error'

  if (env.NODE_ENV !== 'test') {
    console.error(`[${requestId}]`, err)
  }

  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message,
      details: [],
      requestId
    }
  })
}
