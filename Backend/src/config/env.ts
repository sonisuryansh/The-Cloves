import dotenv from 'dotenv'
import { z } from 'zod'

dotenv.config()

const isTest = process.env.NODE_ENV === 'test' || Boolean(process.env.VITEST)

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/the_cloves'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(32, 'JWT_ACCESS_SECRET must be at least 32 characters')
    .default(isTest ? 'test-access-secret-key-at-least-32-chars-long' : ''),
  JWT_PROJECT_SECRET: z
    .string()
    .min(32, 'JWT_PROJECT_SECRET must be at least 32 characters')
    .default(isTest ? 'test-project-secret-key-at-least-32-chars-long' : ''),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_PROJECT_TTL: z.string().default('30m'),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(7),
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  SEED_ORG_NAME: z.string().default('The Cloves Organisation'),
  SEED_ORG_CODE: z.string().default('TCL-ORG'),
  SEED_ADMIN_NAME: z.string().default('System Admin'),
  SEED_ADMIN_EMAIL: z.string().email().default('admin@thecloves.local'),
  SEED_ADMIN_PASSWORD: z.string().min(8).default('ChangeMe123!')
})

const parsed = envSchema.safeParse({
  ...process.env,
  NODE_ENV: process.env.NODE_ENV || (isTest ? 'test' : 'development')
})

if (!parsed.success) {
  const details = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')
  throw new Error(`Invalid environment configuration: ${details}`)
}

if (
  parsed.data.NODE_ENV === 'production' &&
  parsed.data.JWT_ACCESS_SECRET === parsed.data.JWT_PROJECT_SECRET
) {
  throw new Error('JWT_ACCESS_SECRET and JWT_PROJECT_SECRET must be distinct in production')
}

export const env = {
  ...parsed.data,
  corsOrigins: parsed.data.CORS_ORIGINS.split(',')
    .map((o) => o.trim())
    .filter(Boolean)
}
