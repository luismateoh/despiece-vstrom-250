import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './styles/app.css'
import App from './App'

registerSW({
  immediate: true,
  onOfflineReady() {
    window.dispatchEvent(new Event('pwa-offline-ready'))
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
