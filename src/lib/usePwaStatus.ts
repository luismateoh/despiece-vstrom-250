import { useSyncExternalStore } from 'react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

// App-wide store: `beforeinstallprompt` fires once, so it must outlive any route's header.
let installEvent: BeforeInstallPromptEvent | null = null
let offline = !navigator.onLine
let snapshot = { canInstall: false, offline }
const listeners = new Set<() => void>()

function emit() {
  snapshot = { canInstall: Boolean(installEvent), offline }
  listeners.forEach((l) => l())
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  installEvent = e as BeforeInstallPromptEvent
  emit()
})
window.addEventListener('appinstalled', () => {
  installEvent = null
  emit()
})
window.addEventListener('online', () => {
  offline = false
  emit()
})
window.addEventListener('offline', () => {
  offline = true
  emit()
})

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

async function install() {
  if (!installEvent) return
  await installEvent.prompt()
  const { outcome } = await installEvent.userChoice
  if (outcome === 'accepted') {
    installEvent = null
    emit()
  }
}

export function usePwaStatus() {
  const s = useSyncExternalStore(subscribe, () => snapshot)
  return { ...s, install }
}
