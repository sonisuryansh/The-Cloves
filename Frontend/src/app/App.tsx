import React, { useEffect } from 'react'
import { RouterProvider } from 'react-router-dom'
import { router } from './router'
import { Providers } from './providers'
import { useAppStore } from '@/stores/useAppStore'

export const App: React.FC = () => {
  const syncSystemTheme = useAppStore((state) => state.syncSystemTheme)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = () => syncSystemTheme()
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [syncSystemTheme])

  return (
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  )
}

export default App
