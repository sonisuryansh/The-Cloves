import React, { useState } from 'react'
import { useAppStore } from '@/stores/useAppStore'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Avatar } from '@/components/ui/Avatar'
import { EmptyState } from '@/components/common/EmptyState'
import { formatDate } from '@/lib/dates'
import {
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday as isDateToday,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks
} from 'date-fns'
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus
} from 'lucide-react'

export const CalendarPage: React.FC = () => {
  const {
    tasks,
    projects,
    setCreateTaskModalOpen,
    setSelectedTaskId
  } = useAppStore()

  const [viewMode, setViewMode] = useState<'month' | 'week' | 'timeline'>('month')
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all')
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date())

  const relevantTasks = tasks.filter((t) => {
    if (selectedProjectId !== 'all' && t.projectId !== selectedProjectId) return false
    return Boolean(t.dueDate)
  })

  const monthStart = startOfMonth(anchorDate)
  const monthEnd = endOfMonth(anchorDate)
  const calendarGridDays = eachDayOfInterval({
    start: startOfWeek(monthStart, { weekStartsOn: 0 }),
    end: endOfWeek(monthEnd, { weekStartsOn: 0 })
  })

  const weekStart = startOfWeek(anchorDate, { weekStartsOn: 0 })
  const weekEnd = endOfWeek(anchorDate, { weekStartsOn: 0 })
  const currentWeekDays = eachDayOfInterval({ start: weekStart, end: weekEnd })

  const getTasksForDateStr = (dateStr: string) =>
    relevantTasks.filter((t) => t.dueDate === dateStr)

  const handlePrev = () => {
    setAnchorDate((d) => (viewMode === 'week' ? subWeeks(d, 1) : subMonths(d, 1)))
  }

  const handleNext = () => {
    setAnchorDate((d) => (viewMode === 'week' ? addWeeks(d, 1) : addMonths(d, 1)))
  }

  const handleToday = () => {
    setAnchorDate(new Date())
  }

  const headerRangeLabel =
    viewMode === 'week'
      ? `${format(weekStart, 'MMM d')} – ${format(weekEnd, 'MMM d, yyyy')}`
      : format(anchorDate, 'MMMM yyyy')

  return (
    <div className="space-y-6">
      <PageHeader
        title="Schedule, Calendar & Timeline"
        description="Unified milestone scheduling, critical path deliverables, and sprint deadline calendar."
        actions={
          <div className="flex items-center gap-2.5">
            <div className="flex items-center p-0.5 rounded-lg border border-border bg-muted">
              <button
                onClick={() => setViewMode('month')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === 'month'
                    ? 'bg-card text-primary shadow-xs font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Month
              </button>
              <button
                onClick={() => setViewMode('week')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === 'week'
                    ? 'bg-card text-primary shadow-xs font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Week
              </button>
              <button
                onClick={() => setViewMode('timeline')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === 'timeline'
                    ? 'bg-card text-primary shadow-xs font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Timeline (Gantt)
              </button>
            </div>

            <Button
              size="sm"
              onClick={() => setCreateTaskModalOpen(true)}
              disabled={projects.length === 0}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Add Deliverable
            </Button>
          </div>
        }
      />

      {/* Calendar Controls & Project Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-card border border-border shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <Button size="icon" variant="outline" className="h-8 w-8" onClick={handlePrev} aria-label="Previous period">
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm font-bold text-foreground px-2 min-w-[160px] text-center">
              {headerRangeLabel}
            </span>
            <Button size="icon" variant="outline" className="h-8 w-8" onClick={handleNext} aria-label="Next period">
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          <Button size="xs" variant="secondary" onClick={handleToday}>
            Today
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Project:</span>
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="h-8 px-2.5 text-xs bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">All Active Initiatives</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.key} — {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ================= 1. MONTH VIEW ================= */}
      {viewMode === 'month' && (
        <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
          <div className="grid grid-cols-7 border-b border-border text-center py-2.5 bg-muted/50 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            <span>Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
          </div>

          <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-border">
            {calendarGridDays.map((dayDate) => {
              const dateStr = format(dayDate, 'yyyy-MM-dd')
              const inCurrentMonth = isSameMonth(dayDate, anchorDate)
              const isToday = isDateToday(dayDate)
              const dayTasks = getTasksForDateStr(dateStr)

              return (
                <div
                  key={dateStr}
                  className={`min-h-[110px] p-2 transition-colors flex flex-col justify-between ${
                    !inCurrentMonth
                      ? 'bg-muted/20 text-muted-foreground/50'
                      : isToday
                      ? 'bg-primary/5'
                      : 'hover:bg-accent/40'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                        isToday
                          ? 'bg-primary text-primary-foreground'
                          : inCurrentMonth
                          ? 'text-foreground'
                          : 'text-muted-foreground/60'
                      }`}
                    >
                      {format(dayDate, 'd')}
                    </span>
                    {dayTasks.length > 0 && (
                      <span className="text-[10px] font-bold text-muted-foreground">
                        {dayTasks.length} due
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 overflow-y-auto max-h-[85px]">
                    {dayTasks.map((t) => (
                      <div
                        key={t.id}
                        onClick={() => setSelectedTaskId(t.id)}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-medium truncate cursor-pointer transition-transform hover:scale-[1.02] flex items-center gap-1 border ${
                          t.status === 'done'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                            : t.priority === 'urgent'
                            ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800 font-bold'
                            : 'bg-primary/10 text-primary border-primary/20'
                        }`}
                        title={`${t.key}: ${t.title}`}
                      >
                        <span className="font-mono text-[9px] opacity-75">{t.key}</span>
                        <span className="truncate">{t.title}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ================= 2. WEEK VIEW ================= */}
      {viewMode === 'week' && (
        <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
          <div className="grid grid-cols-7 divide-x divide-border min-h-[450px]">
            {currentWeekDays.map((dayDate) => {
              const dateStr = format(dayDate, 'yyyy-MM-dd')
              const isToday = isDateToday(dayDate)
              const dayTasks = getTasksForDateStr(dateStr)

              return (
                <div
                  key={dateStr}
                  className={`flex flex-col p-3 ${isToday ? 'bg-primary/5' : ''}`}
                >
                  <div className="text-center pb-3 border-b border-border">
                    <span className="text-[11px] font-bold uppercase text-muted-foreground block">
                      {format(dayDate, 'EEE')}
                    </span>
                    <span
                      className={`inline-flex w-7 h-7 rounded-full items-center justify-center text-sm font-extrabold mt-0.5 ${
                        isToday
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-foreground'
                      }`}
                    >
                      {format(dayDate, 'd')}
                    </span>
                  </div>

                  <div className="space-y-2 pt-3 flex-1 overflow-y-auto">
                    {dayTasks.map((task) => (
                      <div
                        key={task.id}
                        onClick={() => setSelectedTaskId(task.id)}
                        className="p-2.5 rounded-lg border border-border bg-card shadow-2xs hover:border-primary/60 cursor-pointer transition-all space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] font-bold text-muted-foreground">
                            {task.key}
                          </span>
                          <Badge priority={task.priority} />
                        </div>
                        <h5 className="text-xs font-semibold text-foreground line-clamp-2">
                          {task.title}
                        </h5>
                        <div className="flex items-center justify-between pt-1 text-[10px] text-muted-foreground">
                          <span className="truncate max-w-[90px]">{task.projectName}</span>
                          {task.assignee && (
                            <Avatar name={task.assignee.name} src={task.assignee.avatar} size="xs" />
                          )}
                        </div>
                      </div>
                    ))}

                    {dayTasks.length === 0 && (
                      <div className="text-center py-8 text-[11px] text-muted-foreground/50">
                        No targets
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ================= 3. TIMELINE (GANTT) VIEW ================= */}
      {viewMode === 'timeline' && (
        <div className="p-6 rounded-xl border border-border bg-card shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-foreground">
                Milestone & Task Gantt Progression
              </h3>
              <p className="text-xs text-muted-foreground">
                Start-to-target execution spans and dependency bottlenecks
              </p>
            </div>
            <span className="text-xs text-muted-foreground">
              {relevantTasks.length} scheduled deliverable{relevantTasks.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="space-y-4">
            {relevantTasks.map((task, idx) => {
              const isBlocked = task.dependencies.length > 0
              const isDone = task.status === 'done'

              return (
                <div
                  key={task.id}
                  onClick={() => setSelectedTaskId(task.id)}
                  className="p-3 rounded-lg border border-border hover:bg-accent/50 transition-colors cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-bold text-muted-foreground">{task.key}</span>
                      <span className="font-semibold text-foreground">
                        {task.title}
                      </span>
                      {isBlocked && (
                        <span className="text-[10px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-1.5 py-0.2 rounded border border-amber-200 dark:border-amber-900 font-medium">
                          Depends on {task.dependencies.join(', ')}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-muted-foreground">
                        {task.startDate ? formatDate(task.startDate, 'MMM d') : '—'} →{' '}
                        {task.dueDate ? formatDate(task.dueDate, 'MMM d') : '—'}
                      </span>
                      <Badge status={task.status} />
                    </div>
                  </div>

                  <div className="w-full h-3 rounded-full bg-muted overflow-hidden relative">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isDone
                          ? 'bg-emerald-500'
                          : task.priority === 'urgent'
                          ? 'bg-red-500'
                          : 'bg-primary'
                      }`}
                      style={{
                        marginLeft: `${(idx % 4) * 12}%`,
                        width: isDone ? '100%' : `${Math.max(30, 85 - (idx % 3) * 20)}%`
                      }}
                    />
                  </div>
                </div>
              )
            })}

            {relevantTasks.length === 0 && (
              <EmptyState
                icon={<CalendarIcon className="w-6 h-6" />}
                title="No timeline deliverables"
                description="No scheduled tasks found for the selected project filter."
                actionLabel={selectedProjectId !== 'all' ? 'Reset Project Filter' : undefined}
                onAction={selectedProjectId !== 'all' ? () => setSelectedProjectId('all') : undefined}
                className="m-4"
              />
            )}
          </div>
        </div>
      )}
    </div>
  )
}
