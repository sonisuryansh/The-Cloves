import mongoose, { Schema, type Document, type Types } from 'mongoose'

export interface IRefreshToken extends Document {
  userId: Types.ObjectId
  organisationId: Types.ObjectId
  tokenHash: string
  familyId: string
  expiresAt: Date
  revokedAt?: Date
  replacedByHash?: string
  createdByIp?: string
  userAgent?: string
  createdAt: Date
}

const refreshTokenSchema = new Schema<IRefreshToken>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    organisationId: { type: Schema.Types.ObjectId, ref: 'Organisation', required: true },
    tokenHash: { type: String, required: true, unique: true },
    familyId: { type: String, required: true, index: true },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date },
    replacedByHash: { type: String },
    createdByIp: { type: String },
    userAgent: { type: String }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
)

refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export const RefreshTokenModel = mongoose.model<IRefreshToken>('RefreshToken', refreshTokenSchema)
