import mongoose, { Schema, type Document, type Types } from 'mongoose'
import { SYSTEM_ROLES, type SystemRole } from '../constants/roles.js'

export interface IUser extends Document {
  organisationId: Types.ObjectId
  name: string
  email: string
  avatar: string
  passwordHash: string
  systemRole: SystemRole
  displayRole: string
  department: string
  permissions: string[]
  status: 'active' | 'invited' | 'away'
  joinedDate: string
  lastLoginAt?: Date
  createdAt: Date
  updatedAt: Date
}

const userSchema = new Schema<IUser>(
  {
    organisationId: { type: Schema.Types.ObjectId, ref: 'Organisation', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 200 },
    avatar: { type: String, default: '' },
    passwordHash: { type: String, required: true, select: false },
    systemRole: { type: String, enum: SYSTEM_ROLES, required: true, default: 'USER' },
    displayRole: { type: String, default: 'Team Member', trim: true },
    department: { type: String, default: 'General', trim: true },
    permissions: { type: [String], default: [] },
    status: { type: String, enum: ['active', 'invited', 'away'], default: 'active', index: true },
    joinedDate: { type: String, default: () => new Date().toISOString().split('T')[0] },
    lastLoginAt: { type: Date }
  },
  { timestamps: true }
)

userSchema.index({ organisationId: 1, systemRole: 1 })

export const UserModel = mongoose.model<IUser>('User', userSchema)
