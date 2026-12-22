import { describe, it, expect, beforeEach } from 'vitest'
import {
  projectService,
  taskService,
  productionService,
  insightsService,
  teamService,
  workspaceService,
  getApiClientConfig,
  updateApiClientConfig,
  resetApiClientConfig,
  ApiError
} from '@/services'

const testUser = {
  id: 'usr-test-1',
  name: 'Test User',
  email: 'test@example.com',
  avatar: '',
  role: 'Engineer',
  department: 'Engineering',
  status: 'active' as const,
  permissions: ['Create & Edit Tasks']
}

describe('Phase 12: Centralized API Client & Configuration', () => {
  beforeEach(() => {
    resetApiClientConfig()
  })

  it('retrieves default API client configuration with no hardcoded secret key', () => {
    const config = getApiClientConfig()
    expect(config.mode).toBe('mock')
    expect(config.baseUrl).toBe('')
    expect(config.apiKey).toBeUndefined()
    expect(config.timeoutMs).toBeGreaterThan(0)
    expect(config.simulateErrors).toBe(false)
  })

  it('updates API configuration dynamically and reflects changes', () => {
    updateApiClientConfig({
      baseUrl: 'https://staging.example.com/v2',
      mockLatencyMs: 250,
      mode: 'live'
    })

    const updated = getApiClientConfig()
    expect(updated.baseUrl).toBe('https://staging.example.com/v2')
    expect(updated.mockLatencyMs).toBe(250)
    expect(updated.mode).toBe('live')
  })

  it('throws ApiError when simulateErrors is activated in configuration', async () => {
    updateApiClientConfig({ simulateErrors: true })

    await expect(projectService.getProjects()).rejects.toThrow(ApiError)
    await expect(taskService.getTasks()).rejects.toThrow('Simulated network fault')
  })
})

describe('Phase 12: Typed Services & Repositories', () => {
  beforeEach(() => {
    resetApiClientConfig()
  })

  it('starts all repositories empty without dummy seed data', async () => {
    expect(await projectService.getProjects()).toEqual([])
    expect(await taskService.getTasks()).toEqual([])
    expect(await productionService.getOrders()).toEqual([])
    expect(await productionService.getEquipment()).toEqual([])
    expect(await insightsService.getInsights()).toEqual([])
    expect(await teamService.getTeamMembers()).toEqual([])
    expect(await workspaceService.getWorkspaces()).toEqual([])
  })

  it('ProjectService: performs CRUD operations on typed projects', async () => {
    const newProj = await projectService.createProject({
      name: 'Subsea Optical Cable Rig',
      description: 'Testing high-pressure subsea sensor telemetry enclosure.',
      category: 'Hardware',
      status: 'active',
      startDate: '2026-10-01',
      dueDate: '2026-12-31',
      nextMilestone: 'Pressure Chamber Hydro-Test 40 Bar',
      owner: testUser,
      tags: ['Subsea', 'Pressure']
    })
    expect(newProj.id).toBeDefined()
    expect(newProj.name).toBe('Subsea Optical Cable Rig')

    const fetched = await projectService.getProjectById(newProj.id)
    expect(fetched?.name).toBe('Subsea Optical Cable Rig')

    const updated = await projectService.updateProject(newProj.id, {
      description: 'Updated high-pressure rating specs.'
    })
    expect(updated.description).toBe('Updated high-pressure rating specs.')

    const deleted = await projectService.deleteProject(newProj.id)
    expect(deleted).toBe(true)
    expect(await projectService.getProjectById(newProj.id)).toBeNull()
  })

  it('TaskService: manages tasks, status updates, and comments', async () => {
    const created = await taskService.createTask({
      projectId: 'proj-test',
      projectName: 'Test Project',
      title: 'Test Task',
      description: 'Service layer test',
      status: 'todo',
      priority: 'medium',
      assignee: testUser,
      reporter: testUser,
      labels: ['Test'],
      subtasks: [],
      dependencies: [],
      comments: []
    })

    const updatedTask = await taskService.updateTaskStatus(created.id, 'done')
    expect(updatedTask.status).toBe('done')
    expect(updatedTask.completedAt).toBeDefined()

    const withComment = await taskService.addTaskComment(
      created.id,
      testUser,
      'Service layer unit test comment verification.'
    )
    const latestComment = withComment.comments?.[withComment.comments.length - 1]
    expect(latestComment?.text).toBe('Service layer unit test comment verification.')

    await taskService.deleteTask(created.id)
  })

  it('WorkspaceService: exports structured repository snapshot', async () => {
    const dumpStr = await workspaceService.exportWorkspaceData()
    expect(dumpStr).toBeDefined()
    const parsed = JSON.parse(dumpStr)
    expect(parsed.platform).toContain('The Cloves')
    expect(Array.isArray(parsed.workspaces)).toBe(true)
    expect(Array.isArray(parsed.projects)).toBe(true)
    expect(Array.isArray(parsed.equipment)).toBe(true)
  })
})
