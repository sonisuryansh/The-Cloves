import type { Request } from 'express'
import type { Types } from 'mongoose'
import { AuditLogModel } from '../models/AuditLog.js'

export interface AuditEntry {
  organisationId: string | Types.ObjectId
  projectId?: string | Types.ObjectId
  actorId?: string | Types.ObjectId
  action: string
  targetType: 'auth' | 'project' | 'member' | 'task' | 'production' | 'milestone' | 'device' | 'insight'
  targetId: string
  targetTitle?: string
  outcome: 'success' | 'failure' | 'blocked'
  metadata?: Record<string, unknown>
  req?: Request
}

export async function writeAuditLog(entry: AuditEntry): Promise<void> {
  await AuditLogModel.create({
    organisationId: entry.organisationId,
    projectId: entry.projectId,
    actorId: entry.actorId,
    action: entry.action,
    targetType: entry.targetType,
    targetId: entry.targetId,
    targetTitle: entry.targetTitle ?? '',
    outcome: entry.outcome,
    metadata: entry.metadata,
    ip: entry.req?.ip,
    userAgent: entry.req?.get('user-agent')
  })
}
