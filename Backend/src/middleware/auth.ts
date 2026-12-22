import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import type { SystemRole } from '../constants/roles.js'
import { ProjectModel } from '../models/Project.js'
import { ProjectMemberModel } from '../models/ProjectMember.js'
import { UserModel } from '../models/User.js'
import { Errors } from '../utils/errors.js'
import { verifyAccessToken, verifyProjectToken } from '../utils/tokens.js'

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw Errors.unauthorized('AUTH_TOKEN_MISSING', 'Bearer access token is required')
    }

    const token = authHeader.slice('Bearer '.length).trim()
    if (!token) {
      throw Errors.unauthorized('AUTH_TOKEN_MISSING', 'Bearer access token is required')
    }

    let payload
    try {
      payload = verifyAccessToken(token)
    } catch (err) {
      if (err instanceof jwt.TokenExpiredError) {
        throw Errors.unauthorized('ACCESS_TOKEN_EXPIRED', 'Access token has expired')
      }
      throw Errors.unauthorized('INVALID_ACCESS_TOKEN', 'Invalid access token')
    }

    if (!mongoose.isValidObjectId(payload.sub)) {
      throw Errors.unauthorized('INVALID_ACCESS_TOKEN', 'Invalid access token subject')
    }

    const user = await UserModel.findById(payload.sub).lean()
    if (!user) {
      throw Errors.unauthorized('USER_NOT_FOUND', 'User account no longer exists')
    }

    if (user.status !== 'active') {
      throw Errors.forbidden('USER_INACTIVE', 'User account is not active')
    }

    if (user.organisationId.toString() !== payload.orgId) {
      throw Errors.unauthorized('INVALID_ACCESS_TOKEN', 'Token organisation mismatch')
    }

    req.user = {
      id: user._id.toString(),
      organisationId: user.organisationId.toString(),
      systemRole: user.systemRole,
      email: user.email,
      name: user.name,
      displayRole: user.displayRole,
      department: user.department,
      permissions: user.permissions
    }

    next()
  } catch (err) {
    next(err)
  }
}

export function requireRole(...allowedRoles: SystemRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(Errors.unauthorized())
      return
    }
    if (!allowedRoles.includes(req.user.systemRole)) {
      next(Errors.forbidden('INSUFFICIENT_ROLE', 'Admin privileges are required for this action'))
      return
    }
    next()
  }
}

/**
 * Enforces project-level access control and project-token lock.
 * - For USER: strictly requires a valid X-Project-Token bound to THIS user, THIS project,
 *   current project passwordVersion, and an active ProjectMember record.
 * - For ADMIN: verifies the project belongs to the admin's own organisation.
 *   If X-Project-Token is provided, it is still validated strictly.
 */
export function requireProjectAccess(
  resolveProjectId: (req: Request) => Promise<string | null> | string | null = (req) =>
    req.params.projectId || req.params.id || null
) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw Errors.unauthorized()
      }

      const rawProjectId = await resolveProjectId(req)
      if (!rawProjectId || !mongoose.isValidObjectId(rawProjectId)) {
        throw Errors.notFound('PROJECT_NOT_FOUND', 'Project not found')
      }

      const project = await ProjectModel.findOne({
        _id: rawProjectId,
        organisationId: req.user.organisationId
      })
        .select('_id organisationId passwordVersion')
        .lean()

      if (!project) {
        throw Errors.notFound('PROJECT_NOT_FOUND', 'Project not found')
      }

      const projectTokenHeader = req.get('x-project-token')?.trim()

      if (req.user.systemRole === 'ADMIN' && !projectTokenHeader) {
        req.projectAccess = {
          projectId: project._id.toString(),
          organisationId: project.organisationId.toString(),
          passwordVersion: project.passwordVersion,
          viaToken: false
        }
        next()
        return
      }

      if (!projectTokenHeader) {
        throw Errors.forbidden(
          'PROJECT_TOKEN_REQUIRED',
          'Unlock this project with its password to access project data'
        )
      }

      let payload
      try {
        payload = verifyProjectToken(projectTokenHeader)
      } catch (err) {
        if (err instanceof jwt.TokenExpiredError) {
          throw Errors.unauthorized('PROJECT_TOKEN_EXPIRED', 'Project token has expired; please unlock again')
        }
        throw Errors.forbidden('INVALID_PROJECT_TOKEN', 'Invalid project token')
      }

      if (
        payload.sub !== req.user.id ||
        payload.orgId !== req.user.organisationId ||
        payload.projectId !== project._id.toString()
      ) {
        throw Errors.forbidden(
          'PROJECT_TOKEN_MISMATCH',
          'Project token is not valid for this user or project'
        )
      }

      if (payload.pwdVer !== project.passwordVersion) {
        throw Errors.unauthorized(
          'PROJECT_TOKEN_REVOKED',
          'Project password was reset; please unlock again'
        )
      }

      if (req.user.systemRole === 'USER') {
        const membership = await ProjectMemberModel.findOne({
          projectId: project._id,
          userId: req.user.id,
          organisationId: req.user.organisationId,
          isActive: true
        })
          .select('_id')
          .lean()

        if (!membership) {
          throw Errors.forbidden(
            'NOT_PROJECT_MEMBER',
            'You are no longer a member of this project'
          )
        }
      }

      req.projectAccess = {
        projectId: project._id.toString(),
        organisationId: project.organisationId.toString(),
        passwordVersion: project.passwordVersion,
        viaToken: true
      }

      next()
    } catch (err) {
      next(err)
    }
  }
}
