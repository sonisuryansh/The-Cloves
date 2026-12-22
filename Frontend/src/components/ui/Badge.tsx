import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'
import { TaskPriority, TaskStatus, ProjectHealth } from '@/types'

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium rounded-md border transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-primary/10 text-primary border-primary/20 dark:bg-primary/15 dark:border-primary/30',
        secondary: 'bg-secondary text-secondary-foreground border-border',
        outline: 'border-border bg-transparent text-foreground',
        success:
          'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/80',
        warning:
          'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/80',
        destructive:
          'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/80',
        neutral: 'bg-muted text-muted-foreground border-border'
      }
    },
    defaultVariants: {
      variant: 'default'
    }
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  priority?: TaskPriority
  status?: TaskStatus
  health?: ProjectHealth
  dot?: boolean
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'default',
  priority,
  status,
  health,
  dot,
  children,
  ...props
}) => {
  let resolvedClass = ''
  let label = children

  if (priority) {
    switch (priority) {
      case 'urgent':
        resolvedClass =
          'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/80'
        label = label || 'Urgent'
        break
      case 'high':
        resolvedClass =
          'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/80'
        label = label || 'High'
        break
      case 'medium':
        resolvedClass =
          'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/80'
        label = label || 'Medium'
        break
      case 'low':
        resolvedClass = 'bg-muted text-muted-foreground border-border'
        label = label || 'Low'
        break
    }
  } else if (status) {
    switch (status) {
      case 'todo':
        resolvedClass = 'bg-muted text-muted-foreground border-border'
        label = label || 'To Do'
        break
      case 'in_progress':
        resolvedClass =
          'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/80'
        label = label || 'In Progress'
        break
      case 'in_review':
        resolvedClass =
          'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800/80'
        label = label || 'In Review'
        break
      case 'done':
        resolvedClass =
          'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/80'
        label = label || 'Done'
        break
    }
  } else if (health) {
    switch (health) {
      case 'on-track':
        resolvedClass =
          'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/80'
        label = label || 'On Track'
        break
      case 'needs-review':
        resolvedClass =
          'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/80'
        label = label || 'Needs Review'
        break
      case 'at-risk':
        resolvedClass =
          'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/80'
        label = label || 'At Risk'
        break
    }
  }

  return (
    <span
      className={cn(
        resolvedClass
          ? 'inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium rounded-md border transition-colors'
          : badgeVariants({ variant }),
        resolvedClass,
        className
      )}
      {...props}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />}
      {label}
    </span>
  )
}

export { badgeVariants }
