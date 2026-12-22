import React, { useState } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { Textarea } from '@/components/ui/Textarea'
import { useAppStore } from '@/stores/useAppStore'
import { PROJECT_TEMPLATES } from '@/constants/templates'
import { Check, ChevronRight, ChevronLeft, FolderPlus } from 'lucide-react'
import { toast } from 'sonner'
import { useNavigate } from 'react-router-dom'

export const CreateProjectModal: React.FC = () => {
  const {
    isCreateProjectModalOpen,
    setCreateProjectModalOpen,
    createProjectFromTemplate,
    addProject,
    currentUser
  } = useAppStore()

  const navigate = useNavigate()
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [selectedTemplateId, setSelectedTemplateId] = useState(PROJECT_TEMPLATES[0].id)
  const [dueDate, setDueDate] = useState('2026-12-15')
  const [nextMilestone, setNextMilestone] = useState('')
  const [error, setError] = useState('')

  if (!isCreateProjectModalOpen) return null

  const handleNext = () => {
    if (step === 1) {
      if (!name.trim()) {
        setError('Project name is required')
        return
      }
      setError('')
      setStep(2)
    } else if (step === 2) {
      setStep(3)
    }
  }

  const handleFinish = () => {
    let newProj
    if (selectedTemplateId && selectedTemplateId !== 'tmpl-4') {
      newProj = createProjectFromTemplate(
        selectedTemplateId,
        name.trim(),
        description.trim(),
        dueDate
      )
    } else {
      newProj = addProject({
        name: name.trim(),
        description: description.trim(),
        category: 'Software',
        status: 'active',
        owner: currentUser,
        startDate: new Date().toISOString().split('T')[0],
        dueDate,
        nextMilestone: nextMilestone.trim() || 'Phase 1 Architecture Validation',
        tags: ['Custom', 'Q4-2026']
      })
    }

    toast.success(`Project "${newProj.name}" created with starter deliverables!`)
    setCreateProjectModalOpen(false)
    setName('')
    setDescription('')
    setNextMilestone('')
    setStep(1)
    navigate(`/projects/${newProj.id}`)
  }

  return (
    <Dialog
      isOpen={isCreateProjectModalOpen}
      onClose={() => {
        setCreateProjectModalOpen(false)
        setStep(1)
      }}
      title="Create New Project"
      description={`Step ${step} of 3: ${
        step === 1
          ? 'Project Details'
          : step === 2
          ? 'Select Engineering Template'
          : 'Timeline & Schedule'
      }`}
      maxWidth="lg"
    >
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`flex-1 h-1.5 rounded-full transition-colors ${
                s <= step ? 'bg-primary' : 'bg-muted'
              }`}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Project Name *</Label>
              <Input
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  if (error) setError('')
                }}
                placeholder="e.g. Subsea Telemetry Gateway Subsystem"
                error={error}
                autoFocus
              />
            </div>

            <div className="space-y-1.5">
              <Label>Description / Engineering Scope</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder="Describe project objectives, key hardware deliverables, or system scope..."
                className="leading-relaxed"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <Label>Select an Engineering Template or start from scratch:</Label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-72 overflow-y-auto">
              {PROJECT_TEMPLATES.map((tmpl) => {
                const isSelected = selectedTemplateId === tmpl.id
                return (
                  <div
                    key={tmpl.id}
                    onClick={() => setSelectedTemplateId(tmpl.id)}
                    className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                      isSelected
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : 'border-border hover:border-foreground/30 bg-card'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-foreground">
                        {tmpl.name}
                      </span>
                      {isSelected && <Check className="w-4 h-4 text-primary" />}
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2">
                      {tmpl.description}
                    </p>
                    <div className="flex items-center gap-1.5 mt-2">
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-muted text-muted-foreground">
                        {tmpl.category}
                      </span>
                      {tmpl.initialTaskTitles.length > 0 && (
                        <span className="text-[10px] text-muted-foreground">
                          +{tmpl.initialTaskTitles.length} starter tasks
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Target Due Date</Label>
                <Input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Primary Lead</Label>
                <Input value={currentUser.name} disabled />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>First Milestone (Optional)</Label>
              <Input
                value={nextMilestone}
                onChange={(e) => setNextMilestone(e.target.value)}
                placeholder="e.g. Critical Design Review & Component Bench Test"
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-border">
          {step > 1 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setStep((s) => (s - 1) as 1 | 2)}
              leftIcon={<ChevronLeft className="w-4 h-4" />}
            >
              Back
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCreateProjectModalOpen(false)}
            >
              Cancel
            </Button>
          )}

          {step < 3 ? (
            <Button
              type="button"
              size="sm"
              onClick={handleNext}
              rightIcon={<ChevronRight className="w-4 h-4" />}
            >
              Continue
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={handleFinish}
              leftIcon={<FolderPlus className="w-4 h-4" />}
            >
              Initialize Project
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  )
}
