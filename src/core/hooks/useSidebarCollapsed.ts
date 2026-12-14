import { useCallback, useState } from 'react'

const KEY = 'ge.sidebarCollapsed'

export function useSidebarCollapsed() {
  const [collapsed, setCollapsedState] = useState(
    () => localStorage.getItem(KEY) === '1',
  )

  const setCollapsed = useCallback((value: boolean) => {
    setCollapsedState(value)
    localStorage.setItem(KEY, value ? '1' : '0')
  }, [])

  const toggle = useCallback(() => {
    setCollapsedState((prev) => {
      const next = !prev
      localStorage.setItem(KEY, next ? '1' : '0')
      return next
    })
  }, [])

  return { collapsed, setCollapsed, toggle }
}