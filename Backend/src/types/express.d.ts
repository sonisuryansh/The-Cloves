import type { SystemRole } from '../constants/roles.js'

export interface AuthenticatedUser {
  id: string
  organisationId: string
  systemRole: SystemRole
  email: string
  name: string
  displayRole: string
  department: string
  permissions: string[]
}

export interface ProjectAccessContext {
  projectId: string
  organisationId: string
  passwordVersion: number
  viaToken: boolean
}

declare global {
  namespace Express {
    interface Request {
      requestId?: string
      user?: AuthenticatedUser
      projectAccess?: ProjectAccessContext
    }
  }
}

export {}
