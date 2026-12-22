import React from 'react'
import { useNavigate } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAppStore } from '@/stores/useAppStore'
import { isAdminUser } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'

export const RequireAdmin: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAppStore()
  const navigate = useNavigate()

  if (!isAdminUser(currentUser)) {
    return (
      <Card className="p-8 text-center space-y-3 max-w-lg mx-auto mt-10">
        <div className="w-10 h-10 rounded-full bg-muted text-muted-foreground flex items-center justify-center mx-auto">
          <ShieldAlert className="w-5 h-5" />
        </div>
        <h2 className="text-base font-bold text-foreground">Admin Access Required</h2>
        <p className="text-xs text-muted-foreground">
          This section is restricted to workspace administrators.
        </p>
        <div className="pt-1">
          <Button size="sm" variant="outline" onClick={() => navigate('/')}>
            Back to Overview
          </Button>
        </div>
      </Card>
    )
  }

  return <>{children}</>
}
