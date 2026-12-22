import * as React from 'react'
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu'
import { cn } from '@/lib/utils'

export interface DropdownMenuItem {
  label: React.ReactNode
  onClick?: () => void
  icon?: React.ReactNode
  destructive?: boolean
  disabled?: boolean
  title?: string
  divider?: boolean
}

export interface DropdownMenuProps {
  trigger: React.ReactNode
  items: DropdownMenuItem[]
  align?: 'left' | 'right'
  className?: string
}

export const DropdownMenu: React.FC<DropdownMenuProps> = ({
  trigger,
  items,
  align = 'right',
  className
}) => {
  return (
    <DropdownMenuPrimitive.Root>
      <DropdownMenuPrimitive.Trigger asChild>
        <div className="inline-flex cursor-pointer">{trigger}</div>
      </DropdownMenuPrimitive.Trigger>

      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          align={align === 'right' ? 'end' : 'start'}
          sideOffset={6}
          className={cn(
            'z-50 w-52 rounded-xl border border-border bg-popover text-popover-foreground shadow-xl py-1 text-sm focus:outline-none',
            className
          )}
        >
          {items.map((item, index) => {
            if (item.divider) {
              return (
                <DropdownMenuPrimitive.Separator
                  key={`div-${index}`}
                  className="my-1 h-px bg-border"
                />
              )
            }
            return (
              <DropdownMenuPrimitive.Item
                key={index}
                disabled={item.disabled}
                title={item.title}
                onSelect={() => {
                  if (item.disabled) return
                  if (item.onClick) item.onClick()
                }}
                className={cn(
                  'w-full flex items-center gap-2.5 px-3 py-2 text-left transition-colors text-xs font-medium outline-none cursor-pointer',
                  item.destructive
                    ? 'text-destructive hover:bg-destructive/10 focus:bg-destructive/10'
                    : 'text-popover-foreground hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground',
                  item.disabled && 'opacity-50 pointer-events-none'
                )}
              >
                {item.icon && <span className="text-muted-foreground shrink-0">{item.icon}</span>}
                <span className="flex-1">{item.label}</span>
              </DropdownMenuPrimitive.Item>
            )
          })}
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    </DropdownMenuPrimitive.Root>
  )
}
