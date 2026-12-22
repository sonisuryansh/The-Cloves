import crypto from 'node:crypto'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import express, { type Request, type Response } from 'express'
import helmet from 'helmet'
import { env } from './config/env.js'
import { errorHandler } from './middleware/errorHandler.js'
import { globalRateLimiter } from './middleware/rateLimiter.js'
import { authRouter } from './modules/auth/auth.router.js'
import { projectsRouter } from './modules/projects/projects.router.js'
import { Errors } from './utils/errors.js'

export function createApp() {
  const app = express()

  app.disable('x-powered-by')

  // Attach request ID
  app.use((req: Request, res: Response, next) => {
    const reqId = req.get('x-request-id') || crypto.randomUUID()
    req.requestId = reqId
    res.setHeader('x-request-id', reqId)
    next()
  })

  // Security headers
  app.use(helmet())

  // Strict CORS allowlist
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true)
          return
        }
        if (env.corsOrigins.includes(origin)) {
          callback(null, true)
          return
        }
        callback(Errors.forbidden('CORS_BLOCKED', 'Origin is not allowed by CORS policy'))
      },
      credentials: true,
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Project-Token', 'X-Request-Id'],
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
    })
  )

  app.use(globalRateLimiter)
  app.use(express.json({ limit: '1mb' }))
  app.use(cookieParser())

  app.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'the-cloves-backend', phase: 1 })
  })

  app.use('/api/v1/auth', authRouter)
  app.use('/api/v1/projects', projectsRouter)

  app.use((_req: Request, _res: Response, next) => {
    next(Errors.notFound('ROUTE_NOT_FOUND', 'The requested API endpoint does not exist'))
  })

  app.use(errorHandler)

  return app
}
