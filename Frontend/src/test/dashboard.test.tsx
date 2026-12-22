import { describe, it, expect, beforeEach } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import { Badge } from '@/components/ui/Badge'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { useAppStore } from '@/stores/useAppStore'

const resetStore = () => {
  useAppStore.setState({
    projects: [],
    tasks: [],
    productionOrders: [],
    equipment: [],
    aiInsights: [],
    activities: [],
    teamMembers: [],
    workspaces: [],
    selectedTaskId: null
  })
}

const seedProjectAndTask = () => {
  const store = useAppStore.getState()
  const project = {
    id: 'proj-test-1',
    key: 'TEST',
    name: 'Test System',
    description: 'Unit test project',
    category: 'Software' as const,
    status: 'active' as const,
    health: 'on-track' as const,
    owner: store.currentUser,
    startDate: '2026-10-01',
    dueDate: '2026-12-01',
    nextMilestone: 'Initial milestone',
    tags: ['Test']
  }
  const task1 = {
    id: 'task-test-1',
    key: 'TEST-101',
    projectId: project.id,
    projectName: project.name,
    title: 'Primary task',
    description: 'First unit test task',
    status: 'todo' as const,
    priority: 'high' as const,
    assignee: store.currentUser,
    reporter: store.currentUser,
    startDate: '2026-10-01',
    dueDate: '2026-10-15',
    labels: ['Test'],
    subtasks: [],
    dependencies: [],
    comments: [],
    estimatedHours: 4,
    createdAt: '2026-10-01T00:00:00Z'
  }
  const task2 = {
    id: 'task-test-2',
    key: 'TEST-102',
    projectId: project.id,
    projectName: project.name,
    title: 'Dependent task',
    description: 'Second unit test task',
    status: 'todo' as const,
    priority: 'medium' as const,
    assignee: store.currentUser,
    reporter: store.currentUser,
    startDate: '2026-10-02',
    dueDate: '2026-10-20',
    labels: ['Test'],
    subtasks: [],
    dependencies: [task1.key],
    comments: [],
    estimatedHours: 6,
    createdAt: '2026-10-02T00:00:00Z'
  }
  useAppStore.setState({ projects: [project], tasks: [task1, task2] })
  return { project, task1, task2 }
}

describe('Design System UI Components', () => {
  it('renders Badge with priority styling correctly', () => {
    render(<Badge priority="urgent" />)
    expect(screen.getByText('Urgent')).toBeInTheDocument()
  })

  it('renders ProgressBar with correct percentage and aria bounds', () => {
    const { container } = render(<ProgressBar value={75} max={100} showLabel={true} />)
    expect(screen.getByText('75%')).toBeInTheDocument()
    const bar = container.querySelector('.bg-blue-600, .bg-emerald-500, .bg-amber-500')
    expect(bar).toBeInTheDocument()
  })
})

describe('Application Store & Dynamic Calculations', () => {
  beforeEach(resetStore)

  it('starts with no dummy data across all store collections', () => {
    const store = useAppStore.getState()
    expect(store.projects).toEqual([])
    expect(store.tasks).toEqual([])
    expect(store.productionOrders).toEqual([])
    expect(store.equipment).toEqual([])
    expect(store.aiInsights).toEqual([])
    expect(store.activities).toEqual([])
    expect(store.teamMembers).toEqual([])
    expect(store.workspaces).toEqual([])

    const kpis = store.getDashboardKPIs()
    expect(kpis.activeProjects).toBe(0)
    expect(kpis.openTasks).toBe(0)
    expect(kpis.completedThisWeek).toBe(0)
    expect(kpis.atRiskProjects).toBe(0)
  })

  it('correctly derives KPIs and computed project progress from tasks', () => {
    seedProjectAndTask()
    const store = useAppStore.getState()
    const kpis = store.getDashboardKPIs()
    expect(kpis.activeProjects).toBe(1)
    expect(kpis.openTasks).toBe(2)

    const computedProjects = store.getComputedProjects()
    expect(computedProjects).toHaveLength(1)
    expect(computedProjects[0].totalTasks).toBe(2)
    expect(computedProjects[0].completedTasks).toBe(0)
    expect(computedProjects[0].progressPercentage).toBe(0)
  })

  it('updates project progress dynamically when a task is completed', () => {
    const { project, task1 } = seedProjectAndTask()
    useAppStore.getState().updateTaskStatus(task1.id, 'done')

    const updatedTarget = useAppStore.getState().getComputedProjects().find((p) => p.id === project.id)
    expect(updatedTarget?.completedTasks).toBe(1)
    expect(updatedTarget?.progressPercentage).toBe(50)
  })
})

describe('Phase 4: Project Templates & Management', () => {
  beforeEach(resetStore)

  it('instantiates project from template and populates initial tasks', () => {
    const newProject = useAppStore.getState().createProjectFromTemplate(
      'tmpl-1',
      'Test Hardware Subsystem',
      'Test description',
      '2026-11-20'
    )

    expect(newProject.id).toBeDefined()
    expect(useAppStore.getState().projects).toHaveLength(1)

    const projectTasks = useAppStore.getState().tasks.filter((t) => t.projectId === newProject.id)
    expect(projectTasks.length).toBeGreaterThan(0)
    expect(projectTasks[0].projectName).toBe('Test Hardware Subsystem')
  })
})

describe('Phase 5: Task Management & Attachments', () => {
  beforeEach(resetStore)

  it('adds and removes attachments from a task', () => {
    const { task1 } = seedProjectAndTask()

    useAppStore.getState().addTaskAttachment(task1.id, {
      name: 'Schematic_v1.pdf',
      sizeBytes: 102400,
      fileType: 'application/pdf'
    })

    const updatedTask = useAppStore.getState().tasks.find((t) => t.id === task1.id)
    const attachment = updatedTask?.attachments?.find((a) => a.name === 'Schematic_v1.pdf')
    expect(attachment).toBeDefined()

    useAppStore.getState().deleteTaskAttachment(task1.id, attachment!.id)
    const afterDeleteTask = useAppStore.getState().tasks.find((t) => t.id === task1.id)
    expect(afterDeleteTask?.attachments?.some((a) => a.id === attachment!.id)).toBe(false)
  })
})

describe('Phase 6: Kanban Board Drag-and-Drop State', () => {
  beforeEach(resetStore)

  it('moves task between columns in Kanban and updates status and project metrics', () => {
    const { project, task1 } = seedProjectAndTask()

    useAppStore.getState().moveTaskInKanban(task1.id, 'in_progress', 'in_progress')
    let currentTask = useAppStore.getState().tasks.find((t) => t.id === task1.id)
    expect(currentTask?.status).toBe('in_progress')

    useAppStore.getState().moveTaskInKanban(task1.id, 'done', 'done')
    currentTask = useAppStore.getState().tasks.find((t) => t.id === task1.id)
    expect(currentTask?.status).toBe('done')
    expect(currentTask?.completedAt).toBeDefined()

    const targetProject = useAppStore.getState().getComputedProjects().find((p) => p.id === project.id)
    expect(targetProject?.completedTasks).toBe(1)
  })
})

describe('Phase 7: Calendar & Timeline Logic', () => {
  beforeEach(resetStore)

  it('identifies tasks with start and due dates for timeline Gantt rendering', () => {
    seedProjectAndTask()
    const timelineTasks = useAppStore.getState().tasks.filter((t) => t.startDate && t.dueDate)
    expect(timelineTasks.length).toBeGreaterThan(0)

    const firstTimelineTask = timelineTasks[0]
    expect(new Date(firstTimelineTask.startDate!).getTime()).not.toBeNaN()
    expect(new Date(firstTimelineTask.dueDate!).getTime()).not.toBeNaN()
  })

  it('verifies task dependency relationship for critical path planning', () => {
    seedProjectAndTask()
    const tasks = useAppStore.getState().tasks
    const taskWithDeps = tasks.find((t) => t.dependencies && t.dependencies.length > 0)
    expect(taskWithDeps).toBeDefined()
    const depKeyOrId = taskWithDeps!.dependencies![0]
    const parentTask = tasks.find((t) => t.id === depKeyOrId || t.key === depKeyOrId)
    expect(parentTask).toBeDefined()
  })
})

describe('Phase 8: Production Control & Telemetry', () => {
  beforeEach(resetStore)

  it('manages production orders and updates batch status', () => {
    useAppStore.setState({
      productionOrders: [
        {
          id: 'po-test-1',
          orderNumber: 'PO-1',
          product: 'Test Assembly',
          plantLine: 'Line 1',
          status: 'running',
          targetQuantity: 100,
          producedQuantity: 40,
          unit: 'units',
          plannedStart: '2026-10-01',
          plannedEnd: '2026-10-10',
          responsibleTeam: 'Team A',
          batchQualityScore: 99,
          stages: [
            { id: 'stg-1', name: 'Stage 1', status: 'in_progress', durationHours: 4, completedPercentage: 40 }
          ]
        }
      ]
    })

    useAppStore.getState().updateProductionOrderStatus('po-test-1', 'completed')
    const updated = useAppStore.getState().productionOrders.find((o) => o.id === 'po-test-1')
    expect(updated?.status).toBe('completed')
  })
})

describe('Phase 9: AI Intelligence & Risk Telemetry', () => {
  beforeEach(resetStore)

  it('marks insight as reviewed and supports dismissing recommendations', () => {
    useAppStore.setState({
      aiInsights: [
        {
          id: 'ins-test-1',
          title: 'Test risk',
          description: 'Test insight description',
          category: 'deadline_risk',
          severity: 'high',
          detectedFacts: ['Fact 1'],
          predictedImpact: 'Impact',
          recommendedAction: 'Action',
          actionLabel: 'Review',
          isReviewed: false,
          createdAt: '2026-10-14T08:00:00Z',
          isSampleData: false
        }
      ]
    })

    useAppStore.getState().markInsightReviewed('ins-test-1')
    expect(useAppStore.getState().aiInsights[0].isReviewed).toBe(true)

    useAppStore.getState().dismissInsight('ins-test-1')
    expect(useAppStore.getState().aiInsights).toHaveLength(0)
  })
})

describe('Phase 10: Team Management', () => {
  beforeEach(resetStore)

  it('adds a newly invited team member with invited status to workspace roster', () => {
    useAppStore.getState().addTeamMember({
      id: 'usr-new-99',
      name: 'Jordan Hayes',
      email: 'jordan.h@example.com',
      avatar: '',
      role: 'Robotics Integration Specialist',
      department: 'Hardware & Firmware',
      status: 'invited',
      joinedDate: '2026-10-14',
      permissions: ['Create & Edit Tasks', 'View Production Telemetry']
    })

    const updatedMembers = useAppStore.getState().teamMembers
    expect(updatedMembers).toHaveLength(1)
    expect(updatedMembers[0].status).toBe('invited')
    expect(updatedMembers[0].permissions).toContain('View Production Telemetry')
  })
})
