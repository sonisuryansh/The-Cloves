import mongoose, { Schema, type Document, type Types } from 'mongoose'
import {
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
  PROJECT_TYPES,
  type ProjectType
} from '../constants/roles.js'

export interface IProject extends Document {
  organisationId: Types.ObjectId
  key: string
  name: string
  description: string
  type: ProjectType
  category: 'Software' | 'Hardware' | 'Plant Operations' | 'Research'
  status: 'active' | 'completed' | 'on-hold' | 'planning'
  ownerId: Types.ObjectId
  startDate: string
  deadline: string
  passwordHash: string
  passwordVersion: number
  nextMilestone: string
  tags: string[]
  allowedDomains: string[]
  createdAt: Date
  updatedAt: Date
}

const projectSchema = new Schema<IProject>(
  {
    organisationId: { type: Schema.Types.ObjectId, ref: 'Organisation', required: true, index: true },
    key: { type: String, required: true, uppercase: true, trim: true, maxlength: 16 },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, default: '', maxlength: 4000 },
    type: { type: String, enum: PROJECT_TYPES, required: true },
    category: { type: String, enum: PROJECT_CATEGORIES, default: 'Software' },
    status: { type: String, enum: PROJECT_STATUSES, default: 'active', index: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    startDate: { type: String, required: true },
    deadline: { type: String, required: true },
    passwordHash: { type: String, required: true, select: false },
    passwordVersion: { type: Number, default: 1, min: 1 },
    nextMilestone: { type: String, default: '' },
    tags: { type: [String], default: [] },
    allowedDomains: { type: [String], default: [] }
  },
  { timestamps: true }
)

projectSchema.index({ organisationId: 1, key: 1 }, { unique: true })
projectSchema.index({ organisationId: 1, status: 1, createdAt: -1 })

export const ProjectModel = mongoose.model<IProject>('Project', projectSchema)
