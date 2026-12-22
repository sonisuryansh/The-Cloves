import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import type { User } from "@/types"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function isAdminUser(user?: Pick<User, 'systemRole'> | null): boolean {
  return user?.systemRole === 'ADMIN'
}

export function getFirstName(name?: string | null): string {
  const trimmed = name?.trim() ?? ''
  if (!trimmed || trimmed === 'Workspace User') return ''
  return trimmed.split(/\s+/)[0] || ''
}
