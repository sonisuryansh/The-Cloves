import crypto from 'node:crypto'
import jwt, { type SignOptions } from 'jsonwebtoken'
import { env } from '../config/env.js'
import type { SystemRole } from '../constants/roles.js'

export interface AccessTokenPayload {
  type: 'access'
  sub: string
  orgId: string
  role: SystemRole
}

export interface ProjectTokenPayload {
  type: 'project'
  sub: string
  orgId: string
  projectId: string
  pwdVer: number
}

export function generateOpaqueToken(bytes = 48): string {
  return crypto.randomBytes(bytes).toString('base64url')
}

export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex')
}

export function signAccessToken(user: {
  id: string
  organisationId: string
  systemRole: SystemRole
}): string {
  const payload: AccessTokenPayload = {
    type: 'access',
    sub: user.id,
    orgId: user.organisationId,
    role: user.systemRole
  }
  const options: SignOptions = {
    expiresIn: env.JWT_ACCESS_TTL as SignOptions['expiresIn'],
    jwtid: crypto.randomUUID()
  }
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, options)
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as Partial<AccessTokenPayload>
  if (decoded.type !== 'access' || !decoded.sub || !decoded.orgId || !decoded.role) {
    throw new Error('Invalid access token payload')
  }
  return decoded as AccessTokenPayload
}

export function signProjectToken(params: {
  userId: string
  organisationId: string
  projectId: string
  passwordVersion: number
  expiresIn?: string
}): { token: string; expiresAt: Date } {
  const payload: ProjectTokenPayload = {
    type: 'project',
    sub: params.userId,
    orgId: params.organisationId,
    projectId: params.projectId,
    pwdVer: params.passwordVersion
  }
  const ttl = (params.expiresIn ?? env.JWT_PROJECT_TTL) as SignOptions['expiresIn']
  const token = jwt.sign(payload, env.JWT_PROJECT_SECRET, {
    expiresIn: ttl,
    jwtid: crypto.randomUUID()
  })
  const decoded = jwt.decode(token) as { exp: number }
  return {
    token,
    expiresAt: new Date(decoded.exp * 1000)
  }
}

export function verifyProjectToken(token: string): ProjectTokenPayload {
  const decoded = jwt.verify(token, env.JWT_PROJECT_SECRET) as Partial<ProjectTokenPayload>
  if (
    decoded.type !== 'project' ||
    !decoded.sub ||
    !decoded.orgId ||
    !decoded.projectId ||
    typeof decoded.pwdVer !== 'number'
  ) {
    throw new Error('Invalid project token payload')
  }
  return decoded as ProjectTokenPayload
}
