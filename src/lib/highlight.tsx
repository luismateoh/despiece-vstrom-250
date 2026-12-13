import type { ReactNode } from 'react'
import { fold } from './text'

/** Wraps every accent-insensitive match of `query` in `<mark class="hit">`. */
export function highlight(text: string, query: string): ReactNode[] {
  const needle = fold(query.trim())
  if (!needle) return [text]
  const hay = fold(text)
  const out: ReactNode[] = []
  let i = 0
  let at: number
  while ((at = hay.indexOf(needle, i)) !== -1) {
    out.push(text.slice(i, at), <mark className="hit" key={at}>{text.slice(at, at + needle.length)}</mark>)
    i = at + needle.length
  }
  out.push(text.slice(i))
  return out
}
