import React, { useState, useRef, useEffect } from 'react'
import {
  Search,
  Bell,
  Plus,
  Menu,
  CheckCircle2,
  FolderPlus,
  FileCheck2,
  AlertTriangle,
  User,
  Settings as SettingsIcon,
  Sun,
  Moon
} from 'lucide-react'
import { useAppStore } from '@/stores/useAppStore'
import { Button } from '@/components/ui/Button'
import { Avatar } from '@/components/ui/Avatar'
import { DropdownMenu } from '@/components/ui/DropdownMenu'
import { Breadcrumbs } from '@/components/common/Breadcrumbs'
import { useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

export const TopHeader: React.FC<{ onMobileMenuClick?: () => void }> = ({
  onMobileMenuClick
}) => {
  const {
    currentUser,
    projects,
    theme,
    toggleTheme,
    setCreateTaskModalOpen,
    setCreateProjectModalOpen,
    setSearchModalOpen,
    aiInsights
  } = useAppStore()
  const hasProjects = projects.length > 0

  const location = useLocation()
  const navigate = useNavigate()
  const [notificationsDismissed, setNotificationsDismissed] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const unreadNotifications = notificationsDismissed
    ? 0
    : aiInsights.filter((ins) => !ins.isReviewed).length
  const notifRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false)
      }
    }
    if (showNotifications) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showNotifications])

  // Derive breadcrumbs based on location
  const pathParts = location.pathname.split('/').filter(Boolean)
  const breadcrumbItems =
    pathParts.length === 0
      ? [{ label: 'Overview' }]
      : pathParts.map((part, index) => {
          const href = `/${pathParts.slice(0, index + 1).join('/')}`
          const formatted = part
            .split('-')
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(' ')
          return { label: formatted, href }
        })

  const createMenuItems = [
    {
      label: (
        <div className="flex flex-col py-0.5">
          <span className="font-semibold text-popover-foreground">New Task</span>
          <span className="text-[10px] text-muted-foreground">
            {hasProjects ? 'Add an issue, bug, or action item' : 'Create a project first'}
          </span>
        </div>
      ),
      icon: <CheckCircle2 className="w-4 h-4 text-primary" />,
      disabled: !hasProjects,
      title: !hasProjects ? 'Create a project before adding tasks' : undefined,
      onClick: () => setCreateTaskModalOpen(true)
    },
    {
      label: (
        <div className="flex flex-col py-0.5">
          <span className="font-semibold text-popover-foreground">New Project</span>
          <span className="text-[10px] text-muted-foreground">
            Initialize initiative or subassembly
          </span>
        </div>
      ),
      icon: <FolderPlus className="w-4 h-4 text-indigo-500" />,
      onClick: () => setCreateProjectModalOpen(true)
    },
    {
      label: (
        <div className="flex flex-col py-0.5">
          <span className="font-semibold text-popover-foreground">Log Production Order</span>
          <span className="text-[10px] text-muted-foreground">
            Register plant floor work order
          </span>
        </div>
      ),
      icon: <FileCheck2 className="w-4 h-4 text-emerald-500" />,
      onClick: () => {
        navigate('/production')
      }
    }
  ]

  const userMenuItems = [
    {
      label: currentUser.name || currentUser.email || 'Local Workspace Account',
      disabled: true,
      icon: <User className="w-4 h-4" />
    },
    { divider: true, label: '' },
    {
      label: 'Account & Preferences',
      icon: <SettingsIcon className="w-4 h-4" />,
      onClick: () => navigate('/settings')
    },
    {
      label: 'Command Palette (Ctrl+K)',
      icon: <Search className="w-4 h-4" />,
      onClick: () => setSearchModalOpen(true)
    }
  ]

  return (
    <header className="h-14 border-b border-border bg-card/95 backdrop-blur-xs px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
      {/* Left Area: Mobile menu & Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMobileMenuClick}
          className="lg:hidden p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent cursor-pointer"
          aria-label="Toggle navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden sm:block">
          <Breadcrumbs items={breadcrumbItems} />
        </div>
      </div>

      {/* Middle/Right Area: Search, Theme, Notifications, Create, Profile */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Global Search trigger bar */}
        <button
          onClick={() => setSearchModalOpen(true)}
          className="flex items-center gap-2 h-8 px-2.5 sm:px-3 text-xs rounded-lg border border-input bg-muted/50 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors w-28 sm:w-56 cursor-pointer"
        >
          <Search className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate text-left hidden sm:inline">Search tasks, projects...</span>
          <span className="truncate text-left sm:hidden">Search...</span>
          <kbd className="ml-auto hidden sm:inline-flex items-center px-1.5 py-0.2 rounded border border-border text-[10px] font-mono text-muted-foreground bg-background">
            ⌘K
          </kbd>
        </button>

        {/* Light / Dark Theme Toggle */}
        <Button
          size="icon"
          variant="ghost"
          onClick={() => {
            toggleTheme()
          }}
          className="h-8 w-8 text-muted-foreground hover:text-foreground"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </Button>

        {/* Notifications Bell */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors relative cursor-pointer"
            title="Notifications & Risk Alerts"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifications > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary ring-2 ring-card" />
            )}
          </button>

          {/* Quick Notification Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-popover text-popover-foreground border border-border shadow-2xl p-4 z-50">
              <div className="flex items-center justify-between pb-2.5 border-b border-border">
                <span className="text-xs font-bold text-foreground uppercase tracking-wide">
                  Notifications & Insights ({unreadNotifications})
                </span>
                <button
                  onClick={() => {
                    setNotificationsDismissed(true)
                    toast.success('All notifications marked as read')
                  }}
                  className="text-[11px] text-primary hover:underline font-medium cursor-pointer"
                >
                  Mark all read
                </button>
              </div>

              <div className="divide-y divide-border max-h-72 overflow-y-auto mt-2">
                {aiInsights.length === 0 ? (
                  <div className="py-6 text-center text-xs text-muted-foreground">
                    No notifications yet.
                  </div>
                ) : (
                  aiInsights.slice(0, 3).map((ins) => (
                    <div
                      key={ins.id}
                      className="py-2.5 px-2 hover:bg-accent rounded-lg cursor-pointer transition-colors"
                      onClick={() => {
                        setShowNotifications(false)
                        navigate('/insights')
                      }}
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="p-1 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5">
                          <AlertTriangle className="w-3.5 h-3.5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-semibold text-foreground truncate">
                            {ins.title}
                          </div>
                          <div className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">
                            {ins.description}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Prominent Create Button */}
        <DropdownMenu
          align="right"
          trigger={
            <Button
              size="sm"
              className="font-medium shadow-xs"
              leftIcon={<Plus className="w-4 h-4" />}
            >
              <span>Create</span>
            </Button>
          }
          items={createMenuItems}
          className="w-64"
        />

        {/* User Profile */}
        <DropdownMenu
          align="right"
          trigger={
            <div className="cursor-pointer pl-1">
              <Avatar
                name={currentUser.name || currentUser.email || 'User'}
                src={currentUser.avatar}
                size="sm"
              />
            </div>
          }
          items={userMenuItems}
          className="w-56"
        />
      </div>
    </header>
  )
}
