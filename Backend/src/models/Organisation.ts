import mongoose, { Schema, type Document } from 'mongoose'
import { DEFAULT_ALLOWED_OFFICE_DOMAINS } from '../constants/roles.js'

export interface IOrganisation extends Document {
  name: string
  code: string
  plan: string
  allowedOfficeDomains: string[]
  createdAt: Date
  updatedAt: Date
}

const organisationSchema = new Schema<IOrganisation>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 32 },
    plan: { type: String, default: 'Standard', trim: true },
    allowedOfficeDomains: {
      type: [String],
      default: () => [...DEFAULT_ALLOWED_OFFICE_DOMAINS]
    }
  },
  { timestamps: true }
)

export const OrganisationModel = mongoose.model<IOrganisation>('Organisation', organisationSchema)
