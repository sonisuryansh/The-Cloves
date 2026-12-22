import { describe, it, expect, beforeEach } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { OverviewDashboard } from '@/features/dashboard/OverviewDashboard'
import { Sidebar } from '@/components/layout/Sidebar'
import { SettingsPage } from '@/features/settings/SettingsPage'
import { RequireAdmin } from '@/components/common/RequireAdmin'
import { useAppStore } from '@/stores/useAppStore'

const resetStore = (role: 'ADMIN' | 'USER' = 'ADMIN', name = '') => {
  useAppStore.setState({
    currentUser: {
      id: 'user-local',
      name,
      email: 'test@example.com',
      avatar: '',
      role: role === 'ADMIN' ? 'Administrator' : 'Member',
      systemRole: role,
      department: 'Engineering',
      status: 'active',
      permissions: []
    },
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

const renderOverview = () =>
  render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<OverviewDashboard />} />
        <Route path="/projects/:id" element={<div>Project Detail Route</div>} />
      </Routes>
    </MemoryRouter>
  )

describe('Overview Dashboard Fixes', () => {
  beforeEach(() => resetStore('ADMIN', ''))

  it('shows only time greeting when user has no name, and first name when set', () => {
    const { unmount } = renderOverview()
    const heading = screen.getByRole('heading', { level: 1 })
    expect(heading.textContent).toMatch(/^Good (morning|afternoon|evening)$/)
    unmount()

    resetStore('ADMIN', 'Suryansh Soni')
    renderOverview()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(
      /^Good (morning|afternoon|evening), Suryansh$/
    )
  })

  it('removes banner Create Task, disables Add Task & Risk Scan with tooltip when empty, and uses grey zero counts', () => {
    renderOverview()

    expect(screen.queryByRole('button', { name: 'Create Task' })).not.toBeInTheDocument()

    const addTaskBtn = screen.getByRole('button', { name: 'Add Task' })
    expect(addTaskBtn).toBeDisabled()

    const riskScanBtn = screen.getByRole('button', { name: 'Run Risk Scan' })
    expect(riskScanBtn).toBeDisabled()
    expect(riskScanBtn.parentElement).toHaveAttribute(
      'title',
      'Add projects and tasks before running a risk scan.'
    )

    expect(screen.getByText('0 At Risk')).toHaveClass('text-slate-500')
    expect(screen.getByText('0 urgent')).toHaveClass('text-slate-500')
    expect(screen.getByText('0 On Track')).toHaveClass('text-slate-500')
    expect(screen.getByText('0 In Progress')).toHaveClass('text-slate-500')
    expect(screen.getByText('0 completed this week')).toBeInTheDocument()
    expect(screen.queryByText('Calculated from task data')).not.toBeInTheDocument()
  })

  it('shows Create your first project for ADMIN, No project assigned yet for MEMBER, and All Caught Up only with projects', () => {
    const { unmount } = renderOverview()
    expect(screen.getAllByText('Create your first project').length).toBeGreaterThan(0)
    expect(screen.queryByText('All Caught Up!')).not.toBeInTheDocument()
    unmount()

    resetStore('USER', 'Riya Patel')
    const { unmount: unmountMember } = renderOverview()
    expect(screen.getAllByText('No project assigned yet').length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: 'Run Risk Scan' })).not.toBeInTheDocument()
    expect(screen.queryByText('All Caught Up!')).not.toBeInTheDocument()
    unmountMember()

    // With a project but zero open tasks -> shows All Caught Up!
    resetStore('ADMIN', 'Admin')
    useAppStore.setState({
      projects: [
        {
          id: 'proj-1',
          key: 'PRJ1',
          name: 'Alpha Project',
          description: '',
          category: 'Software',
          status: 'active',
          health: 'on-track',
          owner: useAppStore.getState().currentUser,
          startDate: '2026-12-01',
          dueDate: '2026-12-30',
          nextMilestone: '',
          tags: []
        }
      ]
    })
    renderOverview()
    expect(screen.getByText('All Caught Up!')).toBeInTheDocument()
  })

  it('shows Project Progress table only for ADMIN, renders — when API unavailable, and navigates on row click', async () => {
    useAppStore.setState({
      projects: [
        {
          id: 'proj-42',
          key: 'PRJ42',
          name: 'Control Unit',
          description: '',
          category: 'Hardware',
          status: 'active',
          health: 'on-track',
          owner: useAppStore.getState().currentUser,
          startDate: '2026-12-01',
          dueDate: '2026-12-30',
          nextMilestone: '',
          tags: []
        }
      ]
    })

    renderOverview()

    await waitFor(() => {
      expect(screen.getByRole('table')).toBeInTheDocument()
    })

    const table = screen.getByRole('table')
    const row = within(table).getByText('Control Unit').closest('tr')!
    expect(row.textContent).toContain('—')

    fireEvent.click(row)
    expect(screen.getByText('Project Detail Route')).toBeInTheDocument()
  })

  it('hides Team Members & admin settings and protects /team for MEMBER', () => {
    resetStore('USER', 'Riya Patel')

    const { unmount: u1 } = render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>
    )
    expect(screen.queryByText('Team Members')).not.toBeInTheDocument()
    expect(screen.getByText('Settings')).toBeInTheDocument()
    u1()

    const { unmount: u2 } = render(<SettingsPage />)
    expect(screen.getByRole('button', { name: /My Profile/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Workspace/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /API & Services/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Security & Audit/i })).not.toBeInTheDocument()
    u2()

    render(
      <MemoryRouter>
        <RequireAdmin>
          <div>Secret Admin Area</div>
        </RequireAdmin>
      </MemoryRouter>
    )
    expect(screen.queryByText('Secret Admin Area')).not.toBeInTheDocument()
    expect(screen.getByText('Admin Access Required')).toBeInTheDocument()
  })
})
