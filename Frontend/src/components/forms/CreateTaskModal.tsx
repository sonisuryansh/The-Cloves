import React, { useState } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useAppStore } from '@/stores/useAppStore'
import { TaskPriority } from '@/types'
import { toast } from 'sonner'

export const CreateTaskModal: React.FC = () => {
  const {
    isCreateTaskModalOpen,
    setCreateTaskModalOpen,
    projects,
    teamMembers,
    currentUser,
    addTask
  } = useAppStore()

  const [projectId, setProjectId] = useState(projects[0]?.id || '')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('medium')
  const [assigneeId, setAssigneeId] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [estimatedHours, setEstimatedHours] = useState('8')
  const [error, setError] = useState('')

  if (!isCreateTaskModalOpen) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (projects.length === 0) {
      setError('Create a project before adding a task')
      return
    }
    if (!title.trim()) {
      setError('Task title is required')
      return
    }

    const selectedProj = projects.find((p) => p.id === projectId)
    const selectedAssignee = assigneeId
      ? teamMembers.find((u) => u.id === assigneeId) || (assigneeId === currentUser.id ? currentUser : undefined)
      : undefined

    const newTask = addTask({
      projectId: projectId || projects[0]?.id || '',
      projectName: selectedProj?.name || 'Unassigned Project',
      title: title.trim(),
      description: description.trim(),
      status: 'todo',
      priority,
      assignee: selectedAssignee,
      reporter: currentUser,
      dueDate: dueDate || undefined,
      labels: ['Feature'],
      dependencies: [],
      estimatedHours: parseInt(estimatedHours, 10) || 8
    })

    toast.success(`Task created: ${newTask.key}`)
    setCreateTaskModalOpen(false)
    setTitle('')
    setDescription('')
    setError('')
  }

  return (
    <Dialog
      isOpen={isCreateTaskModalOpen}
      onClose={() => setCreateTaskModalOpen(false)}
      title="Create New Task"
      description="Add a task, defect, or milestone deliverable to your project."
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Project Selector */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Project
          </label>
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="w-full h-9 px-3 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.key} — {p.name}
              </option>
            ))}
          </select>
        </div>

        {/* Task Title */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Title *
          </label>
          <Input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value)
              if (error) setError('')
            }}
            placeholder="e.g. Implement edge sensor filtering pipeline"
            error={error}
            autoFocus
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Provide relevant technical context, test requirements, or acceptance criteria..."
            className="w-full p-2.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-slate-400"
          />
        </div>

        {/* Priority & Assignee Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Priority
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full h-9 px-3 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent (Critical Path)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Assignee
            </label>
            <select
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="w-full h-9 px-3 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Unassigned</option>
              {teamMembers.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}{user.department ? ` (${user.department})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Due Date & Effort */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Due Date
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full h-9 px-3 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Estimated Effort (hours)
            </label>
            <Input
              type="number"
              min="1"
              max="200"
              value={estimatedHours}
              onChange={(e) => setEstimatedHours(e.target.value)}
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <Button
            type="button"
            variant="outline"
            onClick={() => setCreateTaskModalOpen(false)}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={projects.length === 0} title={projects.length === 0 ? 'Create a project first' : undefined}>
            Create Task
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
