import { useEffect, useState } from 'react'

export type Theme = 'dark' | 'light'

const THEME_KEY = 'despiece-theme'
const lightQuery = window.matchMedia('(prefers-color-scheme: light)')

function savedTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {
    /* ignore */
  }
  return null
}

const systemTheme = (): Theme => (lightQuery.matches ? 'light' : 'dark')

function applyTheme(theme: Theme) {
  document.documentElement.setAttribute('data-theme', theme)
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (meta) meta.content = theme === 'light' ? '#F4F5F3' : '#0D1117'
}

/** Follows the OS until the user picks a theme; only an explicit choice is persisted. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => savedTheme() ?? systemTheme())

  useEffect(() => applyTheme(theme), [theme])

  useEffect(() => {
    const onChange = () => {
      if (!savedTheme()) setTheme(systemTheme())
    }
    lightQuery.addEventListener('change', onChange)
    return () => lightQuery.removeEventListener('change', onChange)
  }, [])

  const toggle = () =>
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem(THEME_KEY, next)
      } catch {
        /* ignore */
      }
      return next
    })
  return { theme, toggle }
}
