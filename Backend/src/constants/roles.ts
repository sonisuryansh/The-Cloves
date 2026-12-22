export const SYSTEM_ROLES = ['ADMIN', 'USER'] as const
export type SystemRole = (typeof SYSTEM_ROLES)[number]

export const PERMISSIONS = [
  'Project Administration',
  'Manage Equipment & Work Orders',
  'Acknowledge AI Risk Insights',
  'Create & Edit Tasks',
  'View Production Telemetry'
] as const

export type Permission = (typeof PERMISSIONS)[number]

export const DEFAULT_USER_PERMISSIONS: Permission[] = [
  'Create & Edit Tasks',
  'View Production Telemetry'
]

export const DEFAULT_ADMIN_PERMISSIONS: Permission[] = [...PERMISSIONS]

export const PROJECT_TYPES = ['CODE', 'OFFICE'] as const
export type ProjectType = (typeof PROJECT_TYPES)[number]

export const PROJECT_CATEGORIES = ['Software', 'Hardware', 'Plant Operations', 'Research'] as const
export const PROJECT_STATUSES = ['active', 'completed', 'on-hold', 'planning'] as const

export const LOCK_CONFIG = {
  MAX_FAILED_ATTEMPTS: 5,
  LOCK_DURATION_MINUTES: 15,
  PROJECT_TOKEN_TTL_SECONDS: 30 * 60
} as const

export const DEFAULT_ALLOWED_OFFICE_DOMAINS = [
  'docs.google.com',
  'sheets.google.com',
  'slides.google.com',
  'drive.google.com',
  'office.com',
  'www.office.com',
  'word.office.com',
  'excel.office.com',
  'powerpoint.office.com',
  'onedrive.live.com',
  'sharepoint.com'
] as const
