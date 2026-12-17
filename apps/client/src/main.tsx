import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { listenForFirstTap } from './audio/player'
import { startRoundSounds } from './audio/roundSounds'

listenForFirstTap()
startRoundSounds()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
