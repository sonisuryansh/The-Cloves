import * as React from 'react'
import * as ProgressPrimitive from '@radix-ui/react-progress'
import { cn } from '@/lib/utils'

export interface ProgressBarProps {
  value: number // 0 - 100
  max?: number
  className?: string
  showLabel?: boolean
  variant?: 'default' | 'success' | 'warning' | 'destructive' | 'auto'
  size?: 'sm' | 'md' | 'lg'
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  className,
  showLabel = false,
  variant = 'auto',
  size = 'md'
}) => {
  const percentage = Math.min(100, Math.max(0, Math.round((value / max) * 100)))

  let barColor = 'bg-blue-600'
  if (variant === 'auto') {
    if (percentage >= 80) barColor = 'bg-emerald-500'
    else if (percentage >= 40) barColor = 'bg-blue-600'
    else if (percentage > 0) barColor = 'bg-amber-500'
    else barColor = 'bg-muted-foreground/30'
  } else if (variant === 'success') {
    barColor = 'bg-emerald-500'
  } else if (variant === 'warning') {
    barColor = 'bg-amber-500'
  } else if (variant === 'destructive') {
    barColor = 'bg-red-500'
  }

  const heightStyles = {
    sm: 'h-1.5',
    md: 'h-2',
    lg: 'h-3'
  }

  return (
    <div className={cn('w-full', className)}>
      {showLabel && (
        <div className="flex justify-between items-center text-xs text-muted-foreground mb-1">
          <span>Progress</span>
          <span className="font-semibold text-foreground">{percentage}%</span>
        </div>
      )}
      <ProgressPrimitive.Root
        value={percentage}
        max={100}
        className={cn(
          'relative w-full rounded-full bg-muted overflow-hidden',
          heightStyles[size]
        )}
      >
        <ProgressPrimitive.Indicator
          className={cn('h-full transition-all duration-300 rounded-full', barColor)}
          style={{ width: `${percentage}%` }}
        />
      </ProgressPrimitive.Root>
    </div>
  )
}
