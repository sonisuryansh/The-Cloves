import mongoose, { Schema, type Document, type Types } from 'mongoose'

export interface IAuditLog extends Document {
  organisationId: Types.ObjectId
  projectId?: Types.ObjectId
  actorId?: Types.ObjectId
  action: string
  targetType: 'auth' | 'project' | 'member' | 'task' | 'production' | 'milestone' | 'device' | 'insight'
  targetId: string
  targetTitle: string
  outcome: 'success' | 'failure' | 'blocked'
  metadata?: Record<string, unknown>
  ip?: string
  userAgent?: string
  createdAt: Date
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    organisationId: { type: Schema.Types.ObjectId, ref: 'Organisation', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', index: true },
    actorId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    action: { type: String, required: true, trim: true },
    targetType: {
      type: String,
      enum: ['auth', 'project', 'member', 'task', 'production', 'milestone', 'device', 'insight'],
      required: true
    },
    targetId: { type: String, required: true },
    targetTitle: { type: String, default: '' },
    outcome: { type: String, enum: ['success', 'failure', 'blocked'], required: true, default: 'success' },
    metadata: { type: Schema.Types.Mixed },
    ip: { type: String },
    userAgent: { type: String }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
)

auditLogSchema.index({ organisationId: 1, createdAt: -1 })
auditLogSchema.index({ projectId: 1, createdAt: -1 })

export const AuditLogModel = mongoose.model<IAuditLog>('AuditLog', auditLogSchema)
