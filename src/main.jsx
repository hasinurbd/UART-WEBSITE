import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { loadContent } from './data/loadContent'
import { introShown, leaveIntro } from './lib/intro'

// The app reads its content once, on import, so load the content first
await loadContent()
const { default: App } = await import('./App.jsx')
await introShown()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
leaveIntro()
