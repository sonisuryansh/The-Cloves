export class AppError extends Error {
  public readonly statusCode: number
  public readonly code: string
  public readonly details?: unknown

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.code = code
    this.details = details
  }
}

export const Errors = {
  unauthorized: (code = 'UNAUTHORIZED', message = 'Authentication required', details?: unknown) =>
    new AppError(401, code, message, details),
  forbidden: (code = 'FORBIDDEN', message = 'You do not have permission to perform this action') =>
    new AppError(403, code, message),
  notFound: (code = 'NOT_FOUND', message = 'Resource not found') =>
    new AppError(404, code, message),
  badRequest: (code = 'BAD_REQUEST', message = 'Invalid request', details?: unknown) =>
    new AppError(400, code, message, details),
  conflict: (code = 'CONFLICT', message = 'Resource conflict') =>
    new AppError(409, code, message),
  locked: (code = 'PROJECT_LOCKED', message = 'Project access is temporarily locked', details?: unknown) =>
    new AppError(423, code, message, details),
  tooManyRequests: (message = 'Too many requests, please try again later') =>
    new AppError(429, 'RATE_LIMITED', message)
}
