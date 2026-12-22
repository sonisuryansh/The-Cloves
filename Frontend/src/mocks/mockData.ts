import {
  User,
  Project,
  Task,
  ProductionOrder,
  EquipmentUnit,
  AIInsight,
  ActivityEvent,
  Workspace
} from '@/types'

export { PROJECT_TEMPLATES } from '@/constants/templates'

export const MOCK_USERS: User[] = []

export const CURRENT_USER: User = {
  id: 'user-local',
  name: 'Workspace User',
  email: '',
  avatar: '',
  role: 'Member',
  department: '',
  status: 'active',
  permissions: []
}

export const DEFAULT_WORKSPACE: Workspace = {
  id: 'ws-default',
  name: 'My Workspace',
  code: '',
  plan: '',
  membersCount: 0
}

export const MOCK_WORKSPACES: Workspace[] = []

export const INITIAL_PROJECTS: Project[] = []

export const INITIAL_TASKS: Task[] = []

export const INITIAL_PRODUCTION_ORDERS: ProductionOrder[] = []

export const MOCK_EQUIPMENT: EquipmentUnit[] = []

export const INITIAL_AI_INSIGHTS: AIInsight[] = []

export const INITIAL_ACTIVITIES: ActivityEvent[] = []
