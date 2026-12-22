import React, { useState } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { Textarea } from '@/components/ui/Textarea'
import { NativeSelect } from '@/components/ui/NativeSelect'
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
        <div className="space-y-1.5">
          <Label>Project</Label>
          <NativeSelect
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="w-full"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.key} — {p.name}
              </option>
            ))}
          </NativeSelect>
        </div>

        <div className="space-y-1.5">
          <Label>Title *</Label>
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

        <div className="space-y-1.5">
          <Label>Description</Label>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Provide relevant technical context, test requirements, or acceptance criteria..."
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Priority</Label>
            <NativeSelect
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent (Critical Path)</option>
            </NativeSelect>
          </div>

          <div className="space-y-1.5">
            <Label>Assignee</Label>
            <NativeSelect
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="w-full"
            >
              <option value="">Unassigned</option>
              {teamMembers.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}{user.department ? ` (${user.department})` : ''}
                </option>
              ))}
            </NativeSelect>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Due Date</Label>
            <Input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Estimated Effort (hours)</Label>
            <Input
              type="number"
              min="1"
              max="200"
              value={estimatedHours}
              onChange={(e) => setEstimatedHours(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <Button
            type="button"
            variant="outline"
            onClick={() => setCreateTaskModalOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={projects.length === 0}
            title={projects.length === 0 ? 'Create a project first' : undefined}
          >
            Create Task
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
