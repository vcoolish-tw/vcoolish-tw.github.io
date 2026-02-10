import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Diagram from './Diagram'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Diagram />
  </StrictMode>,
)
