import mongoose, { Schema, type Document, type Types } from 'mongoose'

export interface IProjectMember extends Document {
  organisationId: Types.ObjectId
  projectId: Types.ObjectId
  userId: Types.ObjectId
  addedBy: Types.ObjectId
  isActive: boolean
  revokedAt?: Date
  failedUnlockAttempts: number
  lockedUntil?: Date | null
  joinedAt: Date
  createdAt: Date
  updatedAt: Date
}

const projectMemberSchema = new Schema<IProjectMember>(
  {
    organisationId: { type: Schema.Types.ObjectId, ref: 'Organisation', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    addedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    isActive: { type: Boolean, default: true, index: true },
    revokedAt: { type: Date },
    failedUnlockAttempts: { type: Number, default: 0, min: 0 },
    lockedUntil: { type: Date, default: null },
    joinedAt: { type: Date, default: () => new Date() }
  },
  { timestamps: true }
)

projectMemberSchema.index({ projectId: 1, userId: 1 }, { unique: true })
projectMemberSchema.index({ userId: 1, isActive: 1 })

export const ProjectMemberModel = mongoose.model<IProjectMember>('ProjectMember', projectMemberSchema)
