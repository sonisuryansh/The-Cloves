import { DashboardProjectRow } from '@/types'
import { apiConfig, request } from './api-client'

interface DashboardProjectsResponse {
  projects?: DashboardProjectRow[]
  items?: DashboardProjectRow[]
}

/**
 * Fetches admin Project Progress table rows from the backend dashboard API.
 * Returns null when the backend API is not configured or unavailable so the UI
 * renders "—" instead of inventing values.
 */
export async function fetchDashboardProjects(): Promise<DashboardProjectRow[] | null> {
  if (apiConfig.mode !== 'live' || !apiConfig.baseUrl) {
    return null
  }

  try {
    const res = await request<DashboardProjectsResponse>('/dashboard/projects')
    if (Array.isArray(res?.projects)) return res.projects
    if (Array.isArray(res?.items)) return res.items
    return null
  } catch {
    return null
  }
}
