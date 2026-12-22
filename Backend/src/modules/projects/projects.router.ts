import type { NextFunction, Request, Response } from 'express'
import { Router } from 'express'
import mongoose from 'mongoose'
import { z } from 'zod'
import {
  LOCK_CONFIG,
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
  PROJECT_TYPES
} from '../../constants/roles.js'
import { requireAuth, requireProjectAccess, requireRole } from '../../middleware/auth.js'
import { unlockRateLimiter } from '../../middleware/rateLimiter.js'
import { validate } from '../../middleware/validate.js'
import { AuditLogModel } from '../../models/AuditLog.js'
import { ProjectModel, type IProject } from '../../models/Project.js'
import { ProjectMemberModel } from '../../models/ProjectMember.js'
import { UserModel } from '../../models/User.js'
import { writeAuditLog } from '../../utils/audit.js'
import { Errors } from '../../utils/errors.js'
import { hashPassword, verifyPassword } from '../../utils/password.js'
import { signProjectToken } from '../../utils/tokens.js'

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/

const objectIdParam = z.object({
  id: z.string().refine((val) => mongoose.isValidObjectId(val), 'Invalid project ID')
})

const memberParamsSchema = z.object({
  id: z.string().refine((val) => mongoose.isValidObjectId(val), 'Invalid project ID'),
  userId: z.string().refine((val) => mongoose.isValidObjectId(val), 'Invalid user ID')
})

const createProjectSchema = z.object({
  key: z
    .string()
    .trim()
    .min(2)
    .max(16)
    .regex(/^[A-Za-z0-9_-]+$/, 'Key must be alphanumeric')
    .optional(),
  name: z.string().trim().min(2).max(160),
  description: z.string().max(4000).default(''),
  type: z.enum(PROJECT_TYPES),
  category: z.enum(PROJECT_CATEGORIES).default('Software'),
  status: z.enum(PROJECT_STATUSES).default('active'),
  startDate: z.string().regex(isoDateRegex, 'startDate must be YYYY-MM-DD'),
  deadline: z.string().regex(isoDateRegex, 'deadline must be YYYY-MM-DD'),
  password: z.string().min(6, 'Project password must be at least 6 characters').max(128),
  nextMilestone: z.string().max(300).default(''),
  tags: z.array(z.string().trim().max(40)).max(20).default([]),
  allowedDomains: z.array(z.string().trim().toLowerCase().max(200)).max(50).default([])
})

const unlockSchema = z.object({
  password: z.string().min(1, 'Project password is required').max(128)
})

const resetPasswordSchema = z.object({
  newPassword: z.string().min(6, 'New password must be at least 6 characters').max(128)
})

const addMemberSchema = z.object({
  userId: z.string().refine((val) => mongoose.isValidObjectId(val), 'Invalid user ID')
})

function serializeProjectSummary(project: {
  _id: { toString(): string }
  key: string
  name: string
  type: string
  category: string
  status: string
  startDate: string
  deadline: string
}, isLocked: boolean) {
  return {
    id: project._id.toString(),
    key: project.key,
    name: project.name,
    type: project.type,
    category: project.category,
    status: project.status,
    startDate: project.startDate,
    deadline: project.deadline,
    dueDate: project.deadline,
    isLocked
  }
}

function serializeProjectDetail(
  project: IProject,
  owner?: { _id: { toString(): string }; name: string; email: string; avatar: string; displayRole: string; department: string } | null
) {
  return {
    id: project._id.toString(),
    key: project.key,
    name: project.name,
    description: project.description,
    type: project.type,
    category: project.category,
    status: project.status,
    startDate: project.startDate,
    deadline: project.deadline,
    dueDate: project.deadline,
    nextMilestone: project.nextMilestone,
    tags: project.tags,
    allowedDomains: project.allowedDomains,
    owner: owner
      ? {
          id: owner._id.toString(),
          name: owner.name,
          email: owner.email,
          avatar: owner.avatar,
          role: owner.displayRole,
          department: owner.department
        }
      : { id: project.ownerId.toString(), name: '', email: '', avatar: '', role: '', department: '' },
    isLocked: false,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt
  }
}

export const projectsRouter = Router()

projectsRouter.use(requireAuth)

/**
 * List projects scoped strictly to caller:
 * - ADMIN sees all projects in their own organisation.
 * - USER sees only active assigned projects (locked summary metadata only).
 */
projectsRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user!

    if (user.systemRole === 'ADMIN') {
      const projects = await ProjectModel.find({ organisationId: user.organisationId })
        .sort({ createdAt: -1 })
        .lean()
      res.json({
        projects: projects.map((p) => serializeProjectSummary(p, false))
      })
      return
    }

    const memberships = await ProjectMemberModel.find({
      userId: user.id,
      organisationId: user.organisationId,
      isActive: true
    })
      .select('projectId')
      .lean()

    const projectIds = memberships.map((m) => m.projectId)
    if (projectIds.length === 0) {
      res.json({ projects: [] })
      return
    }

    const projects = await ProjectModel.find({
      _id: { $in: projectIds },
      organisationId: user.organisationId
    })
      .sort({ createdAt: -1 })
      .lean()

    res.json({
      projects: projects.map((p) => serializeProjectSummary(p, true))
    })
  } catch (err) {
    next(err)
  }
})

/**
 * Create a new project (ADMIN only).
 * Automatically adds creator as active ProjectMember.
 */
projectsRouter.post(
  '/',
  requireRole('ADMIN'),
  validate({ body: createProjectSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = req.user!
      const body = req.body as z.infer<typeof createProjectSchema>

      if (body.deadline < body.startDate) {
        throw Errors.badRequest('INVALID_DATE_RANGE', 'Deadline cannot be earlier than startDate')
      }

      const generatedKey =
        body.key?.toUpperCase() ||
        body.name.replace(/[^A-Za-z0-9]/g, '').slice(0, 6).toUpperCase() ||
        'PRJ'

      const existingKey = await ProjectModel.findOne({
        organisationId: user.organisationId,
        key: generatedKey
      }).lean()
      if (existingKey) {
        throw Errors.conflict('PROJECT_KEY_EXISTS', `Project key "${generatedKey}" is already in use`)
      }

      const passwordHash = await hashPassword(body.password)

      const project = await ProjectModel.create({
        organisationId: user.organisationId,
        key: generatedKey,
        name: body.name,
        description: body.description,
        type: body.type,
        category: body.category,
        status: body.status,
        ownerId: user.id,
        startDate: body.startDate,
        deadline: body.deadline,
        passwordHash,
        passwordVersion: 1,
        nextMilestone: body.nextMilestone,
        tags: body.tags,
        allowedDomains: body.allowedDomains
      })

      await ProjectMemberModel.create({
        organisationId: user.organisationId,
        projectId: project._id,
        userId: user.id,
        addedBy: user.id,
        isActive: true
      })

      await writeAuditLog({
        organisationId: user.organisationId,
        projectId: project._id,
        actorId: user.id,
        action: 'project.create',
        targetType: 'project',
        targetId: project._id.toString(),
        targetTitle: project.name,
        outcome: 'success',
        metadata: { type: project.type, key: project.key },
        req
      })

      const owner = await UserModel.findById(user.id)
        .select('name email avatar displayRole department')
        .lean()

      res.status(201).json({
        project: serializeProjectDetail(project, owner)
      })
    } catch (err) {
      next(err)
    }
  }
)

/**
 * Unlock project with password.
 * Requires BOTH active membership (for USER) AND valid project password.
 * Locks (user, project) for 15 minutes after 5 failed attempts. Logs every attempt.
 */
projectsRouter.post(
  '/:id/unlock',
  unlockRateLimiter,
  validate({ params: objectIdParam, body: unlockSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = req.user!
      const projectId = req.params.id
      const { password } = req.body as z.infer<typeof unlockSchema>

      const project = await ProjectModel.findOne({
        _id: projectId,
        organisationId: user.organisationId
      }).select('+passwordHash')

      if (!project) {
        throw Errors.notFound('PROJECT_NOT_FOUND', 'Project not found')
      }

      let member = await ProjectMemberModel.findOne({
        projectId: project._id,
        userId: user.id,
        organisationId: user.organisationId
      })

      if (!member || !member.isActive) {
        if (user.systemRole === 'ADMIN') {
          // Ensure org admin always has an active membership record for tracking unlock lockouts
          member = await ProjectMemberModel.findOneAndUpdate(
            { projectId: project._id, userId: user.id },
            {
              $setOnInsert: {
                organisationId: user.organisationId,
                projectId: project._id,
                userId: user.id,
                addedBy: user.id
              },
              $set: { isActive: true, revokedAt: undefined }
            },
            { upsert: true, new: true }
          )
        } else {
          await writeAuditLog({
            organisationId: user.organisationId,
            projectId: project._id,
            actorId: user.id,
            action: 'project.unlock',
            targetType: 'project',
            targetId: project._id.toString(),
            targetTitle: project.name,
            outcome: 'blocked',
            metadata: { reason: 'not_a_member' },
            req
          })
          throw Errors.forbidden('NOT_PROJECT_MEMBER', 'You are not a member of this project')
        }
        if (!member) {
          throw Errors.forbidden('NOT_PROJECT_MEMBER', 'Could not initialize project membership')
        }
      }

      const now = new Date()

      if (member.lockedUntil && member.lockedUntil.getTime() > now.getTime()) {
        const retryAfterSeconds = Math.ceil((member.lockedUntil.getTime() - now.getTime()) / 1000)
        await writeAuditLog({
          organisationId: user.organisationId,
          projectId: project._id,
          actorId: user.id,
          action: 'project.unlock',
          targetType: 'project',
          targetId: project._id.toString(),
          targetTitle: project.name,
          outcome: 'blocked',
          metadata: { reason: 'locked', lockedUntil: member.lockedUntil.toISOString() },
          req
        })
        throw Errors.locked(
          'PROJECT_LOCKED',
          `Too many failed attempts. Locked until ${member.lockedUntil.toISOString()}`,
          { lockedUntil: member.lockedUntil.toISOString(), retryAfterSeconds }
        )
      }

      // If a previous lockout has expired, reset counter before evaluating this attempt
      if (member.lockedUntil && member.lockedUntil.getTime() <= now.getTime()) {
        member.failedUnlockAttempts = 0
        member.lockedUntil = null
      }

      const isMatch = await verifyPassword(project.passwordHash, password)

      if (!isMatch) {
        member.failedUnlockAttempts += 1

        if (member.failedUnlockAttempts >= LOCK_CONFIG.MAX_FAILED_ATTEMPTS) {
          member.lockedUntil = new Date(
            now.getTime() + LOCK_CONFIG.LOCK_DURATION_MINUTES * 60 * 1000
          )
          await member.save()

          await writeAuditLog({
            organisationId: user.organisationId,
            projectId: project._id,
            actorId: user.id,
            action: 'project.unlock',
            targetType: 'project',
            targetId: project._id.toString(),
            targetTitle: project.name,
            outcome: 'blocked',
            metadata: {
              reason: 'lockout_triggered',
              failedAttempts: member.failedUnlockAttempts,
              lockedUntil: member.lockedUntil.toISOString()
            },
            req
          })

          throw Errors.locked(
            'PROJECT_LOCKED',
            `Too many wrong password attempts. Project locked for ${LOCK_CONFIG.LOCK_DURATION_MINUTES} minutes.`,
            {
              lockedUntil: member.lockedUntil.toISOString(),
              retryAfterSeconds: LOCK_CONFIG.LOCK_DURATION_MINUTES * 60
            }
          )
        }

        await member.save()
        const remainingAttempts = LOCK_CONFIG.MAX_FAILED_ATTEMPTS - member.failedUnlockAttempts

        await writeAuditLog({
          organisationId: user.organisationId,
          projectId: project._id,
          actorId: user.id,
          action: 'project.unlock',
          targetType: 'project',
          targetId: project._id.toString(),
          targetTitle: project.name,
          outcome: 'failure',
          metadata: {
            reason: 'invalid_password',
            failedAttempts: member.failedUnlockAttempts,
            remainingAttempts
          },
          req
        })

        throw Errors.unauthorized(
          'INVALID_PROJECT_PASSWORD',
          'Incorrect project password',
          { remainingAttempts }
        )
      }

      member.failedUnlockAttempts = 0
      member.lockedUntil = null
      await member.save()

      const { token, expiresAt } = signProjectToken({
        userId: user.id,
        organisationId: user.organisationId,
        projectId: project._id.toString(),
        passwordVersion: project.passwordVersion
      })

      await writeAuditLog({
        organisationId: user.organisationId,
        projectId: project._id,
        actorId: user.id,
        action: 'project.unlock',
        targetType: 'project',
        targetId: project._id.toString(),
        targetTitle: project.name,
        outcome: 'success',
        req
      })

      res.json({
        projectToken: token,
        tokenType: 'ProjectToken',
        expiresIn: LOCK_CONFIG.PROJECT_TOKEN_TTL_SECONDS,
        expiresAt: expiresAt.toISOString()
      })
    } catch (err) {
      next(err)
    }
  }
)

/**
 * Full project details — requires valid X-Project-Token for USER.
 */
projectsRouter.get(
  '/:id',
  validate({ params: objectIdParam }),
  requireProjectAccess(),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const project = await ProjectModel.findOne({
        _id: req.projectAccess!.projectId,
        organisationId: req.projectAccess!.organisationId
      })
      if (!project) {
        throw Errors.notFound('PROJECT_NOT_FOUND', 'Project not found')
      }

      const owner = await UserModel.findById(project.ownerId)
        .select('name email avatar displayRole department')
        .lean()

      res.json({
        project: serializeProjectDetail(project, owner)
      })
    } catch (err) {
      next(err)
    }
  }
)

/**
 * Reset project password (ADMIN only).
 * Increments passwordVersion so all existing project tokens are revoked immediately.
 */
projectsRouter.post(
  '/:id/reset-password',
  requireRole('ADMIN'),
  validate({ params: objectIdParam, body: resetPasswordSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = req.user!
      const { newPassword } = req.body as z.infer<typeof resetPasswordSchema>

      const newHash = await hashPassword(newPassword)

      const project = await ProjectModel.findOneAndUpdate(
        { _id: req.params.id, organisationId: user.organisationId },
        {
          $set: { passwordHash: newHash },
          $inc: { passwordVersion: 1 }
        },
        { new: true }
      )

      if (!project) {
        throw Errors.notFound('PROJECT_NOT_FOUND', 'Project not found')
      }

      // Clear any active lockouts so members can unlock using the new password
      await ProjectMemberModel.updateMany(
        { projectId: project._id, organisationId: user.organisationId },
        { $set: { failedUnlockAttempts: 0, lockedUntil: null } }
      )

      await writeAuditLog({
        organisationId: user.organisationId,
        projectId: project._id,
        actorId: user.id,
        action: 'project.reset_password',
        targetType: 'project',
        targetId: project._id.toString(),
        targetTitle: project.name,
        outcome: 'success',
        metadata: { passwordVersion: project.passwordVersion },
        req
      })

      res.json({
        success: true,
        passwordVersion: project.passwordVersion,
        message: 'Project password updated and all existing project tokens revoked'
      })
    } catch (err) {
      next(err)
    }
  }
)

/**
 * List project members (ADMIN only).
 */
projectsRouter.get(
  '/:id/members',
  requireRole('ADMIN'),
  validate({ params: objectIdParam }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = req.user!
      const project = await ProjectModel.findOne({
        _id: req.params.id,
        organisationId: user.organisationId
      }).lean()
      if (!project) {
        throw Errors.notFound('PROJECT_NOT_FOUND', 'Project not found')
      }

      const members = await ProjectMemberModel.find({
        projectId: project._id,
        organisationId: user.organisationId,
        isActive: true
      })
        .populate('userId', 'name email avatar systemRole displayRole department status')
        .lean()

      res.json({
        members: members.map((m) => {
          const memberUser = m.userId as unknown as {
            _id: { toString(): string }
            name: string
            email: string
            avatar: string
            systemRole: string
            displayRole: string
            department: string
            status: string
          }
          return {
            id: memberUser._id.toString(),
            name: memberUser.name,
            email: memberUser.email,
            avatar: memberUser.avatar,
            role: memberUser.displayRole,
            systemRole: memberUser.systemRole,
            department: memberUser.department,
            status: memberUser.status,
            joinedAt: m.joinedAt,
            failedUnlockAttempts: m.failedUnlockAttempts,
            lockedUntil: m.lockedUntil
          }
        })
      })
    } catch (err) {
      next(err)
    }
  }
)

/**
 * Add member to project (ADMIN only, same organisation).
 */
projectsRouter.post(
  '/:id/members',
  requireRole('ADMIN'),
  validate({ params: objectIdParam, body: addMemberSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const admin = req.user!
      const { userId } = req.body as z.infer<typeof addMemberSchema>

      const project = await ProjectModel.findOne({
        _id: req.params.id,
        organisationId: admin.organisationId
      }).lean()
      if (!project) {
        throw Errors.notFound('PROJECT_NOT_FOUND', 'Project not found')
      }

      const targetUser = await UserModel.findOne({
        _id: userId,
        organisationId: admin.organisationId
      }).lean()
      if (!targetUser) {
        throw Errors.notFound('USER_NOT_FOUND', 'User not found in your organisation')
      }

      const membership = await ProjectMemberModel.findOneAndUpdate(
        { projectId: project._id, userId: targetUser._id },
        {
          $setOnInsert: {
            organisationId: admin.organisationId,
            projectId: project._id,
            userId: targetUser._id,
            addedBy: admin.id,
            joinedAt: new Date()
          },
          $set: {
            isActive: true,
            revokedAt: undefined,
            failedUnlockAttempts: 0,
            lockedUntil: null
          }
        },
        { upsert: true, new: true }
      )

      await writeAuditLog({
        organisationId: admin.organisationId,
        projectId: project._id,
        actorId: admin.id,
        action: 'project.member_add',
        targetType: 'member',
        targetId: targetUser._id.toString(),
        targetTitle: targetUser.email,
        outcome: 'success',
        req
      })

      res.status(201).json({
        member: {
          id: targetUser._id.toString(),
          name: targetUser.name,
          email: targetUser.email,
          systemRole: targetUser.systemRole,
          isActive: membership.isActive,
          joinedAt: membership.joinedAt
        }
      })
    } catch (err) {
      next(err)
    }
  }
)

/**
 * Remove member from project (ADMIN only).
 * Immediately revokes access and invalidates any existing project token.
 */
projectsRouter.delete(
  '/:id/members/:userId',
  requireRole('ADMIN'),
  validate({ params: memberParamsSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const admin = req.user!
      const project = await ProjectModel.findOne({
        _id: req.params.id,
        organisationId: admin.organisationId
      }).lean()
      if (!project) {
        throw Errors.notFound('PROJECT_NOT_FOUND', 'Project not found')
      }

      const membership = await ProjectMemberModel.findOneAndUpdate(
        {
          projectId: project._id,
          userId: req.params.userId,
          organisationId: admin.organisationId,
          isActive: true
        },
        {
          $set: {
            isActive: false,
            revokedAt: new Date()
          }
        },
        { new: true }
      )

      if (!membership) {
        throw Errors.notFound('MEMBER_NOT_FOUND', 'Active project membership not found')
      }

      await writeAuditLog({
        organisationId: admin.organisationId,
        projectId: project._id,
        actorId: admin.id,
        action: 'project.member_remove',
        targetType: 'member',
        targetId: req.params.userId,
        targetTitle: project.name,
        outcome: 'success',
        req
      })

      res.json({ success: true })
    } catch (err) {
      next(err)
    }
  }
)

/**
 * Audit logs for a project (ADMIN only).
 */
projectsRouter.get(
  '/:id/audit-logs',
  requireRole('ADMIN'),
  validate({ params: objectIdParam }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const admin = req.user!
      const project = await ProjectModel.findOne({
        _id: req.params.id,
        organisationId: admin.organisationId
      }).lean()
      if (!project) {
        throw Errors.notFound('PROJECT_NOT_FOUND', 'Project not found')
      }

      const logs = await AuditLogModel.find({
        projectId: project._id,
        organisationId: admin.organisationId
      })
        .sort({ createdAt: -1 })
        .limit(100)
        .lean()

      res.json({
        logs: logs.map((l) => ({
          id: l._id.toString(),
          action: l.action,
          actorId: l.actorId?.toString(),
          targetType: l.targetType,
          targetId: l.targetId,
          targetTitle: l.targetTitle,
          outcome: l.outcome,
          metadata: l.metadata,
          createdAt: l.createdAt
        }))
      })
    } catch (err) {
      next(err)
    }
  }
)
