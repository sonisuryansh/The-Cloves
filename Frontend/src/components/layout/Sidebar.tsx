import React from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  CheckSquare,
  FolderGit2,
  Calendar,
  Cpu,
  BrainCircuit,
  BarChart3,
  Users,
  Settings,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Layers,
  Building2,
  Plus
} from 'lucide-react'
import { useAppStore } from '@/stores/useAppStore'
import { DropdownMenu } from '@/components/ui/DropdownMenu'
import { Avatar } from '@/components/ui/Avatar'
import { cn, isAdminUser } from '@/lib/utils'

export const Sidebar: React.FC = () => {
  const {
    sidebarCollapsed,
    toggleSidebar,
    currentWorkspace,
    workspaces,
    setCurrentWorkspace,
    tasks,
    currentUser,
    setCreateProjectModalOpen
  } = useAppStore()

  const location = useLocation()
  const isAdmin = isAdminUser(currentUser)

  // Badge counts
  const myOpenTasksCount = tasks.filter(
    (t) => t.assignee?.id === currentUser.id && t.status !== 'done'
  ).length

  const navigationSections = [
    {
      title: 'Workspace',
      items: [
        {
          label: 'Overview',
          path: '/',
          icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
          badge: undefined
        },
        {
          label: 'My Tasks',
          path: '/tasks',
          icon: <CheckSquare className="w-4 h-4 shrink-0" />,
          badge: myOpenTasksCount > 0 ? myOpenTasksCount : undefined
        },
        {
          label: 'Projects',
          path: '/projects',
          icon: <FolderGit2 className="w-4 h-4 shrink-0" />
        },
        {
          label: 'Calendar',
          path: '/calendar',
          icon: <Calendar className="w-4 h-4 shrink-0" />
        }
      ]
    },
    {
      title: 'Operations',
      items: [
        {
          label: 'Production Control',
          path: '/production',
          icon: <Cpu className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        },
        {
          label: 'AI Insights',
          path: '/insights',
          icon: <BrainCircuit className="w-4 h-4 shrink-0 text-indigo-600 dark:text-indigo-400" />,
          badge: 'AI'
        },
        {
          label: 'Reports',
          path: '/reports',
          icon: <BarChart3 className="w-4 h-4 shrink-0" />
        }
      ]
    },
    {
      title: 'Administration',
      items: [
        ...(isAdmin
          ? [
              {
                label: 'Team Members',
                path: '/team',
                icon: <Users className="w-4 h-4 shrink-0" />
              }
            ]
          : []),
        {
          label: 'Settings',
          path: '/settings',
          icon: <Settings className="w-4 h-4 shrink-0" />
        }
      ]
    }
  ]

  const workspaceMenuItems = [
    ...workspaces.map((ws) => ({
      label: (
        <div className="flex flex-col py-0.5">
          <span className="font-medium text-popover-foreground">{ws.name}</span>
          <span className="text-[10px] text-muted-foreground">
            {ws.plan} • {ws.membersCount} members
          </span>
        </div>
      ),
      onClick: () => setCurrentWorkspace(ws),
      icon: <Building2 className="w-4 h-4" />
    })),
    { divider: true, label: '' },
    {
      label: 'Create Workspace...',
      icon: <Plus className="w-4 h-4" />,
      onClick: () => setCreateProjectModalOpen(true)
    }
  ]

  return (
    <aside
      className={cn(
        'relative flex flex-col h-full min-h-0 max-h-full overflow-hidden border-r border-border bg-card text-card-foreground transition-all duration-300 z-30 select-none shrink-0',
        sidebarCollapsed ? 'w-[72px]' : 'w-64'
      )}
    >
      {/* Brand & Workspace Switcher Header */}
      <div className="shrink-0 p-3 border-b border-border">
        <div className="flex items-center justify-between mb-2.5 px-1">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shadow-xs shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            {!sidebarCollapsed && (
              <div className="flex flex-col truncate">
                <span className="font-bold text-sm tracking-tight text-foreground">
                  The Cloves
                </span>
                <span className="text-[10px] text-muted-foreground font-medium tracking-wide uppercase">
                  PPM & Production
                </span>
              </div>
            )}
          </div>

          <button
            onClick={toggleSidebar}
            className="text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-accent transition-colors cursor-pointer"
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Workspace Switcher */}
        {!sidebarCollapsed ? (
          <DropdownMenu
            align="left"
            trigger={
              <div className="flex items-center justify-between w-full px-2.5 py-1.5 rounded-lg border border-border bg-muted/60 hover:bg-accent transition-colors text-xs font-medium text-foreground">
                <div className="flex items-center gap-2 truncate">
                  <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                  <span className="truncate">{currentWorkspace.name}</span>
                </div>
                <ChevronsUpDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              </div>
            }
            items={workspaceMenuItems}
            className="w-60"
          />
        ) : (
          <div
            className="flex items-center justify-center py-1 cursor-pointer"
            title={currentWorkspace.name}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-primary" />
          </div>
        )}
      </div>

      {/* Navigation Sections */}
      <nav aria-label="Main navigation" className="flex-1 min-h-0 overflow-y-auto px-3 py-2.5 space-y-3.5">
        {navigationSections.map((section, idx) => (
          <div key={idx} className="space-y-0.5">
            {!sidebarCollapsed && (
              <h4 className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                {section.title}
              </h4>
            )}
            {section.items.map((item) => {
              const isActive =
                item.path === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(item.path)

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={cn(
                    'flex items-center gap-3 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 relative group',
                    isActive
                      ? 'bg-primary/10 text-primary font-semibold'
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                  )}
                >
                  {item.icon}
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  {!sidebarCollapsed && item.badge !== undefined && (
                    <span
                      className={cn(
                        'ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full',
                        item.badge === 'AI'
                          ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                          : 'bg-primary/15 text-primary'
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                  {/* Tooltip for collapsed mode */}
                  {sidebarCollapsed && (
                    <div className="absolute left-full ml-2 px-2 py-1 rounded bg-popover text-popover-foreground border border-border text-[11px] font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 shadow-md">
                      {item.label}
                    </div>
                  )}
                </NavLink>
              )
            })}
          </div>
        ))}
      </nav>

      {/* User Footer Profile (fixed at bottom) */}
      <div className="shrink-0 p-2.5 border-t border-border bg-card">
        <NavLink
          to="/settings"
          className="flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-accent transition-colors"
        >
          <Avatar
            name={currentUser.name || 'User'}
            src={currentUser.avatar}
            size="sm"
            status="online"
          />
          {!sidebarCollapsed && (
            <div className="flex flex-col truncate">
              <span className="text-xs font-semibold text-foreground truncate">
                {currentUser.name || 'Account'}
              </span>
              <span className="text-[10px] text-muted-foreground truncate">
                {currentUser.role || (isAdmin ? 'Admin' : 'Member')}
              </span>
            </div>
          )}
        </NavLink>
      </div>
    </aside>
  )
}
