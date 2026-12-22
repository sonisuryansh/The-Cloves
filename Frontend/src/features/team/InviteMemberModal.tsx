import React, { useState } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { NativeSelect } from '@/components/ui/NativeSelect'
import { User } from '@/types'
import { UserPlus, Info, Check } from 'lucide-react'
import { toast } from 'sonner'

export interface InviteMemberModalProps {
  isOpen: boolean
  onClose: () => void
  onInvite: (user: User) => void
}

export const InviteMemberModal: React.FC<InviteMemberModalProps> = ({
  isOpen,
  onClose,
  onInvite
}) => {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('Embedded Systems Engineer')
  const [department, setDepartment] = useState('Hardware & Firmware')
  const [permissions, setPermissions] = useState<string[]>([
    'Create & Edit Tasks',
    'View Production Telemetry'
  ])

  if (!isOpen) return null

  const allPermissions = [
    'Project Administration',
    'Create & Edit Tasks',
    'View Production Telemetry',
    'Manage Equipment & Work Orders',
    'Acknowledge AI Risk Insights'
  ]

  const togglePermission = (perm: string) => {
    if (permissions.includes(perm)) {
      setPermissions(permissions.filter((p) => p !== perm))
    } else {
      setPermissions([...permissions, perm])
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !email.trim()) {
      toast.error('Please enter name and email address')
      return
    }

    const newUser: User = {
      id: `usr-${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      avatar: '',
      role,
      department,
      status: 'invited',
      joinedDate: new Date().toISOString().split('T')[0],
      permissions
    }

    onInvite(newUser)
    toast.success(`Invitation generated for ${newUser.name}`)
    setName('')
    setEmail('')
    onClose()
  }

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Invite Team Member"
      description="Add an engineer, operator, or manager to The Cloves workspace."
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-2.5 p-3 rounded-lg bg-primary/10 border border-primary/20 text-[11px] text-foreground">
          <Info className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
          <span>
            Team members added here are saved in local workspace state until a backend invite service is connected.
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Full Name *</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Jordan Hayes"
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <Label>Work Email *</Label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Department</Label>
            <NativeSelect
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full"
            >
              <option value="Engineering">Engineering</option>
              <option value="Software Architecture">Software Architecture</option>
              <option value="Production Control">Production Control</option>
              <option value="Hardware & Firmware">Hardware & Firmware</option>
              <option value="Quality Engineering">Quality Engineering</option>
            </NativeSelect>
          </div>

          <div className="space-y-1.5">
            <Label>Role / Title</Label>
            <Input
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g. Lead Robotics Dev"
            />
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <Label>Assigned Roles & Access Rights</Label>
          <div className="space-y-1.5 p-3 rounded-xl bg-muted/50 border border-border">
            {allPermissions.map((perm) => {
              const isChecked = permissions.includes(perm)
              return (
                <div
                  key={perm}
                  onClick={() => togglePermission(perm)}
                  className="flex items-center gap-2.5 text-xs cursor-pointer p-1.5 rounded hover:bg-accent"
                >
                  <div
                    className={`w-4 h-4 rounded border flex items-center justify-center transition-colors shrink-0 ${
                      isChecked
                        ? 'bg-primary border-primary text-primary-foreground'
                        : 'border-input bg-background'
                    }`}
                  >
                    {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                  <span className="text-foreground">{perm}</span>
                </div>
              )
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-border">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" leftIcon={<UserPlus className="w-4 h-4" />}>
            Send Invitation
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
