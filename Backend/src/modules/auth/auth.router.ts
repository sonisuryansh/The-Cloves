import crypto from 'node:crypto'
import type { CookieOptions, Request, Response, NextFunction } from 'express'
import { Router } from 'express'
import { z } from 'zod'
import { env } from '../../config/env.js'
import { requireAuth } from '../../middleware/auth.js'
import { authRateLimiter } from '../../middleware/rateLimiter.js'
import { validate } from '../../middleware/validate.js'
import { OrganisationModel } from '../../models/Organisation.js'
import { RefreshTokenModel } from '../../models/RefreshToken.js'
import { UserModel } from '../../models/User.js'
import { writeAuditLog } from '../../utils/audit.js'
import { Errors } from '../../utils/errors.js'
import { verifyPassword } from '../../utils/password.js'
import { generateOpaqueToken, sha256, signAccessToken } from '../../utils/tokens.js'

const REFRESH_COOKIE_NAME = 'tc_refresh_token'

const refreshCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: env.NODE_ENV === 'production',
  path: '/api/v1/auth',
  maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000
})

const loginSchema = z.object({
  email: z.string().email().trim().toLowerCase(),
  password: z.string().min(1)
})

const refreshSchema = z.object({
  refreshToken: z.string().min(10).optional()
})

function serializeUser(user: {
  _id: { toString(): string }
  name: string
  email: string
  avatar: string
  systemRole: string
  displayRole: string
  department: string
  permissions: string[]
  status: string
  joinedDate: string
}) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    role: user.displayRole,
    systemRole: user.systemRole,
    department: user.department,
    permissions: user.permissions,
    status: user.status,
    joinedDate: user.joinedDate
  }
}

export const authRouter = Router()

authRouter.post(
  '/login',
  authRateLimiter,
  validate({ body: loginSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body as z.infer<typeof loginSchema>

      const user = await UserModel.findOne({ email }).select('+passwordHash')
      if (!user) {
        throw Errors.unauthorized('INVALID_CREDENTIALS', 'Invalid email or password')
      }

      const valid = await verifyPassword(user.passwordHash, password)
      if (!valid) {
        await writeAuditLog({
          organisationId: user.organisationId,
          actorId: user._id,
          action: 'auth.login',
          targetType: 'auth',
          targetId: user._id.toString(),
          targetTitle: user.email,
          outcome: 'failure',
          req
        })
        throw Errors.unauthorized('INVALID_CREDENTIALS', 'Invalid email or password')
      }

      if (user.status !== 'active') {
        await writeAuditLog({
          organisationId: user.organisationId,
          actorId: user._id,
          action: 'auth.login',
          targetType: 'auth',
          targetId: user._id.toString(),
          targetTitle: user.email,
          outcome: 'blocked',
          metadata: { status: user.status },
          req
        })
        throw Errors.forbidden('USER_INACTIVE', 'User account is not active')
      }

      const org = await OrganisationModel.findById(user.organisationId).lean()
      if (!org) {
        throw Errors.unauthorized('ORG_NOT_FOUND', 'Organisation not found')
      }

      const accessToken = signAccessToken({
        id: user._id.toString(),
        organisationId: user.organisationId.toString(),
        systemRole: user.systemRole
      })

      const refreshToken = generateOpaqueToken(48)
      const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000)

      await RefreshTokenModel.create({
        userId: user._id,
        organisationId: user.organisationId,
        tokenHash: sha256(refreshToken),
        familyId: crypto.randomUUID(),
        expiresAt,
        createdByIp: req.ip,
        userAgent: req.get('user-agent')
      })

      user.lastLoginAt = new Date()
      await user.save()

      await writeAuditLog({
        organisationId: user.organisationId,
        actorId: user._id,
        action: 'auth.login',
        targetType: 'auth',
        targetId: user._id.toString(),
        targetTitle: user.email,
        outcome: 'success',
        req
      })

      res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions())
      res.json({
        accessToken,
        refreshToken,
        tokenType: 'Bearer',
        expiresIn: 15 * 60,
        user: serializeUser(user),
        organisation: {
          id: org._id.toString(),
          name: org.name,
          code: org.code,
          plan: org.plan
        }
      })
    } catch (err) {
      next(err)
    }
  }
)

authRouter.post(
  '/refresh',
  authRateLimiter,
  validate({ body: refreshSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const providedToken =
        (req.body as z.infer<typeof refreshSchema>).refreshToken ||
        (req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined)

      if (!providedToken) {
        throw Errors.unauthorized('REFRESH_TOKEN_MISSING', 'Refresh token is required')
      }

      const tokenHash = sha256(providedToken)
      const existing = await RefreshTokenModel.findOne({ tokenHash })

      if (!existing) {
        throw Errors.unauthorized('INVALID_REFRESH_TOKEN', 'Invalid refresh token')
      }

      if (existing.revokedAt) {
        // Reuse detected — revoke the entire token family immediately
        await RefreshTokenModel.updateMany(
          { familyId: existing.familyId, revokedAt: { $exists: false } },
          { $set: { revokedAt: new Date() } }
        )
        await writeAuditLog({
          organisationId: existing.organisationId,
          actorId: existing.userId,
          action: 'auth.refresh_reuse_detected',
          targetType: 'auth',
          targetId: existing.userId.toString(),
          outcome: 'blocked',
          metadata: { familyId: existing.familyId },
          req
        })
        res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/v1/auth' })
        throw Errors.unauthorized(
          'REFRESH_TOKEN_REUSED',
          'Refresh token reuse detected; please sign in again'
        )
      }

      if (existing.expiresAt.getTime() <= Date.now()) {
        existing.revokedAt = new Date()
        await existing.save()
        res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/v1/auth' })
        throw Errors.unauthorized('REFRESH_TOKEN_EXPIRED', 'Refresh token has expired')
      }

      const user = await UserModel.findById(existing.userId)
      if (!user || user.status !== 'active') {
        existing.revokedAt = new Date()
        await existing.save()
        throw Errors.unauthorized('USER_INACTIVE', 'User account is unavailable')
      }

      const nextRefreshToken = generateOpaqueToken(48)
      const nextHash = sha256(nextRefreshToken)
      const nextExpiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000)

      existing.revokedAt = new Date()
      existing.replacedByHash = nextHash
      await existing.save()

      await RefreshTokenModel.create({
        userId: user._id,
        organisationId: user.organisationId,
        tokenHash: nextHash,
        familyId: existing.familyId,
        expiresAt: nextExpiresAt,
        createdByIp: req.ip,
        userAgent: req.get('user-agent')
      })

      const accessToken = signAccessToken({
        id: user._id.toString(),
        organisationId: user.organisationId.toString(),
        systemRole: user.systemRole
      })

      res.cookie(REFRESH_COOKIE_NAME, nextRefreshToken, refreshCookieOptions())
      res.json({
        accessToken,
        refreshToken: nextRefreshToken,
        tokenType: 'Bearer',
        expiresIn: 15 * 60
      })
    } catch (err) {
      next(err)
    }
  }
)

authRouter.post('/logout', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const providedToken =
      (req.body?.refreshToken as string | undefined) ||
      (req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined)

    if (providedToken) {
      await RefreshTokenModel.findOneAndUpdate(
        { tokenHash: sha256(providedToken), revokedAt: { $exists: false } },
        { $set: { revokedAt: new Date() } }
      )
    }

    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/v1/auth' })
    res.json({ success: true })
  } catch (err) {
    next(err)
  }
})

authRouter.get('/me', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await UserModel.findById(req.user!.id).lean()
    const org = await OrganisationModel.findById(req.user!.organisationId).lean()
    if (!user || !org) {
      throw Errors.unauthorized('USER_NOT_FOUND', 'User session is invalid')
    }

    const membersCount = await UserModel.countDocuments({
      organisationId: org._id,
      status: { $ne: 'away' }
    })

    res.json({
      user: serializeUser(user),
      organisation: {
        id: org._id.toString(),
        name: org.name,
        code: org.code,
        plan: org.plan,
        membersCount
      }
    })
  } catch (err) {
    next(err)
  }
})
